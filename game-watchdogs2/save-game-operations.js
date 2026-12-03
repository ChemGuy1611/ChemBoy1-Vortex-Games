'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { applySaveManifests } = require('./save-game-manifest.js');
const {
  resolveSaveGameCapabilities, resolveLiveSaveFolder, groupSaveUnits, exportSaveUnits, createSaveScanCache,
} = require('./save-game-adapter.js');

function createSaveGameOperations(config, userDataPath) {
  const { adapter, gameId, gameName, versions } = config;
  const versionIds = versions.map(version => version.id);
  const versionsById = new Map(versions.map(version => [version.id, version]));
  const defaultVersionId = config.defaultVersionId || versionIds[0];
  const saveExtension = config.saveExtension || '.save';
  const { readProgress, copySaveUnit, liveRestore } = resolveSaveGameCapabilities(adapter);
  const scanCache = createSaveScanCache(readProgress);
  const profilePathFor = (profileId, versionId) => adapter.getProfileSavePath(userDataPath, profileId, versionId);
  const directVersionFor = account => path.resolve(account.path).split(/[\\/]/).find(id => versionIds.includes(id));

  const readLiveSaves = async accountList => {
    const result = [];
    for (const account of accountList) {
      const accountVersions = account.direct
        ? [versionsById.get(directVersionFor(account) || defaultVersionId)]
        : versions;
      for (const version of accountVersions) {
        const folder = resolveLiveSaveFolder(account, version);
        for (const save of await adapter.listSaves(folder)) {
          const filePath = save.path || path.join(folder, save.name);
          result.push({
            ...save,
            path: filePath,
            versionId: version.id,
            accountPath: account.path,
            accountLabel: account.label,
            progress: await scanCache.readProgress(filePath, save),
          });
        }
      }
    }
    return result;
  };

  const readProfileSaves = async profileList => {
    const result = [];
    for (const profile of profileList) {
      for (const version of versions) {
        const folder = profilePathFor(profile.id, version.id);
        for (const save of await adapter.listProfileSaves(folder)) {
          const filePath = save.path || path.join(folder, save.name);
          result.push({
            ...save,
            path: filePath,
            versionId: versionIds.includes(save.versionId) ? save.versionId : version.id,
            profileId: profile.id,
            profileName: profile.name,
            progress: await scanCache.readProgress(filePath, save),
          });
        }
      }
    }
    return result;
  };

  const scanInstalledSaveMods = async mods => {
    const found = [];
    scanCache.forgetRemovedMods(mods);
    for (const [modId, { mod, installPath }] of Object.entries(mods)) {
      if (installPath === undefined) continue;
      try {
        const files = await scanCache.scanMod(modId, mod, installPath, async (folder, observe) => {
          const saves = await applySaveManifests(folder, await adapter.collectSaveFiles(folder, observe), observe);
          for (const item of saves) {
            await observe(item.path);
            if (item.size === undefined || item.modified === undefined) {
              const stat = await fs.stat(item.path);
              item.size ??= stat.size;
              item.modified ??= stat.mtime;
            }
            const versionId = item.versionId ?? item.gameId;
            item.versionId = versionIds.includes(versionId) ? versionId : defaultVersionId;
            item.progress = await scanCache.readProgress(item.path, item);
          }
          return saves;
        });
        if (files.length > 0) {
          found.push({ id: modId, name: mod.attributes?.modName || mod.name || modId, files });
        }
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
    return found;
  };

  const scan = async (profiles, mods) => {
    const accounts = await adapter.listManagedAccounts(userDataPath, adapter.getSaveRoot());
    const [liveSaves, profileSaves, saveMods] = await Promise.all([
      readLiveSaves(accounts),
      readProfileSaves(profiles),
      scanInstalledSaveMods(mods),
    ]);
    return { accounts, liveSaves, profileSaves, saveMods };
  };

  const copyToProfile = async (saves, profileId) => {
    const groups = groupSaveUnits(saves, versionIds, defaultVersionId);
    let copied = 0;
    let duplicates = 0;
    for (const [versionId, items] of groups) {
      const versionedSaves = items.map(save => ({ ...save, versionId }));
      const result = await adapter.copyUniqueSaves(versionedSaves, profilePathFor(profileId, versionId));
      copied += result.planned.length;
      duplicates += result.duplicates;
    }
    return { copied, duplicates };
  };

  const importFromPath = async (selected, profileId, { extractArchive, chooseVersion }) => {
    let temporaryPath;
    try {
      let imports;
      if (path.extname(selected).toLowerCase() === saveExtension.toLowerCase()) {
        const folder = path.dirname(selected);
        const saves = await adapter.listSaves(folder);
        const matchingSave = saves.find(save => path.relative(selected, save.path || path.join(folder, save.name)) === '');
        imports = [matchingSave || { path: selected, name: path.basename(selected) }];
      } else {
        const importRoot = path.join(userDataPath, config.importTempFolder || gameId + '-save-import');
        await fs.mkdir(importRoot, { recursive: true });
        temporaryPath = await fs.mkdtemp(path.join(importRoot, 'extract-'));
        await extractArchive(selected, temporaryPath);
        imports = await applySaveManifests(temporaryPath, await adapter.collectSaveFiles(temporaryPath));
      }
      if (imports.length === 0) return { empty: true };
      if (imports.some(item => !versionIds.includes(item.versionId ?? item.gameId))) {
        const versionId = await chooseVersion(versions);
        if (!versionIds.includes(versionId)) return;
        imports = imports.map(item => ({
          ...item,
          versionId: versionIds.includes(item.versionId ?? item.gameId) ? (item.versionId ?? item.gameId) : versionId,
        }));
      }
      return await copyToProfile(imports, profileId);
    } finally {
      if (temporaryPath !== undefined) {
        await fs.rm(temporaryPath, { recursive: true, force: true }).catch(() => undefined);
      }
    }
  };

  const prepareRestore = async (rows, account, profileId, chooseSlot) => {
    if (liveRestore !== undefined && profileId === undefined) throw new Error('A profile is required for restore backups.');
    const groups = groupSaveUnits(rows, versionIds, defaultVersionId);
    const destinations = [];
    const directoryKeys = new Set();
    if (account.direct) {
      const directVersion = directVersionFor(account);
      if (groups.size !== 1 || (directVersion !== undefined && !groups.has(directVersion))) {
        throw new Error('Choose a save location for the selected save version.');
      }
    }
    for (const [version, imports] of groups) {
      const directory = resolveLiveSaveFolder(account, versionsById.get(version));
      const directoryKey = process.platform === 'win32' ? path.resolve(directory).toLowerCase() : path.resolve(directory);
      if (directoryKeys.has(directoryKey)) {
        throw new Error('Choose saves from one version when the versions use the same folder.');
      }
      directoryKeys.add(directoryKey);
      const chosenSaves = [];
      for (const save of imports) {
        const prompt = liveRestore?.getPrompt(save);
        if (prompt === undefined) {
          chosenSaves.push(save);
          continue;
        }
        const target = await chooseSlot(save, prompt);
        if (!prompt.choices.includes(target)) return;
        chosenSaves.push({ ...save, restoreTargetName: target });
      }
      const plan = await liveRestore?.plan(chosenSaves, directory);
      destinations.push({ version, imports, directory, plan });
    }

    return { destinations, profileId, versionIds: [...groups.keys()] };
  };

  const restore = async ({ destinations, profileId }) => {
    if (liveRestore?.restoreBatch !== undefined) {
      const result = await liveRestore.restoreBatch(destinations.map(({ version, directory, plan }) => ({
        plans: plan,
        destination: directory,
        backupDirectory: profilePathFor(profileId, version),
      })));
      return { imported: result.planned.length, duplicates: result.duplicates };
    }
    let imported = 0;
    let duplicates = 0;
    for (const { version, imports, directory, plan } of destinations) {
      const result = liveRestore !== undefined
        ? await liveRestore.restore(plan, directory, profilePathFor(profileId, version))
        : await adapter.copyUniqueSaves(imports, directory);
      imported += result.planned.length;
      duplicates += result.duplicates;
    }
    return { imported, duplicates };
  };

  const removeSaves = async rows => {
    for (const row of rows) await adapter.removeSaveUnit(row);
  };

  const moveProfileSaves = async (rows, destinationProfileId) => {
    const result = await copyToProfile(rows, destinationProfileId);
    await removeSaves(rows);
    return result;
  };

  const exportSaves = async (rows, destinationRoot) => {
    const exportRoot = path.join(destinationRoot, gameName);
    await fs.mkdir(exportRoot, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const destination = await fs.mkdtemp(path.join(exportRoot, timestamp + '-'));
    await exportSaveUnits(copySaveUnit, rows, destination);
    return destination;
  };

  return {
    scan,
    readLiveSaves,
    readProfileSaves,
    addAccount: selected => adapter.addManagedAccount(userDataPath, adapter.getSaveRoot(), selected),
    forgetAccount: selected => adapter.forgetManagedAccount(userDataPath, adapter.getSaveRoot(), selected),
    copyToProfile,
    importFromPath,
    requiresRestoreBackup: liveRestore !== undefined,
    prepareRestore,
    restore,
    removeSaves,
    moveProfileSaves,
    exportSaves,
  };
}

module.exports = { createSaveGameOperations };
