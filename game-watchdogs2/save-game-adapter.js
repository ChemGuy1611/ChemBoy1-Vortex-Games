'use strict';

const fs = require('node:fs/promises');
const { constants } = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

function resolveMember(root, relative) {
  const parts = relative.split(/[\\/]/);
  if (parts.some(part => !part || part === '.' || part === '..' || part.includes(':'))) {
    throw new Error(`Invalid save member path: ${relative}`);
  }
  return path.join(root, ...parts);
}

async function listDirectory(folder) {
  try {
    return await fs.readdir(folder, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function hashSave(save) {
  const members = save.members || [];
  const hash = crypto.createHash('sha256');
  if (members.length <= 1) {
    const file = members.length === 0 ? save.path : resolveMember(save.root, members[0]);
    return hash.update(await fs.readFile(file)).digest('hex');
  }
  for (const relative of [...members].sort()) {
    const content = await fs.readFile(resolveMember(save.root, relative));
    hash.update(JSON.stringify([relative.replaceAll('\\', '/'), content.length]));
    hash.update(content);
  }
  return hash.digest('hex');
}

async function ensureMemberFolder(root, relativeFolder) {
  let folder = root;
  if (relativeFolder === '.') return;
  for (const part of relativeFolder.split(path.sep)) {
    folder = path.join(folder, part);
    try {
      await fs.mkdir(folder);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
    const stat = await fs.lstat(folder);
    if (!stat.isDirectory()) throw new Error(`Invalid save destination directory: ${folder}`);
  }
}

class SaveGameAdapter {
  identifySaves() {
    throw new Error('Implement identifySaves in the game adapter.');
  }

  getSaveVersion() {
    return undefined;
  }

  async listSaves(folder) {
    const entries = await listDirectory(folder);
    const units = await this.identifySaves(folder, entries);
    const results = [];
    for (const unit of units) {
      if (!unit.members?.length) continue;
      const stats = await Promise.all(unit.members.map(member => fs.lstat(resolveMember(folder, member))));
      if (stats.some(stat => !stat.isFile())) continue;
      results.push({
        ...unit,
        root: folder,
        path: resolveMember(folder, unit.name),
        size: stats.reduce((sum, stat) => sum + stat.size, 0),
        modified: new Date(Math.max(...stats.map(stat => stat.mtimeMs))),
      });
    }
    return results.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  }

  async collectSaveFiles(root) {
    const result = [];
    const visit = async folder => {
      const units = await this.listSaves(folder);
      result.push(...units.map(unit => ({ ...unit, gameId: this.getSaveVersion(unit, root) })));
      const claimed = new Set(units.flatMap(unit => unit.members
        .filter(member => /[\\/]/.test(member)).map(member => member.split(/[\\/]/)[0])));
      for (const entry of await listDirectory(folder)) {
        if (entry.isDirectory() && !claimed.has(entry.name)) await visit(path.join(folder, entry.name));
      }
    };
    await visit(root);
    return result.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  }

  planSaveCopies(items) {
    return items;
  }

  async copySaveUnit(save, destination, destinationName) {
    const members = save.members?.length ? save.members : [save.name];
    if (destinationName !== undefined && members.length !== 1) {
      throw new Error('Only single-file saves can be renamed during copy.');
    }
    const targets = members.map(member => ({
      source: save.root === undefined ? save.path : resolveMember(save.root, member),
      target: resolveMember(destination, destinationName ?? member),
    }));
    const copied = [];
    await fs.mkdir(destination, { recursive: true });
    try {
      for (const { source, target } of targets) {
        await ensureMemberFolder(destination, path.relative(destination, path.dirname(target)));
        await fs.copyFile(source, target, constants.COPYFILE_EXCL);
        copied.push(target);
      }
    } catch (error) {
      await Promise.all(copied.map(file => fs.unlink(file)));
      throw error;
    }
  }

  async copyUniqueSaves(imports, destination) {
    const existing = await this.listSaves(destination);
    const hashes = new Set(await Promise.all(existing.map(hashSave)));
    const unique = [];
    for (const save of imports) {
      const hash = await hashSave(save);
      if (hashes.has(hash)) continue;
      hashes.add(hash);
      unique.push(save);
    }
    const planned = this.planSaveCopies(unique, existing.map(save => save.name));
    for (const save of planned) await this.copySaveUnit(save, destination, save.destinationName);
    return { planned, duplicates: imports.length - unique.length };
  }
}

module.exports = { SaveGameAdapter };
