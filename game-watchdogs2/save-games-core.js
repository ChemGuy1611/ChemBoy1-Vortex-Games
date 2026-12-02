'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SaveGameAdapter } = require('./save-game-adapter.js');
const { createSaveProgressReader } = require('./save-progress-reader.js');
const GAME_IDS = ['2688', '3619'];
const SAVE_NAME = /^\d+\.save$/i;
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
    };
  } catch {
    return { customPaths: [], ignoredPaths: [] };
  }
}

async function writeAccountSettings(userDataPath, settings) {
  const settingsPath = getAccountSettingsPath(userDataPath);
  await fs.promises.mkdir(path.dirname(settingsPath), { recursive: true });
  await fs.promises.writeFile(settingsPath, `${JSON.stringify(settings, null, 2)}\n`, 'utf8');
}

function makeAccount(pathName, direct = false) {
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
    label: direct ? `${sourceName} save folder · ${id}` : `Ubisoft account · ${id.slice(-8)}`,
  };
}

async function accountHasSaves(accountPath) {
  if ((await listSaves(accountPath)).length > 0) return true;
  for (const gameId of GAME_IDS) {
    try {
      if ((await fs.promises.stat(path.join(accountPath, gameId))).isDirectory()) return true;
    } catch { /* No save folder for this game id. */ }
  }
  return false;
}

async function scanAccounts(rootPath) {
  let entries;
  try {
    entries = await fs.promises.readdir(rootPath, { withFileTypes: true });
  } catch {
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

async function listManagedAccounts(userDataPath, rootPath) {
  const settings = await readAccountSettings(userDataPath);
  const ignored = new Set(settings.ignoredPaths.map(normalizePathKey));
  const byPath = new Map();
  for (const account of await scanAccounts(rootPath)) {
    if (!ignored.has(normalizePathKey(account.path))) byPath.set(normalizePathKey(account.path), account);
  }
  for (const accountPath of settings.customPaths) {
    const key = normalizePathKey(accountPath);
    if (ignored.has(key) || byPath.has(key)) continue;
    if (await accountHasSaves(accountPath)) {
      byPath.set(key, makeAccount(accountPath, (await listSaves(accountPath)).length > 0));
    }
  }
  return [...byPath.values()].sort((a, b) => a.label.localeCompare(b.label));
}

async function addManagedAccount(userDataPath, rootPath, accountPath) {
  const stat = await fs.promises.stat(accountPath);
  if (!stat.isDirectory() || !(await accountHasSaves(accountPath))) {
    throw new Error('The selected folder must contain numbered .save files, or a 2688/3619 folder.');
  }
  const settings = await readAccountSettings(userDataPath);
  settings.ignoredPaths = settings.ignoredPaths.filter(item => normalizePathKey(item) !== normalizePathKey(accountPath));
  const relative = path.relative(path.resolve(rootPath), path.resolve(accountPath));
  const isDefaultAccount = relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
  if (isDefaultAccount) {
    settings.customPaths = settings.customPaths.filter(item => normalizePathKey(item) !== normalizePathKey(accountPath));
  } else if (!settings.customPaths.some(item => normalizePathKey(item) === normalizePathKey(accountPath))) {
    settings.customPaths.push(path.resolve(accountPath));
  }
  await writeAccountSettings(userDataPath, settings);
  return makeAccount(accountPath);
}

async function forgetManagedAccount(userDataPath, rootPath, accountPath) {
  const settings = await readAccountSettings(userDataPath);
  settings.customPaths = settings.customPaths.filter(item => normalizePathKey(item) !== normalizePathKey(accountPath));
  const relative = path.relative(path.resolve(rootPath), path.resolve(accountPath));
  const isDefaultAccount = relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
  if (isDefaultAccount && !settings.ignoredPaths.some(item => normalizePathKey(item) === normalizePathKey(accountPath))) {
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

function normalizeSaveIds(ids) {
  return (Array.isArray(ids) ? ids.flat(Infinity) : [ids]).filter(id => typeof id === 'string');
}

function planImportSlots(imports, existingNames) {
  const used = new Set(existingNames.map(name => name.toLowerCase()));
  const result = [];
  let next = 1;
  for (const item of imports) {
    const requested = item.name.match(/^(\d+)\.save$/i)?.[1];
    let name = requested === undefined ? undefined : `${Number(requested)}.save`;
    if (name === undefined || used.has(name.toLowerCase())) {
      while (used.has(`${next}.save`.toLowerCase())) next += 1;
      name = `${next}.save`;
      next += 1;
    }
    used.add(name.toLowerCase());
    result.push({ ...item, destinationName: name });
  }
  return result;
}

class WatchDogs2SaveAdapter extends SaveGameAdapter {
  identifySaves(_folder, entries) {
    return entries.filter(entry => entry.isFile() && SAVE_NAME.test(entry.name))
      .map(entry => ({ name: entry.name, members: [entry.name] }));
  }

  getSaveVersion(save, root) {
    return path.relative(root, save.path).split(/[\\/]/).find(segment => GAME_IDS.includes(segment));
  }

  planSaveCopies(items, existingNames) {
    return planImportSlots(items, existingNames);
  }

  getSaveRoot = getSaveRoot;
  listManagedAccounts = listManagedAccounts;
  getProfileSavePath = getProfileSavePath;
  addManagedAccount = addManagedAccount;
  forgetManagedAccount = forgetManagedAccount;
  readProgress = readSaveProgress;
}

const adapter = new WatchDogs2SaveAdapter();
const listSaves = adapter.listSaves.bind(adapter);
const collectSaveFiles = adapter.collectSaveFiles.bind(adapter);
const copyUniqueSaves = adapter.copyUniqueSaves.bind(adapter);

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
  listSaves,
  collectSaveFiles,
  parseSaveProgress,
  readSaveProgress,
  planImportSlots,
  normalizeSaveIds,
  copyUniqueSaves,
};
