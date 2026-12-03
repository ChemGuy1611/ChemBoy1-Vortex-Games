'use strict';

const fs = require('node:fs/promises');
const { constants, createReadStream } = require('node:fs');
const crypto = require('node:crypto');
const os = require('node:os');
const path = require('node:path');

async function publishSaveFile(source, target) {
  try {
    await fs.link(source, target);
  } catch (error) {
    if (!['EPERM', 'ENOSYS', 'ENOTSUP', 'EOPNOTSUPP', 'EXDEV'].includes(error.code)) throw error;
    await fs.copyFile(source, target, constants.COPYFILE_EXCL);
  }
}

async function cleanSaveStaging(folders) {
  const results = await Promise.allSettled(folders.map(async folder => fs.rm(folder, { recursive: true, force: true })));
  return results.flatMap((result, index) => result.status === 'rejected'
    ? [`${folders[index]}: ${result.reason?.message ?? result.reason}`]
    : []);
}

function resolveMember(root, relative) {
  const parts = relative.split(/[\\/]/);
  if (parts.some(part => !part || part === '.' || part === '..' || part.includes(':'))) {
    throw new Error(`Invalid save member path: ${relative}`);
  }
  return path.join(root, ...parts);
}

function saveMembers(save) {
  return save.members?.length
    ? save.members.map(member => ({ member, file: resolveMember(save.root, member) }))
    : [{ member: save.name, file: save.path }];
}

async function saveSize(save) {
  let size = 0;
  for (const { file } of saveMembers(save)) size += (await fs.stat(file)).size;
  return size;
}

async function fingerprint(file) {
  const stat = await fs.lstat(file);
  if (!stat.isFile()) throw new Error(`The save member is not a regular file: ${file}`);
  const hash = crypto.createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  const digest = hash.digest('hex');
  return { digest, identity: JSON.stringify([stat.dev, stat.ino, stat.size, stat.mtimeMs, digest]) };
}

async function matchesFingerprint(file, expected) {
  try {
    return (await fingerprint(file)).identity === expected.identity;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function removeVerifiedSource(save, members, cleanupWarnings) {
  for (const { file, expected } of members) {
    if (!await matchesFingerprint(file, expected)) return false;
  }
  const holding = await fs.mkdtemp(path.join(path.dirname(save.path), '.vortex-save-move-'));
  const displaced = [];
  let keepHolding = false;
  let changed = false;
  try {
    for (const [index, { file, expected }] of members.entries()) {
      const held = path.join(holding, String(index));
      try {
        await fs.rename(file, held);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        changed = true;
        break;
      }
      displaced.push({ file, held });
      if (!await matchesFingerprint(held, expected)) {
        changed = true;
        break;
      }
    }
    return !changed;
  } catch (error) {
    changed = true;
    throw error;
  } finally {
    if (changed) {
      const returned = await Promise.allSettled(displaced.map(({ file, held }) => publishSaveFile(held, file)));
      keepHolding = returned.some(result => result.status === 'rejected');
    }
    if (keepHolding) {
      throw new Error(`A save changed while it was being moved. Recovered files are at ${holding}.`);
    }
    cleanupWarnings.push(...await cleanSaveStaging([holding]));
  }
}

async function moveVerifiedSaveUnits(saves, copy) {
  const staging = await fs.mkdtemp(path.join(os.tmpdir(), 'vortex-save-move-'));
  const cleanupWarnings = [];
  try {
    const staged = [];
    for (const [index, save] of saves.entries()) {
      const root = path.join(staging, String(index));
      const members = [];
      for (const { member, file } of saveMembers(save)) {
        const expected = await fingerprint(file);
        const replica = resolveMember(root, member);
        await fs.mkdir(path.dirname(replica), { recursive: true });
        await fs.copyFile(file, replica, constants.COPYFILE_EXCL);
        if ((await fingerprint(replica)).digest !== expected.digest) {
          throw new Error(`The save changed during the copy: ${file}`);
        }
        members.push({ member, file, expected });
      }
      staged.push({
        save,
        members,
        replica: {
          ...save,
          accountPath: save.accountPath ?? save.root ?? path.dirname(save.path),
          path: resolveMember(root, save.name),
          root,
          members: members.map(({ member }) => member),
          size: undefined,
        },
      });
    }
    const result = await copy(staged.map(({ replica }) => replica));
    const kept = [];
    for (const { save, members } of staged) {
      if (!await removeVerifiedSource(save, members, cleanupWarnings)) kept.push(save.name);
    }
    return { ...result, kept, cleanupWarnings };
  } finally {
    cleanupWarnings.push(...await cleanSaveStaging([staging]));
  }
}

module.exports = { resolveMember, publishSaveFile, cleanSaveStaging, saveSize, moveVerifiedSaveUnits };
