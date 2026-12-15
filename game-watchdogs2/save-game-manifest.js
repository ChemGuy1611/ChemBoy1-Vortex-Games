'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const MANIFEST_NAME = 'vortex-save-manifest.json';
const SCHEMA_VERSION = 1;

function portablePath(relative) {
  return relative.split(path.sep).join('/');
}

function isRelativeSavePath(value) {
  return typeof value === 'string' && value.split('/').every(part =>
    part !== '' && part !== '.' && part !== '..' && !/[\\:\0]/.test(part));
}

function metadataFor(entry) {
  return {
    slotName: isRelativeSavePath(entry.slotName) ? entry.slotName : undefined,
    versionId: typeof entry.versionId === 'string' && entry.versionId !== '' ? entry.versionId : undefined,
    snapshotId: typeof entry.snapshotId === 'string' && entry.snapshotId !== '' ? entry.snapshotId : undefined,
  };
}

function saveManifestEntry(relativePath, save) {
  return {
    path: portablePath(relativePath),
    ...metadataFor({
      slotName: save.slotName ?? portablePath(save.name),
      versionId: save.versionId ?? save.gameId,
      snapshotId: save.snapshotId,
    }),
  };
}

async function writeSaveManifest(folder, saves) {
  const manifest = { schemaVersion: SCHEMA_VERSION, saves };
  await fs.writeFile(path.join(folder, MANIFEST_NAME), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
}

async function readSaveManifest(folder, observe) {
  const file = path.join(folder, MANIFEST_NAME);
  const entries = new Map();
  let manifest;
  try {
    const stat = await fs.lstat(file);
    if (!stat.isFile()) return entries;
    if (observe !== undefined) await observe(file, stat);
    manifest = JSON.parse(await fs.readFile(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return entries;
    throw error;
  }

  if (manifest?.schemaVersion !== SCHEMA_VERSION || !Array.isArray(manifest.saves)) return entries;
  for (const entry of manifest.saves) {
    if (isRelativeSavePath(entry?.path)) entries.set(entry.path, metadataFor(entry));
  }
  return entries;
}

async function applySaveManifests(root, saves, observe) {
  const rootPath = path.resolve(root);
  const manifests = new Map();
  const result = [];
  for (const save of saves) {
    const file = path.resolve(save.path);
    const relative = path.relative(rootPath, file);
    let metadata;
    if (isRelativeSavePath(portablePath(relative))) {
      let folder = path.dirname(file);
      while (true) {
        if (!manifests.has(folder)) manifests.set(folder, await readSaveManifest(folder, observe));
        metadata = manifests.get(folder).get(portablePath(path.relative(folder, file)));
        if (metadata !== undefined || path.relative(rootPath, folder) === '') break;
        folder = path.dirname(folder);
      }
    }
    result.push(metadata === undefined ? save : {
      ...save,
      slotName: metadata.slotName ?? save.slotName,
      versionId: metadata.versionId ?? save.versionId,
      snapshotId: metadata.snapshotId ?? save.snapshotId,
    });
  }
  return result;
}

module.exports = { applySaveManifests, saveManifestEntry, writeSaveManifest };
