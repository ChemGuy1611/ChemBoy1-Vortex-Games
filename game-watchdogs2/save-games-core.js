'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { publishSaveFile, cleanSaveStaging } = require('./save-file-transaction.js');
const { SaveGameAdapter } = require('./save-game-adapter.js');
const { applySaveManifests, saveManifestEntry, writeSaveManifest } = require('./save-game-manifest.js');
const { createSaveProgressReader } = require('./save-progress-reader.js');
const GAME_IDS = ['2688', '3619'];
const SAVE_NAME = /^\d+\.save$/i;
const PLAYABLE_SLOTS = ['2.save', '3.save', '4.save'];
const COMPANION_FILE = '1.save';
const PROFILE_ID = /^[a-z0-9_-]+$/i;

function getSaveRoot() {
  const candidates = [];
  try {
    const winapi = require('winapi-bindings');
    for (const key of ['Software\\Wow6432Node\\Ubisoft\\Launcher', 'Software\\Ubisoft\\Launcher']) {
      try {
        const value = winapi.RegGetValue('HKEY_LOCAL_MACHINE', key, 'InstallDir')?.value;
        if (typeof value === 'string' && value.length > 0) {
          candidates.push(path.join(value, 'savegames'));
        }
      } catch { /* Registry key not present. */ }
    }
  } catch { /* Vortex supplies winapi-bindings; the fallback below is still useful. */ }

  candidates.push(path.join(
    process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)',
    'Ubisoft', 'Ubisoft Game Launcher', 'savegames',
  ));
  return candidates.find(candidate => fs.existsSync(candidate)) || candidates[candidates.length - 1];
}

function getProfileSavePath(userDataPath, profileId, gameId) {
  if (typeof profileId !== 'string' || !PROFILE_ID.test(profileId)) {
    throw new Error('Invalid Vortex profile id.');
  }
  if (!GAME_IDS.includes(gameId)) {
    throw new Error('Unsupported Watch Dogs 2 save version.');
  }
  return path.join(userDataPath, 'watchdogs2-save-profiles', profileId, gameId);
}

function getAccountSettingsPath(userDataPath) {
  if (typeof userDataPath !== 'string' || userDataPath.length === 0) {
    throw new Error('Invalid Vortex user data path.');
  }
  return path.join(userDataPath, 'watchdogs2-save-accounts.json');
}

function normalizePathKey(value) {
  return path.resolve(value).toLowerCase();
}

async function readAccountSettings(userDataPath) {
  try {
    const content = await fs.promises.readFile(getAccountSettingsPath(userDataPath), 'utf8');
    const parsed = JSON.parse(content);
    return {
      customPaths: Array.isArray(parsed.customPaths) ? parsed.customPaths.filter(item => typeof item === 'string') : [],
      ignoredPaths: Array.isArray(parsed.ignoredPaths) ? parsed.ignoredPaths.filter(item => typeof item === 'string') : [],
      directVersions: Object.fromEntries(Object.entries(parsed.directVersions ?? {}).filter(([, id]) => GAME_IDS.includes(id))),
    };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return { customPaths: [], ignoredPaths: [], directVersions: {} };
  }
}

async function writeAccountSettings(userDataPath, settings) {
  const settingsPath = getAccountSettingsPath(userDataPath);
  await fs.promises.mkdir(path.dirname(settingsPath), { recursive: true });
  await fs.promises.writeFile(settingsPath, `${JSON.stringify(settings, null, 2)}\n`, 'utf8');
}

function makeAccount(pathName, direct = false, explicitVersion) {
  const id = path.basename(pathName);
  const lowerPath = pathName.toLowerCase();
  const sourceName = lowerPath.includes('gog') ? 'GOG'
    : lowerPath.includes('epic') ? 'Epic Games'
      : lowerPath.includes('steam') ? 'Steam'
        : lowerPath.includes('ubisoft') || lowerPath.includes('uplay') ? 'Ubisoft Connect' : 'External';
  return {
    id,
    path: pathName,
    direct,
    versionId: direct ? explicitVersion ?? (GAME_IDS.includes(id) ? id : undefined) : undefined,
    label: direct ? `${sourceName} save folder · ${id}` : `Ubisoft account · ${id.slice(-8)}`,
  };
}

