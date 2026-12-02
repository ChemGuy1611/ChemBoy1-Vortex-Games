'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { resolveLiveSaveFolder, groupSaveUnits, exportSaveUnits, createSaveScanCache } = require('./save-game-adapter.js');
const React = require('react');
const { MainPage, Table, Icon, IconBar, selectors, util } = require('vortex-api');
const { Button, Alert } = require('react-bootstrap');
const e = React.createElement;

function makeSaveRows(saves) {
  return saves.reduce((result, save) => {
    result[save.id] = { ...save };
    return result;
  }, {});
}

function formatProgress(progress, t) {
  if (progress === undefined) return '—';
  const parts = [];
  if (progress.mainMissions !== undefined) parts.push(t('{{count}} missions', { count: progress.mainMissions }));
  if (progress.totalPlayTime !== undefined) {
    const minutes = Math.floor(progress.totalPlayTime / 60);
    parts.push(minutes >= 60
      ? t('{{hours}}h {{minutes}}m', { hours: Math.floor(minutes / 60), minutes: minutes % 60 })
      : t('{{count}}m', { count: minutes }));
  }
  return parts.length > 0 ? parts.join(' · ') : '—';
}

function saveAttributes(rowAction, t) {
  return [
    {
      id: 'source',
      name: t('Source'),
      calc: save => save.source,
      customRenderer: save => e('span', { title: save.source }, save.sourceDisplay ?? save.source),
      placement: 'table',
      isDefaultVisible: true,
      isSortable: true,
      isGroupable: true,
      edit: {},
    },
    {
      id: 'name',
      name: t('Save'),
      description: t('Save file'),
      calc: save => save.name,
      placement: 'table',
      isDefaultVisible: true,
      isDefaultSort: true,
      isSortable: true,
      isGroupable: true,
      edit: {},
    },
    {
      id: 'modified',
      name: t('Modified'),
      calc: save => save.modified ? new Date(save.modified) : undefined,
      placement: 'table',
      isDefaultVisible: true,
      isSortable: true,
      isGroupable: true,
      edit: {},
    },
    {
      id: 'progress',
      name: t('Progress'),
      calc: save => save.progressLabel,
      customRenderer: save => e('span', { style: { display: 'block', textAlign: 'left' } }, save.progressLabel),
      placement: 'table',
      isDefaultVisible: true,
      isSortable: true,
      isGroupable: true,
      edit: {},
    },
    {
      id: 'action',
      name: t('Action'),
      calc: save => save.actionLabel,
      customRenderer: save => e(Button, {
        bsSize: 'small',
        style: { width: 104, whiteSpace: 'nowrap' },
        disabled: save.actionDisabled,
        title: save.actionTitle,
        onClick: event => {
          event.stopPropagation();
          return rowAction(save);
        },
      }, save.actionLabel),
      placement: 'table',
      isDefaultVisible: true,
      isSortable: false,
      edit: {},
    },
  ];
}

