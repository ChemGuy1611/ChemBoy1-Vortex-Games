'use strict';

const fs = require('node:fs/promises');
const { constants, createReadStream } = require('node:fs');
const path = require('node:path');
const { resolveMember, saveSize } = require('./save-file-transaction.js');
const crypto = require('node:crypto');
const { saveManifestEntry, writeSaveManifest } = require('./save-game-manifest.js');

/**
 * @typedef {object} SaveUnit
 * @property {string} name Name of the primary file or slot folder.
 * @property {string} path Full path of the primary file or slot folder.
 * @property {string} [root] Directory used to resolve member paths.
 * @property {string[]} [members] All files belonging to the save, relative to root.
 * @property {string} [versionId] Game edition or store variant, when known.
 * @property {string} [slotName] Original save name or slot when recorded in a manifest.
 * @property {string} [snapshotId] Identifier of the backup snapshot when known.
 * @property {string} [gameId] Legacy adapter field for the save variant.
 * @property {number} [size]
 * @property {Date} [modified]
 */

/**
 * @typedef {object} SaveLocation
 * @property {string} path
 * @property {string} label
 * @property {boolean} [direct] Whether path itself contains the saves.
 * @property {string} [versionId] Explicit variant for a direct path.
 */

/**
 * @typedef {object} SaveAdapter
 * @property {() => string} getSaveRoot
 * @property {(userData: string, root: string) => Promise<SaveLocation[]>} listManagedAccounts
 * @property {(userData: string, profileId: string, versionId: string) => string} getProfileSavePath
 * @property {(folder: string) => Promise<SaveUnit[]>} listSaves
 * @property {(folder: string, observe?: Function) => Promise<SaveUnit[]>} collectSaveFiles
 * @property {(folder: string) => Promise<SaveUnit[]>} listProfileSaves
 * @property {(saves: SaveUnit[], destination: string) => Promise<{planned: SaveUnit[], duplicates: number}>} copyUniqueSaves
 * @property {(save: SaveUnit) => Promise<void>} removeSaveUnit
 * @property {(userData: string, root: string, folder: string, versionId?: string) => Promise<SaveLocation>} addManagedAccount
 * @property {(userData: string, root: string, folder: string) => Promise<void>} forgetManagedAccount
 * @property {(folder: string) => Promise<SaveLocation>} [inspectSaveLocation]
 * @property {(file: string, save: SaveUnit) => Promise<object | undefined>} [readProgress]
 * @property {(save: SaveUnit, destination: string) => Promise<void>} [copySaveUnit]
 * @property {Function} [planLiveRestore]
 * @property {Function} [restoreLiveSaves]
 * @property {Function} [restoreLiveSaveBatch]
 * @property {Function} [getLegacyRestorePrompt]
 */

const REQUIRED_ADAPTER_METHODS = [
  'getSaveRoot', 'listManagedAccounts', 'getProfileSavePath', 'listSaves', 'collectSaveFiles',
  'listProfileSaves', 'copyUniqueSaves', 'removeSaveUnit', 'addManagedAccount', 'forgetManagedAccount',
];