async function accountHasSaves(accountPath) {
  if ((await listSaves(accountPath)).length > 0) return true;
  for (const gameId of GAME_IDS) {
    try {
      if ((await fs.promises.stat(path.join(accountPath, gameId))).isDirectory()) return true;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return false;
}

async function scanAccounts(rootPath) {
  let entries;
  try {
    entries = await fs.promises.readdir(rootPath, { withFileTypes: true });
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return [];
  }
  const accounts = [];
  for (const entry of entries.filter(item => item.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const accountPath = path.join(rootPath, entry.name);
    if (await accountHasSaves(accountPath)) {
      accounts.push(makeAccount(accountPath, (await listSaves(accountPath)).length > 0));
    }
  }
  return accounts;
}

function localSavePath(documents) {
  return path.join(documents, 'CPY_SAVES', 'CPY', 'UPLAY', '2688');
}

async function listManagedAccounts(userDataPath, rootPath, documents) {
  const settings = await readAccountSettings(userDataPath);
  const ignored = new Set(settings.ignoredPaths.map(normalizePathKey));
  const byPath = new Map();
  for (const account of await scanAccounts(rootPath)) {
    const key = normalizePathKey(account.path);
    if (!ignored.has(key)) byPath.set(key, makeAccount(account.path, account.direct, settings.directVersions[key]));
  }
  if (documents) {
    const local = localSavePath(documents);
    const key = normalizePathKey(local);
    if (!ignored.has(key) && (await listSaves(local)).length > 0) {
      byPath.set(key, { ...makeAccount(local, true), label: 'CPY · 2688' });
    }
  }
  for (const accountPath of settings.customPaths) {
    const key = normalizePathKey(accountPath);
    if (ignored.has(key) || byPath.has(key)) continue;
    if (await accountHasSaves(accountPath)) {
      byPath.set(key, makeAccount(accountPath, (await listSaves(accountPath)).length > 0, settings.directVersions[key]));
    }
  }
  return [...byPath.values()].sort((a, b) => a.label.localeCompare(b.label));
}

function isDiscoveredAccount(rootPath, accountPath) {
  const relative = path.relative(rootPath, accountPath);
  return relative !== '' && relative !== '..' && !path.isAbsolute(relative) && path.dirname(relative) === '.';
}

async function inspectSaveLocation(accountPath) {
  const stat = await fs.promises.stat(accountPath);
  if (!stat.isDirectory() || !(await accountHasSaves(accountPath))) {
    throw new Error('The selected folder must contain numbered .save files, or a 2688/3619 folder.');
  }
  return makeAccount(path.resolve(accountPath), (await listSaves(accountPath)).length > 0);
}

async function addManagedAccount(userDataPath, rootPath, accountPath, versionId) {
  const account = await inspectSaveLocation(accountPath);
  const settings = await readAccountSettings(userDataPath);
  if (account.direct && GAME_IDS.includes(versionId)) {
    settings.directVersions[normalizePathKey(accountPath)] = versionId;
  }
  settings.ignoredPaths = settings.ignoredPaths.filter(item => normalizePathKey(item) !== normalizePathKey(accountPath));
  if (isDiscoveredAccount(rootPath, accountPath)) {
    settings.customPaths = settings.customPaths.filter(item => normalizePathKey(item) !== normalizePathKey(accountPath));
  } else if (!settings.customPaths.some(item => normalizePathKey(item) === normalizePathKey(accountPath))) {
    settings.customPaths.push(path.resolve(accountPath));
  }
  await writeAccountSettings(userDataPath, settings);
  return { ...account, versionId: settings.directVersions[normalizePathKey(accountPath)] ?? account.versionId };
}

async function forgetManagedAccount(userDataPath, rootPath, accountPath, documents) {
  const settings = await readAccountSettings(userDataPath);
  settings.customPaths = settings.customPaths.filter(item => normalizePathKey(item) !== normalizePathKey(accountPath));
  delete settings.directVersions[normalizePathKey(accountPath)];
  const local = documents && normalizePathKey(localSavePath(documents)) === normalizePathKey(accountPath);
  if ((local || isDiscoveredAccount(rootPath, accountPath))
      && !settings.ignoredPaths.some(item => normalizePathKey(item) === normalizePathKey(accountPath))) {
    settings.ignoredPaths.push(path.resolve(accountPath));
  }
  await writeAccountSettings(userDataPath, settings);
}

function parseSaveProgress(content) {
  const text = Buffer.isBuffer(content) ? content.toString('latin1') : String(content || '');
  const records = [];
  let cursor = 0;
  while (true) {
    const start = text.indexOf('{"type":', cursor);
    if (start < 0) break;
    let depth = 0;
    let quoted = false;
    let escaped = false;
    let parsedEnd = -1;
    for (let index = start; index < text.length; index += 1) {
      const character = text[index];
      if (quoted) {
        if (escaped) escaped = false;
        else if (character === '\\') escaped = true;
        else if (character === '"') quoted = false;
      } else if (character === '"') quoted = true;
      else if (character === '{') depth += 1;
      else if (character === '}') {
        depth -= 1;
        if (depth === 0) {
          parsedEnd = index + 1;
          break;
        }
      }
    }
    if (parsedEnd < 0) break;
    try {
      const record = JSON.parse(text.slice(start, parsedEnd));
      if (typeof record.type === 'string') records.push(record);
    } catch { /* Ignore non-record JSON fragments in unknown save variants. */ }
    cursor = parsedEnd;
  }

  const profile = records.filter(record => record.type === 'custom.PlayerProfile').at(-1)?.obj;
  const saveContext = records.filter(record => record.type === 'context.start.SaveGame').at(-1)?.obj;
  const snapshot = profile || saveContext;
  if (snapshot === undefined) return undefined;
  const number = value => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };
  const followerRecord = records.filter(record => ['custom.TotalFollowers', 'custom.Followers'].includes(record.type)).at(-1)?.obj;
  return {
    storyComplete: number(profile?.StoryComplete),
    mainMissions: number(profile?.MainMissions),
    gameProgression: number(profile?.GameProgression ?? saveContext?.GameProgression),
    totalPlayTime: number(profile?.TotalPlayTime ?? saveContext?.TotalPlayTime),
    followers: number(followerRecord?.TotalFollowers ?? followerRecord?.Followers),
    moneyEarned: number(profile?.MoneyEarnedTotal),
    experience: number(profile?.XpEarnBalance),
  };
}

const readSaveProgress = createSaveProgressReader({ extractProgress: parseSaveProgress });

async function readLiveSlot(filePath) {
  try {
    const stat = await fs.promises.lstat(filePath);
    if (!stat.isFile()) throw new Error(`The save slot is not a regular file: ${filePath}`);
    return await fs.promises.readFile(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return undefined;
  }
}

function sameSlotContents(left, right) {
  return left === undefined ? right === undefined : right !== undefined && left.equals(right);
}

async function restoreDisplacedFile(change, displaced, retained) {
  try {
    await publishSaveFile(displaced, change.target);
  } catch (error) {
    retained.add(change.staging);
    throw new Error(`The slot is occupied or could not be restored. The displaced file is at ${displaced}.`, { cause: error });
  }
}

async function commitLiveRestore(changes, retained) {
  const touched = [];
  try {
    for (const change of changes) {
      const { targetName, target, previous, stagedPath, displacedPath } = change;
      if (previous !== undefined) {
        // Rename captures the actual file at the time of replacement, including an intervening write.
        await fs.promises.rename(target, displacedPath);
        change.displaced = true;
      }
      touched.push(change);
      if (change.displaced && !sameSlotContents(previous, await readLiveSlot(displacedPath))) {
        throw new Error(`Save slot ${targetName} changed. Review the restore and try again.`);
      }
      await publishSaveFile(stagedPath, target);
      change.published = true;
    }
  } catch (error) {
    const rollbackErrors = [];
    for (const change of touched.reverse()) {
      const { targetName, target, incoming, displacedPath, rollbackPath } = change;
      try {
        if (change.published) {
          await fs.promises.rename(target, rollbackPath);
          if (!sameSlotContents(incoming, await readLiveSlot(rollbackPath))) {
            await restoreDisplacedFile(change, rollbackPath, retained);
            throw new Error(`${targetName} changed after the restore wrote it`);
          }
        }
        if (change.displaced) await restoreDisplacedFile(change, displacedPath, retained);
      } catch (rollbackError) {
        rollbackErrors.push(`${targetName}: ${rollbackError.message}`);
      }
    }
    if (rollbackErrors.length > 0) {
      throw new Error(`Restore failed: ${error.message}. Rollback could not restore ${rollbackErrors.join('; ')}. Check the recovery backups in the Vortex profile.`,
        { cause: error });
    }
    throw error;
  }
}

class WatchDogs2SaveAdapter extends SaveGameAdapter {
  restoringLiveSaves = false;

  getOriginalSlotName(save) {
    const recorded = save.slotName?.toLowerCase();
    return [COMPANION_FILE, ...PLAYABLE_SLOTS].includes(recorded) ? recorded : save.name.toLowerCase();
  }

  getLegacyRestoreTargets(save) {
    return SAVE_NAME.test(save.name) && ![COMPANION_FILE, ...PLAYABLE_SLOTS].includes(this.getOriginalSlotName(save))
      ? [...PLAYABLE_SLOTS, COMPANION_FILE]
      : [];
  }

  getLegacyRestorePrompt(save) {
    const choices = this.getLegacyRestoreTargets(save);
    if (choices.length === 0) return undefined;
    return {
      choices,
      message: 'Use 1.save for companion data and 2.save, 3.save, or 4.save for a playable save.',
    };
  }

  async planLiveRestore(saves, destination) {
    const existing = new Map((await this.listSaves(destination)).map(save => [save.name.toLowerCase(), save.name]));
    const available = new Set([COMPANION_FILE, ...PLAYABLE_SLOTS]);
    const plans = saves.map(save => {
      if (!SAVE_NAME.test(save.name)) throw new Error(`Unexpected Watch Dogs 2 save name: ${save.name}`);
      const choices = this.getLegacyRestoreTargets(save);
      const name = save.restoreTargetName ?? this.getOriginalSlotName(save);
      if (choices.length > 0 && !choices.includes(save.restoreTargetName)) {
        throw new Error(`Choose a destination slot for the older backup ${save.name}.`);
      }
      if (available.delete(name)) return { save, name };
      if (save.restoreTargetName !== undefined) throw new Error(`More than one save targets ${name}.`);
      if (name === COMPANION_FILE) throw new Error('Restore one Watch Dogs 2 companion file at a time.');
      return { save };
    });
    for (const plan of plans) {
      if (plan.name !== undefined) continue;
      const candidates = PLAYABLE_SLOTS.filter(name => available.has(name));
      plan.name = candidates.find(name => !existing.has(name)) ?? candidates[0];
      if (plan.name === undefined) throw new Error('Watch Dogs 2 has three playable slots. Restore up to three playable saves at a time.');
      available.delete(plan.name);
    }
    return Promise.all(plans.map(async ({ save, name }) => {
      const targetName = existing.get(name) ?? name;
      return { save, targetName, previous: await readLiveSlot(path.join(destination, targetName)) };
    }));
  }

  restoreLiveSaves(plans, destination, backupDirectory) {
    return this.restoreLiveSaveBatch([{ plans, destination, backupDirectory }]);
  }

  async restoreLiveSaveBatch(destinations) {
    if (this.restoringLiveSaves) throw new Error('A Watch Dogs 2 restore is already running.');
    this.restoringLiveSaves = true;
    const stagingFolders = [];
    const retained = new Set();
    const changes = [];
    let requested = 0;
    let failure;
    let cleanupWarnings;
    try {
      for (const { plans, destination, backupDirectory } of destinations) {
        requested += plans.length;
        changes.push(...await this.stageLiveRestore(plans, destination, backupDirectory, stagingFolders));
      }
      await commitLiveRestore(changes, retained);
    } catch (error) {
      failure = error;
    } finally {
      cleanupWarnings = await cleanSaveStaging(stagingFolders.filter(folder => !retained.has(folder)));
      this.restoringLiveSaves = false;
    }
    if (failure !== undefined) {
      failure.cleanupWarnings = cleanupWarnings;
      throw failure;
    }
    return { planned: changes, duplicates: requested - changes.length, cleanupWarnings };
  }

  async stageLiveRestore(plans, destination, backupDirectory, stagingFolders) {
    if (normalizePathKey(destination) === normalizePathKey(backupDirectory)) {
      throw new Error('Choose a live save location outside the destination backup folder.');
    }
    const changes = [];
    for (const plan of plans) {
      const { save, targetName, previous } = plan;
      if (![COMPANION_FILE, ...PLAYABLE_SLOTS].includes(targetName.toLowerCase())) {
        throw new Error(`Invalid Watch Dogs 2 live save name: ${targetName}`);
      }
      const target = path.join(destination, targetName);
      if (!sameSlotContents(previous, await readLiveSlot(target))) {
        throw new Error(`Save slot ${targetName} changed. Review the restore and try again.`);
      }
      const incoming = await fs.promises.readFile(save.path);
      if (!sameSlotContents(previous, incoming)) changes.push({ ...plan, target, incoming });
    }
    if (changes.length === 0) return changes;

    await fs.promises.mkdir(destination, { recursive: true });
    const staging = await fs.promises.mkdtemp(path.join(destination, '.vortex-restore-'));
    stagingFolders.push(staging);
    const backups = [];
    for (const change of changes) {
      change.staging = staging;
      change.stagedPath = path.join(staging, `${change.targetName}.tmp`);
      change.displacedPath = path.join(staging, `${change.targetName}.displaced`);
      change.rollbackPath = path.join(staging, `${change.targetName}.rollback`);
      await fs.promises.writeFile(change.stagedPath, change.incoming);
      if (change.previous !== undefined) {
        change.backupPath = path.join(staging, change.targetName);
        await fs.promises.writeFile(change.backupPath, change.previous);
        backups.push({ name: change.targetName, path: change.backupPath, accountPath: destination });
      }
    }
    if (backups.length > 0) await this.copyUniqueSaves(backups, backupDirectory);
    return changes;
  }

  identifySaves(_folder, entries) {
    return entries.filter(entry => entry.isFile() && SAVE_NAME.test(entry.name))
      .map(entry => ({ name: entry.name, members: [entry.name] }));
  }

  getSaveVersion(save, root) {
    return path.relative(root, save.path).split(/[\\/]/).reverse().find(segment => GAME_IDS.includes(segment));
  }

  async listProfileSaves(folder) {
    const saves = await this.listSaves(folder);
    let entries;
    try {
      entries = await fs.promises.readdir(folder, { withFileTypes: true });
    } catch (error) {
      if (error.code === 'ENOENT') return saves;
      throw error;
    }
    for (const entry of entries) {
      if (entry.isDirectory() && entry.name.startsWith('snapshot-')) {
        const snapshot = path.join(folder, entry.name);
        const snapshotSaves = await applySaveManifests(snapshot, await this.collectSaveFiles(snapshot));
        saves.push(...snapshotSaves.map(save => ({ ...save, snapshotId: entry.name })));
      }
    }
    return saves;
  }

  getDeduplicationIdentity(save) {
    return this.getOriginalSlotName(save);
  }

  planSaveCopies(items) {
    const sets = new Map();
    let nextSet = 1;
    return items.map(save => {
      if (!SAVE_NAME.test(save.name)) throw new Error(`Unexpected Watch Dogs 2 save name: ${save.name}`);
      const source = normalizePathKey(save.accountPath || save.root || path.dirname(save.path));
      if (!sets.has(source)) sets.set(source, []);
      const sourceSets = sets.get(source);
      const name = save.name.toLowerCase();
      let set = sourceSets.find(candidate => !candidate.names.has(name));
      if (set === undefined) {
        set = { names: new Set(), folder: `set-${nextSet++}` };
        sourceSets.push(set);
      }
      set.names.add(name);
      return { ...save, destinationFolder: set.folder };
    });
  }

  async copyPlannedSaves(planned, destination) {
    if (planned.length === 0) return;
    await fs.promises.mkdir(destination, { recursive: true });
    const staging = await fs.promises.mkdtemp(path.join(destination, '.staging-'));
    const snapshotId = `snapshot-${randomUUID()}`;
    const snapshot = path.join(destination, snapshotId);
    const destinationVersion = path.basename(destination);
    try {
      await super.copyPlannedSaves(planned, staging);
      await writeSaveManifest(staging, planned.map(save => saveManifestEntry(
        path.join(save.destinationFolder, save.name),
        {
          ...save,
          versionId: save.versionId ?? (GAME_IDS.includes(destinationVersion) ? destinationVersion : undefined),
          snapshotId,
        },
      )));
      await fs.promises.rename(staging, snapshot);
    } finally {
      await fs.promises.rm(staging, { recursive: true, force: true });
    }
  }

  getSaveRoot = getSaveRoot;
  constructor(getDocuments = () => undefined) {
    super();
    this.getDocuments = getDocuments;
  }

  listManagedAccounts(userDataPath, rootPath) {
    return listManagedAccounts(userDataPath, rootPath, this.getDocuments());
  }
  getProfileSavePath = getProfileSavePath;
  inspectSaveLocation = inspectSaveLocation;
  addManagedAccount = addManagedAccount;
  forgetManagedAccount(userDataPath, rootPath, accountPath) {
    return forgetManagedAccount(userDataPath, rootPath, accountPath, this.getDocuments());
  }
  readProgress = readSaveProgress;
}

const adapter = new WatchDogs2SaveAdapter();
const listSaves = adapter.listSaves.bind(adapter);

module.exports = {
  adapter,
  WatchDogs2SaveAdapter,
  GAME_IDS,
  SAVE_NAME,
  getSaveRoot,
  getProfileSavePath,
  getAccountSettingsPath,
  scanAccounts,
  listManagedAccounts,
  addManagedAccount,
  forgetManagedAccount,
  parseSaveProgress,
  readSaveProgress,
};