function SaveGamesPage(props) {
  const api = props.context.api;
  const config = props.config;
  const adapter = config.adapter;
  const gameId = config.gameId;
  const gameName = config.gameName;
  const versions = config.versions;
  const versionIds = versions.map(version => version.id);
  const versionNames = Object.fromEntries(versions.map(version => [version.id, version.label]));
  const versionsById = new Map(versions.map(version => [version.id, version]));
  const defaultVersionId = config.defaultVersionId || versionIds[0];
  const formatProgressLabel = config.formatProgress || formatProgress;
  const saveExtension = config.saveExtension || '.save';
  const versionNameForSave = save => versionNames[save.versionId] || save.versionId || gameName;
  const t = (key, replace) => api.translate(key, { ns: api.NAMESPACE, replace });
  const userDataPath = util.getVortexPath('userData');
  const tableId = `${gameId}-saves-all`;
  const { useSelector } = require('react-redux');
  const groupedBySource = useSelector(state => state.settings?.tables?.[tableId]?.groupBy === 'source');
  const [accounts, setAccounts] = React.useState([]);
  const [liveSaves, setLiveSaves] = React.useState([]);
  const [profileSaves, setProfileSaves] = React.useState([]);
  const [saveMods, setSaveMods] = React.useState([]);
  const [tableSelection, setTableSelection] = React.useState([]);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(undefined);

  const profileState = useSelector(state => state.persistent?.profiles);
  const activeProfileId = useSelector(state => selectors.activeProfile(state)?.id);
  const installedMods = useSelector(state => state.persistent?.mods?.[gameId]);
  const useModernLayout = useSelector(state => state.settings?.window?.useModernLayout ?? true);
  const scanCache = React.useMemo(() => createSaveScanCache(adapter), [adapter]);
  const refreshGeneration = React.useRef(0);
  const profiles = Object.entries(profileState || {})
    .filter(([, profile]) => profile.gameId === gameId)
    .map(([id, profile]) => ({ ...profile, id: profile.id || id }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const profileIdsAndNames = JSON.stringify(profiles.map(profile => [profile.id, profile.name]));
  const destinationProfile = profiles.find(profile => profile.id === activeProfileId) || profiles[0];
  const noAccounts = accounts.length === 0;
  const profilePathFor = (profileId, saveVersionId) => adapter.getProfileSavePath(userDataPath, profileId, saveVersionId);

  const readLiveSaves = async accountList => {
    const result = [];
    for (const account of accountList) {
      const accountVersions = account.direct
        ? [versionsById.get(path.resolve(account.path).split(/[\\/]/).find(id => versionIds.includes(id)) || defaultVersionId)]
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
            versionId: version.id,
            profileId: profile.id,
            profileName: profile.name,
            progress: await scanCache.readProgress(filePath, save),
          });
        }
      }
    }
    return result;
  };

  const scanInstalledSaveMods = async () => {
    const currentState = api.store.getState();
    const mods = currentState?.persistent?.mods?.[gameId] || {};
    const found = [];
    scanCache.forgetRemovedMods(mods);
    for (const [modId, mod] of Object.entries(mods)) {
      const installPath = selectors.getModInstallPath(currentState, gameId, modId);
      if (installPath === undefined) continue;
      try {
        const files = await scanCache.scanMod(modId, mod, installPath, async folder => {
          const saves = await adapter.collectSaveFiles(folder);
          for (const item of saves) {
            if (item.size === undefined || item.modified === undefined) {
              const stat = await fs.promises.stat(item.path);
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

  const refresh = async () => {
    const generation = ++refreshGeneration.current;
    setError(undefined);
    try {
      const saveRoot = adapter.getSaveRoot();
      const nextAccounts = await adapter.listManagedAccounts(userDataPath, saveRoot);
      const nextState = api.store.getState();
      const profileList = Object.entries(nextState?.persistent?.profiles || {})
        .filter(([, profile]) => profile.gameId === gameId)
        .map(([id, profile]) => ({ ...profile, id: profile.id || id }))
        .sort((a, b) => a.name.localeCompare(b.name));
      const [nextLiveSaves, nextProfileSaves, nextModSaves] = await Promise.all([
        readLiveSaves(nextAccounts),
        readProfileSaves(profileList),
        scanInstalledSaveMods(),
      ]);
      if (generation !== refreshGeneration.current) return;
      setAccounts(nextAccounts);
      setLiveSaves(nextLiveSaves);
      setProfileSaves(nextProfileSaves);
      setSaveMods(nextModSaves);
      setTableSelection([]);
    } catch (err) {
      if (generation === refreshGeneration.current) setError(t(err.message || String(err)));
    }
  };

  React.useEffect(() => {
    if (props.active !== false) refresh();
    return () => { refreshGeneration.current += 1; };
  }, [activeProfileId, installedMods, profileIdsAndNames, props.active]);

  const runBusy = async action => {
    setBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (err) {
      setError(t(err.message || String(err)));
    } finally {
      setBusy(false);
    }
  };

  const copyToDirectory = (items, destination) => adapter.copyUniqueSaves(items, destination);

  const copyToProfile = async (saves, profileId) => {
    const groups = groupSaveUnits(saves, versionIds, defaultVersionId);
    let copied = 0;
    let duplicates = 0;
    for (const [versionId, items] of groups) {
      const result = await copyToDirectory(items, profilePathFor(profileId, versionId));
      copied += result.planned.length;
      duplicates += result.duplicates;
    }
    return { copied, duplicates };
  };

  const importFilesToProfile = async imports => {
    if (destinationProfile === undefined) throw new Error(t('Create a {{game}} Vortex profile first.', { game: gameName }));
    const { copied: planned, duplicates } = await copyToProfile(imports, destinationProfile.id);
    setProfileSaves(await readProfileSaves(profiles));
    await api.sendNotification({
      id: `${gameId}-profile-save-imported`,
      type: planned > 0 ? 'success' : 'info',
      message: t('Imported {{count}} save files into profile “{{profile}}”. {{duplicates}} duplicates were skipped. {{provider}} saves were not changed.', { count: planned, profile: destinationProfile.name, duplicates, provider: config.liveSourceName }),
    });
  };

  const importSaves = async () => {
    const selected = await api.selectFile({
      title: t('Choose a {{game}} save or save archive', { game: gameName }),
      filters: [{ name: t('{{game}} saves', { game: gameName }), extensions: config.importExtensions }],
    });
    if (selected === undefined) return;
    await runBusy(async () => {
      let temporaryPath;
      try {
        let imports;
        if (path.extname(selected).toLowerCase() === saveExtension.toLowerCase()) {
          const folder = path.dirname(selected);
          const saves = await adapter.listSaves(folder);
          const matchingSave = saves.find(save => path.relative(selected, save.path || path.join(folder, save.name)) === '');
          imports = [matchingSave || { path: selected, name: path.basename(selected) }];
        } else {
          temporaryPath = path.join(userDataPath, config.importTempFolder || `${gameId}-save-import`, `${Date.now()}-${Math.random().toString(16).slice(2)}`);
          await fs.promises.mkdir(temporaryPath, { recursive: true });
          await new util.SevenZip().extractFull(selected, temporaryPath);
          imports = await adapter.collectSaveFiles(temporaryPath);
        }
        if (imports.length === 0) throw new Error(t('No {{extension}} save files were found.', { extension: saveExtension }));
        if (imports.some(item => !versionIds.includes(item.versionId ?? item.gameId))) {
          const selectedVersion = await api.showDialog('question', t('Choose the game version for saves without a folder name'), {
          text: t('The files do not identify their save variant.'),
        }, [{ label: t('Cancel') }, ...versions.map(version => ({ label: t(version.label) }))]);
          if (selectedVersion.action === t('Cancel')) return;
          const versionId = versions.find(version => t(version.label) === selectedVersion.action)?.id || defaultVersionId;
          imports = imports.map(item => ({
            ...item,
            versionId: versionIds.includes(item.versionId ?? item.gameId) ? (item.versionId ?? item.gameId) : versionId,
          }));
        }
        await importFilesToProfile(imports);
        await refresh();
      } finally {
        if (temporaryPath !== undefined) await fs.promises.rm(temporaryPath, { recursive: true, force: true }).catch(() => undefined);
      }
    });
  };

  const selectAccountFolder = async () => {
    const selected = await api.selectDir({
      title: t(config.addLocationTitle),
      defaultPath: adapter.getSaveRoot(),
    });
    if (selected === undefined) return;
    await runBusy(async () => {
      await adapter.addManagedAccount(userDataPath, adapter.getSaveRoot(), selected);
      await refresh();
    });
  };

  const forgetSelectedAccount = async rows => {
    const uniquePaths = [...new Set(rows.map(row => row.accountPath))];
    if (uniquePaths.length !== 1 || rows.some(row => row.kind !== 'live')) {
      throw new Error(t('Select saves from one save location to remove that folder.'));
    }
    const account = accounts.find(item => item.path === uniquePaths[0]);
    if (account === undefined) return;
    const removeLabel = t('Remove');
    const confirmed = await api.showDialog('question', t('Remove save location from the list?'), {
      text: t('Remove “{{account}}” from the {{game}} save locations?', { account: account.label, game: gameName }),
      message: t('This only removes the location from Vortex. Save files on disk will not be deleted.'),
    }, [{ label: t('Cancel') }, { label: removeLabel }]);
    if (confirmed.action !== removeLabel) return;
    await adapter.forgetManagedAccount(userDataPath, adapter.getSaveRoot(), account.path);
    await refresh();
  };

  const copyLiveToProfile = async rows => runBusy(async () => {
    if (destinationProfile === undefined) throw new Error(t('Create a {{game}} Vortex profile first.', { game: gameName }));
    const { copied: backedUp, duplicates } = await copyToProfile(rows, destinationProfile.id);
    setProfileSaves(await readProfileSaves(profiles));
    setTableSelection([]);
    await api.sendNotification({
      id: `${gameId}-saves-copied-to-profile`,
      type: backedUp > 0 ? 'success' : 'info',
      message: t('Backed up {{count}} save files to “{{profile}}”. {{duplicates}} duplicates were skipped.', { count: backedUp, profile: destinationProfile.name, duplicates }),
    });
  });

  const applyProfileSaves = async rows => runBusy(async () => {
    if (accounts.length === 0) throw new Error(t('Add or locate a {{source}} save location first.', { source: config.liveSourceName }));
    let account;
    if (accounts.length === 1) account = accounts[0];
    else {
      const accountChoices = new Map(accounts.map((item, index) => [`${index + 1}. ${item.label} · ${item.path}`, item]));
      const choice = await api.showDialog('question', t('Choose save location'), {
        text: t('Choose the save location where the selected files should be copied.'),
      }, [{ label: t('Cancel') }, ...Array.from(accountChoices.keys(), label => ({ label }))]);
      account = accountChoices.get(choice.action);
      if (account === undefined) return;
    }
    const groups = groupSaveUnits(rows, versionIds, defaultVersionId);
    const planRestore = typeof adapter.planLiveRestore === 'function' && typeof adapter.restoreLiveSaves === 'function';
    const destinations = [];
    const directoryKeys = new Set();
    if (planRestore && destinationProfile === undefined) {
      throw new Error(t('Create a {{game}} Vortex profile to keep copies of replaced saves.', { game: gameName }));
    }
    if (account.direct) {
      const directVersion = path.resolve(account.path).split(/[\\/]/).find(id => versionIds.includes(id));
      if (groups.size !== 1 || (directVersion !== undefined && !groups.has(directVersion))) {
        throw new Error(t('Choose a save location for the selected save version.'));
      }
    }
    for (const [version, imports] of groups) {
      const directory = resolveLiveSaveFolder(account, versionsById.get(version));
      const directoryKey = process.platform === 'win32' ? path.resolve(directory).toLowerCase() : path.resolve(directory);
      if (directoryKeys.has(directoryKey)) {
        throw new Error(t('Choose saves from one version when the versions use the same folder.'));
      }
      directoryKeys.add(directoryKey);
      const chosenSaves = [];
      for (const save of imports) {
        const choices = planRestore ? adapter.getLegacyRestoreTargets?.(save) ?? [] : [];
        if (choices.length === 0) {
          chosenSaves.push(save);
          continue;
        }
        const selection = await api.showDialog('question', t('Choose a destination slot'), {
          text: t('Choose the original slot for the older backup “{{save}}”.', { save: save.name }),
          message: adapter.legacyRestoreHelp === undefined ? undefined : t(adapter.legacyRestoreHelp),
        }, [{ label: t('Cancel') }, ...choices.map(label => ({ label }))]);
        if (!choices.includes(selection.action)) return;
        chosenSaves.push({ ...save, restoreTargetName: selection.action });
      }
      const plan = planRestore ? await adapter.planLiveRestore(chosenSaves, directory) : undefined;
      destinations.push({ version, imports, directory, plan });
    }

    const importLabel = t('Import');
    const confirmed = await api.showDialog('question', t('Import saves into {{game}}?', { game: gameName }), {
      text: t('Copy {{count}} selected save files into “{{location}}”?', { count: rows.length, location: `${account.label} · ${account.path}` }),
      message: planRestore
        ? [
          t('Close the game before restoring. Existing files in the destination slots will be backed up to “{{profile}}”.', { profile: destinationProfile.name }),
          ...destinations.flatMap(({ version, plan }) => plan.map(({ save, targetName }) =>
            `${versionNames[version] || version}: ${save.name} → ${targetName}`)),
        ].join('\n')
        : t('Existing save files will be kept.'),
    }, [{ label: t('Cancel') }, { label: importLabel }]);
    if (confirmed.action !== importLabel) return;

    let imported = 0;
    let duplicates = 0;
    try {
      if (planRestore && typeof adapter.restoreLiveSaveBatch === 'function') {
        const result = await adapter.restoreLiveSaveBatch(destinations.map(({ version, directory, plan }) => ({
          plans: plan,
          destination: directory,
          backupDirectory: profilePathFor(destinationProfile.id, version),
        })));
        imported = result.planned.length;
        duplicates = result.duplicates;
      } else {
        for (const { version, imports, directory, plan } of destinations) {
          const result = planRestore
            ? await adapter.restoreLiveSaves(plan, directory, profilePathFor(destinationProfile.id, version))
            : await copyToDirectory(imports, directory);
          imported += result.planned.length;
          duplicates += result.duplicates;
        }
      }
    } finally {
      setLiveSaves(await readLiveSaves(accounts));
      if (planRestore) setProfileSaves(await readProfileSaves(profiles));
    }
    setTableSelection([]);
    await api.sendNotification({
      id: `${gameId}-saves-applied`,
      type: imported > 0 ? 'success' : 'info',
      message: t('Imported {{count}} save files into {{games}}. {{duplicates}} duplicates were skipped.', { count: imported, games: [...groups.keys()].map(id => versionNames[id] || id).join(', '), duplicates }),
    });
  });

  const importModSaves = rows => runBusy(() => importFilesToProfile(rows));

  const deleteSelectedSaves = async rows => runBusy(async () => {
    if (rows.length === 0 || rows.some(row => row.kind === 'mod')) return;
    const deleteLabel = t('Delete');
    const confirmed = await api.showDialog('question', t('Delete selected saves?'), {
      text: t('Delete {{count}} selected save files from their current folders?', { count: rows.length }),
      message: t('This permanently removes only the selected files. Backups and other copies remain.'),
    }, [{ label: t('Cancel') }, { label: deleteLabel }]);
    if (confirmed.action !== deleteLabel) return;
    for (const row of rows) await adapter.removeSaveUnit(row);
    setLiveSaves(await readLiveSaves(accounts));
    setProfileSaves(await readProfileSaves(profiles));
    setTableSelection([]);
  });

  const moveProfileSaves = async (rows, move) => runBusy(async () => {
    const selectedProfileIds = new Set(rows.map(row => row.profileId));
    const destinations = profiles.filter(profile => !selectedProfileIds.has(profile.id));
    if (destinations.length === 0) return;
    const choice = await api.showDialog('question', t('Choose destination profile'), {
      text: t('{{action}} {{count}} save files to another profile?', { action: move ? t('Move') : t('Copy'), count: rows.length }),
    }, [{ label: t('Cancel') }, ...destinations.map(profile => ({ label: `${profile.name} · ${profile.id}` }))]);
    const destination = destinations.find(profile => choice.action === `${profile.name} · ${profile.id}`);
    if (destination === undefined) return;
    await copyToProfile(rows, destination.id);
    if (move) for (const row of rows) await adapter.removeSaveUnit(row);
    setProfileSaves(await readProfileSaves(profiles));
    setTableSelection([]);
  });

  const exportSelectedSaves = async rows => runBusy(async () => {
    const destinationRoot = await api.selectDir({ title: t('Choose where to export selected saves') });
    if (destinationRoot === undefined) return;
    const exportRoot = path.join(destinationRoot, gameName);
    await fs.promises.mkdir(exportRoot, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const destination = await fs.promises.mkdtemp(path.join(exportRoot, `${timestamp}-`));
    await exportSaveUnits(adapter, rows, destination);
    await api.sendNotification({ id: `${gameId}-selected-saves-exported`, type: 'success', message: t('Exported {{count}} saves.', { count: rows.length }) });
  });

  const openSaveFolder = () => util.opn(adapter.getSaveRoot());
  const addAccountFolder = () => selectAccountFolder();
  const toolbarActions = [
    {
      icon: 'import',
      title: 'Import saves',
      action: importSaves,
      condition: () => busy ? t('Wait for the current save operation to finish')
        : destinationProfile === undefined ? t('Create a {{game}} Vortex profile first.', { game: gameName }) : true,
      position: 10,
      options: { namespace: api.NAMESPACE },
    },
    {
      icon: 'refresh',
      title: 'Refresh saves',
      action: () => {
        scanCache.clear();
        return refresh();
      },
      condition: () => busy ? t('Wait for the current save operation to finish') : true,
      position: 20,
      options: { namespace: api.NAMESPACE },
    },
    {
      icon: 'open-ext',
      title: 'Open save folder',
      action: openSaveFolder,
      position: 30,
      options: { namespace: api.NAMESPACE },
    },
    {
      icon: 'add',
      title: 'Add save location',
      action: addAccountFolder,
      condition: () => busy ? t('Wait for the current save operation to finish') : true,
      position: 40,
      options: { namespace: api.NAMESPACE },
    },
  ];

  const tableData = [
    ...liveSaves.map(save => ({
      ...save,
      id: `live:${encodeURIComponent(save.path)}`,
      kind: 'live',
      source: `${versionNameForSave(save)}: ${save.accountLabel}`,
      actionLabel: t('Backup'),
      actionTitle: t('Back up to profile “{{profile}}”', { profile: destinationProfile?.name || t('none') }),
      actionDisabled: busy || destinationProfile === undefined,
      progressLabel: formatProgressLabel(save.progress, t),
    })),
    ...profileSaves.map(save => ({
      ...save,
      id: `profile:${encodeURIComponent(save.path)}`,
      kind: 'profile',
      source: `${t('Backup')}: ${t('Profile')} ${save.profileName} · ${versionNameForSave(save)}`,
      actionLabel: t('To game'),
      actionTitle: t('Copy this profile backup into a save location'),
      actionDisabled: busy || noAccounts,
      progressLabel: formatProgressLabel(save.progress, t),
    })),
    ...saveMods.flatMap(mod => mod.files.map(save => ({
      ...save,
      id: `mod:${mod.id}:${save.versionId}:${encodeURIComponent(save.path)}`,
      kind: 'mod',
      source: `${t('Mod')}: ${mod.name}`,
      actionLabel: t('Import'),
      actionTitle: t('Import into profile “{{profile}}”', { profile: destinationProfile?.name || t('none') }),
      actionDisabled: busy || destinationProfile === undefined,
      progressLabel: formatProgressLabel(save.progress, t),
    }))),
  ];
  const rowsById = makeSaveRows(groupedBySource
    ? tableData.map(save => ({ ...save, sourceDisplay: '' }))
    : tableData);
  const selectedRows = tableSelection.map(id => rowsById[id]).filter(Boolean);
  const selectedKind = selectedRows.length > 0 && selectedRows.every(row => row.kind === selectedRows[0].kind)
    ? selectedRows[0].kind
    : undefined;
  const canForgetSelectedAccount = selectedKind === 'live'
    && new Set(selectedRows.map(row => row.accountPath)).size === 1;
  const bulkAction = selectedKind === 'live' ? t('Backup')
    : selectedKind === 'profile' ? t('To game')
      : selectedKind === 'mod' ? t('Import') : undefined;
  const runSelectedAction = () => {
    if (selectedKind === 'live') return copyLiveToProfile(selectedRows);
    if (selectedKind === 'profile') return applyProfileSaves(selectedRows);
    if (selectedKind === 'mod') return importModSaves(selectedRows);
    return undefined;
  };
  const runRowAction = row => {
    if (row.kind === 'live') return copyLiveToProfile([row]);
    if (row.kind === 'profile') return applyProfileSaves([row]);
    return importModSaves([row]);
  };

  const tableElement = e(Table, {
    tableId,
    data: rowsById,
    staticElements: saveAttributes(runRowAction, t),
    actions: [],
    hasActions: false,
    multiSelect: true,
    showDetails: false,
    edgeToEdge: useModernLayout,
    stickyHeader: useModernLayout,
    onChangeSelection: setTableSelection,
  });
  const selectedActions = selectedRows.length > 0 ? e('div', { className: 'btn-toolbar', style: { marginBottom: 8 } },
    e(Button, { disabled: busy || bulkAction === undefined, title: bulkAction === undefined ? t('Select saves from one source to run a group action') : undefined, onClick: runSelectedAction },
      bulkAction === undefined ? t('Select one source') : `${bulkAction} (${selectedRows.length})`),
    selectedKind !== 'mod' ? e(Button, { disabled: busy, onClick: () => deleteSelectedSaves(selectedRows) }, t('Delete')) : null,
    e(Button, { disabled: busy, onClick: () => exportSelectedSaves(selectedRows) }, t('Export')),
    canForgetSelectedAccount ? e(Button, { disabled: busy, onClick: () => runBusy(() => forgetSelectedAccount(selectedRows)) }, t('Forget account')) : null,
    selectedKind === 'profile' && profiles.length > 1 ? e(Button, { disabled: busy, onClick: () => moveProfileSaves(selectedRows, false) }, t('Copy profile')) : null,
    selectedKind === 'profile' && profiles.length > 1 ? e(Button, { disabled: busy, onClick: () => moveProfileSaves(selectedRows, true) }, t('Move profile')) : null,
  ) : null;
  const warnings = [
    error ? e(Alert, { bsStyle: 'danger', key: 'error' }, error) : null,
    profiles.length === 0 ? e(Alert, { bsStyle: 'warning', key: 'profile' }, t('Create a {{game}} profile in Vortex to back up or import saves.', { game: gameName })) : null,
    noAccounts ? e(Alert, { bsStyle: 'warning', key: 'account' }, config.noLocationsMessage) : null,
  ].filter(Boolean);
  const tableStyle = e('style', null, `.header-action[class*="table-${gameId}-saves-"], .cell-actions[class*="table-${gameId}-saves-"] { display: none !important; } .cell-action[class*="table-${gameId}-saves-"] { width: 120px; min-width: 120px; text-align: left !important; } .cell-progress[class*="table-${gameId}-saves-"] { text-align: left !important; }`);

  if (useModernLayout) {
    const active = props.active !== false;
    const pageClass = active
      ? 'relative z-1000 opacity-100 delay-0'
      : 'pointer-events-none invisible absolute inset-0 z-0 opacity-0';
    return e('div', {
      id: props.pageId === undefined ? undefined : `page-${props.pageId}`,
      className: `my-0.5 mr-0.5 flex flex-1 flex-col transition-opacity overflow-hidden ${pageClass}`,
    },
      e('div', { className: 'w-full flex min-h-0 flex-1 flex-col' },
        e('div', { className: 'relative z-10 w-full py-3 pb-3 border-b border-stroke-weak' },
          e('div', { className: 'w-full flex items-start gap-x-2 px-6' },
            e('svg', {
              className: 'shrink-0 size-14 text-primary-moderate transition-[width,height]',
              viewBox: '0 0 200 200',
              xmlns: 'http://www.w3.org/2000/svg',
            }, e('use', { href: 'assets/pictograms/game.svg' })),
            e('div', { className: 'min-w-0 grow flex items-start justify-between gap-x-6' },
              e('div', { className: 'min-w-0 flex-1' },
                e('h2', { className: 'text-neutral-moderate text-heading-xs transition-colors' }, t(config.pageTitle)),
                config.description ? e('p', { className: 'text-neutral-subdued whitespace-normal break-words' }, t(config.description)) : null,
              ),
              e('div', { className: 'flex shrink-0 items-center gap-x-1' },
                ...toolbarActions.map(action => {
                  const availability = action.condition?.();
                  const disabled = availability !== undefined && availability !== true;
                  const label = api.translate(action.title, { ns: action.options?.namespace });
                  return e('button', {
                    key: action.title,
                    type: 'button',
                    className: 'inline-flex size-8 items-center justify-center rounded-sm text-neutral-subdued transition-colors hover:bg-neutral-subtle hover:text-neutral-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-moderate disabled:cursor-not-allowed disabled:opacity-40',
                    title: typeof availability === 'string' ? availability : label,
                    'aria-label': label,
                    disabled,
                    onClick: () => action.action(),
                  }, e(Icon, { name: action.icon, className: 'size-4' }));
                }),
              ),
            ),
          ),
        ),
        e('div', { className: '@container-[size] min-h-0 flex-1 overflow-auto outline-none', tabIndex: 0 },
          e('div', { className: 'w-full flex min-h-full flex-col gap-y-4' },
            warnings.length > 0 || selectedActions !== null
              ? e('div', { className: 'flex flex-col gap-y-4 px-6 pt-4' }, ...warnings, selectedActions)
              : null,
            e('div', { className: 'mod-list-container flex flex-1 flex-col' }, tableStyle, tableElement),
          ),
        ),
      ),
    );
  }

  return e(MainPage, null,
    e(MainPage.Header, null,
      e(IconBar, {
        className: 'menubar',
        group: `${gameId}-savegame-toolbar`,
        staticElements: toolbarActions,
        t: api.translate,
      }),
    ),
    e(MainPage.Body, null,
      e('div', { style: { paddingLeft: 16, paddingRight: 16 } },
        ...warnings,
        e('h3', null, t(config.pageTitle)),
        config.description ? e('p', null, t(config.description)) : null,
        selectedActions,
        tableStyle,
        tableElement,
      ),
    ),
  );
}

/**
 * @typedef {object} SavePageConfig
 * @property {string} gameId Vortex game identifier.
 * @property {string} gameName
 * @property {Array<{id: string, label: string, folder?: string}>} versions Save variants and live subfolders.
 * @property {string} [defaultVersionId]
 * @property {string} [saveExtension]
 * @property {string[]} importExtensions
 * @property {string} liveSourceName
 * @property {string} addLocationTitle
 * @property {string} noLocationsMessage
 * @property {import('./save-game-adapter.js').SaveGameAdapter} adapter
 */

/** @param {SavePageConfig} config */
function registerSaveGamePage(context, config) {
  const adapterMethods = [
    'getSaveRoot', 'listManagedAccounts', 'getProfileSavePath', 'listSaves',
    'collectSaveFiles', 'listProfileSaves', 'copyUniqueSaves', 'removeSaveUnit', 'addManagedAccount', 'forgetManagedAccount',
  ];
  if (typeof config?.gameId !== 'string' || typeof config?.gameName !== 'string'
      || typeof config.liveSourceName !== 'string' || typeof config.addLocationTitle !== 'string'
      || typeof config.noLocationsMessage !== 'string'
      || !Array.isArray(config.versions) || config.versions.length === 0
      || config.versions.some(version => typeof version.id !== 'string' || typeof version.label !== 'string')
      || (config.defaultVersionId !== undefined && !config.versions.some(version => version.id === config.defaultVersionId))
      || !Array.isArray(config.importExtensions) || config.adapter === null || typeof config.adapter !== 'object'
      || adapterMethods.some(method => typeof config.adapter[method] !== 'function')) {
    throw new Error('Save games page requires game metadata, import extensions, save versions, and a complete adapter.');
  }
  const pageConfig = {
    ...config,
    pageId: config.pageId || `${config.gameId}-savegames`,
    menuTitle: config.menuTitle || 'Save games',
    pageTitle: config.pageTitle || 'Saves',
    defaultVersionId: config.defaultVersionId || config.versions[0].id,
  };
  context.registerMainPage(config.icon || 'savegame', pageConfig.menuTitle, SaveGamesPage, {
    priority: pageConfig.priority ?? 50,
    id: pageConfig.pageId,
    group: pageConfig.group || 'per-game',
    newLayout: () => context.api.getState().settings.window.useModernLayout ?? true,
    visible: () => selectors.activeGameId(context.api.store.getState()) === pageConfig.gameId,
    props: () => ({ context, config: pageConfig }),
  });
}

module.exports = { registerSaveGamePage, makeSaveRows, saveAttributes };