function isSaveGameAdapter(adapter) {
  return adapter !== null && typeof adapter === 'object'
    && REQUIRED_ADAPTER_METHODS.every(method => typeof adapter[method] === 'function');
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
  const members = [...(save.members || [])].sort();
  const hash = crypto.createHash('sha256');
  const files = members.length === 0 ? [save.path] : members.map(member => resolveMember(save.root, member));
  for (const [index, file] of files.entries()) {
    if (files.length > 1) {
      const { size } = await fs.stat(file);
      hash.update(JSON.stringify([members[index].replaceAll('\\', '/'), size]));
    }
    for await (const chunk of createReadStream(file)) hash.update(chunk);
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

  async listSaves(folder, observe, entries = undefined) {
    entries ??= await listDirectory(folder);
    const units = await this.identifySaves(folder, entries);
    const results = [];
    for (const unit of units) {
      if (!unit.members?.length) continue;
      const stats = await Promise.all(unit.members.map(async member => {
        const file = resolveMember(folder, member);
        const stat = await fs.lstat(file);
        if (observe !== undefined) await observe(file, stat);
        return stat;
      }));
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

  async collectSaveFiles(root, observe) {
    const result = [];
    const visit = async folder => {
      if (observe !== undefined) await observe(folder);
      const entries = await listDirectory(folder);
      const units = await this.listSaves(folder, observe, entries);
      if (observe !== undefined) {
        const directory = path.resolve(folder);
        for (const unit of units) {
          for (const member of unit.members) {
            let parent = path.dirname(path.resolve(resolveMember(folder, member)));
            while (parent !== directory) {
              await observe(parent);
              parent = path.dirname(parent);
            }
          }
        }
      }
      result.push(...units.map(unit => ({ ...unit, versionId: this.getSaveVersion(unit, root) })));
      const claimed = new Set(units.flatMap(unit => unit.members
        .filter(member => /[\\/]/.test(member)).map(member => member.split(/[\\/]/)[0])));
      for (const entry of entries) {
        if (entry.isDirectory() && !claimed.has(entry.name)) await visit(path.join(folder, entry.name));
      }
    };
    await visit(root);
    return result.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  }

  listProfileSaves(folder) {
    return this.listSaves(folder);
  }

  getDeduplicationIdentity(save) {
    return save.slotName ?? save.name;
  }

  async removeSaveUnit(save) {
    const files = save.members?.length
      ? save.members.map(member => resolveMember(save.root, member))
      : [save.path];
    for (const file of new Set(files)) await fs.unlink(file);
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

  async copyPlannedSaves(planned, destination) {
    for (const save of planned) {
      const folder = save.destinationFolder === undefined
        ? destination : resolveMember(destination, save.destinationFolder);
      await this.copySaveUnit(save, folder, save.destinationName);
    }
  }

  async copyUniqueSaves(imports, destination) {
    const existing = await this.listProfileSaves(destination);
    const candidates = new Map();
    const seen = new Set();
    const bucket = async save => {
      const size = save.size ?? await saveSize(save);
      return JSON.stringify([this.getDeduplicationIdentity(save), size]);
    };
    for (const save of existing) {
      const key = await bucket(save);
      if (!candidates.has(key)) candidates.set(key, []);
      candidates.get(key).push(save);
    }
    const hashes = new Map();
    const unique = [];
    for (const save of imports) {
      const key = await bucket(save);
      const hash = await hashSave(save);
      const identity = JSON.stringify([key, hash]);
      if (seen.has(identity)) continue;
      seen.add(identity);
      let duplicate = false;
      for (const candidate of candidates.get(key) || []) {
        if (!hashes.has(candidate)) hashes.set(candidate, await hashSave(candidate));
        if (hashes.get(candidate) === hash) {
          duplicate = true;
          break;
        }
      }
      if (!duplicate) unique.push(save);
    }
    const planned = this.planSaveCopies(unique, existing.map(save => save.name));
    await this.copyPlannedSaves(planned, destination);
    return { planned, duplicates: imports.length - unique.length };
  }
}

function bindAdapterMethod(adapter, name) {
  const method = adapter[name];
  return typeof method === 'function' ? method.bind(adapter) : undefined;
}

function resolveSaveGameCapabilities(adapter) {
  const readProgress = bindAdapterMethod(adapter, 'readProgress');
  const copySaveUnit = bindAdapterMethod(adapter, 'copySaveUnit') ?? SaveGameAdapter.prototype.copySaveUnit;
  const plan = bindAdapterMethod(adapter, 'planLiveRestore');
  const restore = bindAdapterMethod(adapter, 'restoreLiveSaves');
  const restoreBatch = bindAdapterMethod(adapter, 'restoreLiveSaveBatch');
  const getPrompt = bindAdapterMethod(adapter, 'getLegacyRestorePrompt');
  if ((plan === undefined || restore === undefined)
      && [plan, restore, restoreBatch, getPrompt].some(method => method !== undefined)) {
    throw new Error('Live restore requires both planLiveRestore and restoreLiveSaves.');
  }
  const liveRestore = plan === undefined ? undefined : {
    plan,
    restore,
    restoreBatch,
    getPrompt: getPrompt ?? (() => undefined),
  };
  const inspectSaveLocation = bindAdapterMethod(adapter, 'inspectSaveLocation');
  return { readProgress, copySaveUnit, liveRestore, inspectSaveLocation };
}

/** @param {SaveLocation} location */
function resolveLiveSaveFolder(location, version) {
  return location.direct ? location.path : path.join(location.path, version.folder ?? version.id);
}

/** @param {SaveUnit[]} saves */
function groupSaveUnits(saves, versionIds, defaultVersionId) {
  const groups = new Map();
  for (const save of saves) {
    const requested = save.versionId ?? save.gameId;
    const versionId = versionIds.includes(requested) ? requested : defaultVersionId;
    const group = groups.get(versionId) || [];
    group.push(save);
    groups.set(versionId, group);
  }
  return groups;
}

async function exportSaveUnits(copySaveUnit, saves, destination) {
  const entries = [];
  for (const [index, save] of saves.entries()) {
    const versionId = save.versionId ?? save.gameId;
    const version = typeof versionId === 'string' && /^[a-z0-9_-]+$/i.test(versionId) ? versionId : 'unknown-version';
    const source = typeof save.kind === 'string' && /^[a-z]+$/i.test(save.kind) ? save.kind : 'save';
    const folder = path.join(destination, version, `${source}-${index + 1}`);
    await copySaveUnit(save, folder);
    entries.push(saveManifestEntry(path.relative(destination, path.join(folder, save.name)), save));
  }
  await writeSaveManifest(destination, entries);
}

function scanStamp(stat) {
  return `${stat.size}:${stat.mtimeMs}:${stat.ctimeMs}:${stat.ino}`;
}

async function readScanStamp(file) {
  try {
    return scanStamp(await fs.stat(file));
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return undefined;
    throw error;
  }
}

async function scanIsCurrent(observed) {
  for (const [file, stamp] of observed) {
    if (await readScanStamp(file) !== stamp) return false;
  }
  return true;
}

function createSaveScanCache(readProgress) {
  const progress = new Map();
  const mods = new Map();

  return {
    async readProgress(filePath, save) {
      if (readProgress === undefined) return undefined;
      const modified = +save.modified;
      if (!Number.isFinite(modified) || !Number.isFinite(save.size)) {
        return readProgress(filePath, save);
      }
      const cached = progress.get(filePath);
      if (cached?.modified === modified && cached.size === save.size) return cached.value;

      const value = Promise.resolve().then(() => readProgress(filePath, save));
      const entry = { modified, size: save.size, value };
      progress.set(filePath, entry);
      if (progress.size > 2048) progress.delete(progress.keys().next().value);
      try {
        return await value;
      } catch (error) {
        if (progress.get(filePath) === entry) progress.delete(filePath);
        throw error;
      }
    },

    async scanMod(id, mod, installPath, scan) {
      const previous = mods.get(id);
      const sameInstall = previous?.mod === mod && previous.installPath === installPath;
      if (sameInstall && previous.pending !== undefined) return previous.pending;

      const entry = { mod, installPath, snapshot: sameInstall ? previous.snapshot : undefined };
      entry.pending = (async () => {
        if (entry.snapshot !== undefined && await scanIsCurrent(entry.snapshot.observed)) {
          return entry.snapshot.files;
        }

        const observed = new Map();
        const observe = async (file, stat) => {
          if (!observed.has(file)) {
            observed.set(file, stat === undefined ? await readScanStamp(file) : scanStamp(stat));
          }
        };
        await observe(installPath);
        const files = await scan(installPath, observe);
        entry.snapshot = { files, observed };
        return files;
      })();
      mods.set(id, entry);
      try {
        return await entry.pending;
      } finally {
        entry.pending = undefined;
      }
    },

    forgetRemovedMods(installedMods) {
      for (const id of mods.keys()) if (installedMods[id]?.installPath === undefined) mods.delete(id);
    },
  };
}

module.exports = {
  SaveGameAdapter,
  isSaveGameAdapter,
  resolveSaveGameCapabilities,
  resolveLiveSaveFolder,
  groupSaveUnits,
  exportSaveUnits,
  createSaveScanCache,
};
