'use strict';

const { createSaveGameOperations } = require('./save-game-operations.js');
const { isSaveGameAdapter } = require('./save-game-adapter.js');
const path = require('node:path');
const React = require('react');
const { MainPage, Table, IconBar, selectors, util } = require('vortex-api');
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
      customRenderer: save => e('span', { title: save.path }, save.name,
        save.snapshotLabel ? e('small', { className: 'text-muted' }, ' · ' + save.snapshotLabel) : null),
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

function listGameProfiles(profileState, gameId) {
  return Object.entries(profileState || {})
    .filter(([, profile]) => profile.gameId === gameId)
    .map(([id, profile]) => ({ id: profile.id || id, name: profile.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function isModernSaveLayout(state) {
  return state.settings?.window?.useModernLayout ?? true;
}

function sameProfiles(left, right) {
  return left.length === right.length && left.every((profile, index) =>
    profile.id === right[index].id && profile.name === right[index].name);
}

function makeInstalledModsSelector(gameId) {
  let previousMods;
  let previousStaging;
  let result;
  return state => {
    const mods = state.persistent?.mods?.[gameId];
    const staging = selectors.installPathForGame(state, gameId);
    if (result === undefined || mods !== previousMods || staging !== previousStaging) {
      previousMods = mods;
      previousStaging = staging;
      result = Object.fromEntries(Object.entries(mods || {}).map(([id, mod]) => [
        id, { mod, installPath: selectors.getModInstallPath(state, gameId, id) },
      ]));
    }
    return result;
  };
}

function useSaveSource(active, read, apply, reportError) {
  const current = React.useRef(undefined);
  const refresh = React.useCallback(async () => {
    const subscription = current.current;
    if (subscription?.read !== read) return;
    const generation = ++subscription.generation;
    const isCurrent = () => current.current === subscription && subscription.generation === generation;
    try {
      const result = await read();
      if (isCurrent()) apply(result);
    } catch (error) {
      if (isCurrent()) throw error;
    }
  }, [read, apply]);

  React.useEffect(() => {
    if (!active) return undefined;
    current.current = { read, generation: 0 };
    refresh().catch(reportError);
    return () => { current.current = undefined; };
  }, [active, read, refresh, reportError]);

  return refresh;
}

function SaveGamesPage(props) {
  const api = props.context.api;
  const config = props.config;
  const adapter = config.adapter;
  const gameId = config.gameId;
  const gameName = config.gameName;
  const versions = config.versions;
  const versionNames = Object.fromEntries(versions.map(version => [version.id, version.label]));
  const formatProgressLabel = config.formatProgress || formatProgress;
  const saveExtension = config.saveExtension || '.save';
  const versionNameForSave = save => versionNames[save.versionId] || save.versionId || t('Unknown save version');
  const t = (key, replace) => api.translate(key, { ns: api.NAMESPACE, replace });
  const userDataPath = util.getVortexPath('userData');
  const tableId = `${gameId}-saves-all`;
  const { useSelector } = require('react-redux');
  const groupedBySource = useSelector(state => state.settings?.tables?.[tableId]?.groupBy === 'source');
  const [accounts, setAccounts] = React.useState([]);
  const [liveSaves, setLiveSaves] = React.useState([]);
  const [profileSaves, setProfileSaves] = React.useState([]);
  const [saveMods, setSaveMods] = React.useState([]);

  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(undefined);

  const active = props.active !== false;
  const profiles = useSelector(state => listGameProfiles(state.persistent?.profiles, gameId), sameProfiles);
  const activeProfileId = useSelector(state => selectors.activeProfile(state)?.id);
  const selectInstalledMods = React.useMemo(() => makeInstalledModsSelector(gameId), [gameId]);
  const installedMods = useSelector(selectInstalledMods);
  const useModernLayout = useSelector(isModernSaveLayout);
  const operations = React.useMemo(() => createSaveGameOperations(config, userDataPath), [config, userDataPath]);
  const destinationProfile = profiles.find(profile => profile.id === activeProfileId) || profiles[0];
  const noAccounts = accounts.length === 0;
  const profileQuery = React.useMemo(() => ({ profiles, activeProfileId }), [profiles, activeProfileId]);
  const readBackups = React.useCallback(() => operations.readProfileSaves(profileQuery.profiles), [operations, profileQuery]);
  const readMods = React.useCallback(() => operations.scanInstalledSaveMods(installedMods), [operations, installedMods]);
  const applyLive = React.useCallback(({ accounts, liveSaves }) => {
    setAccounts(accounts);
    setLiveSaves(liveSaves);
  }, []);
  const reportError = React.useCallback(error => {
    setError(api.translate(error.message || String(error), { ns: api.NAMESPACE }));
  }, [api]);

  React.useEffect(() => {
    if (active) {
      setError(undefined);

    }
  }, [active, profileQuery, installedMods, operations]);

  const refreshLive = useSaveSource(active, operations.scanLive, applyLive, reportError);
  const refreshBackups = useSaveSource(active, readBackups, setProfileSaves, reportError);
  const refreshMods = useSaveSource(active, readMods, setSaveMods, reportError);

  const refresh = async () => {
    setError(undefined);
    try {
      await Promise.all([refreshLive(), refreshBackups(), refreshMods()]);

    } catch (error) {
      reportError(error);
    }
  };

  const runBusy = async action => {
    setBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (error) {
      reportError(error);
    } finally {
      setBusy(false);
    }
  };

  const chooseAction = async (title, content, labels) => {
    const { action } = await api.showDialog('question', title, content, [t('Cancel'), ...labels].map(label => ({ label })));
    return labels.includes(action) ? action : undefined;
  };

  const chooseLocationVersion = async (location, versions) => {
    const choices = new Map(versions.map(version => [t(version.label), version.id]));
    const action = await chooseAction(t('Choose a game version for this save location'), {
      text: t('Which version saves to “{{location}}”?', { location: location.path }),
    }, [...choices.keys()]);
    return choices.get(action);
  };

  const reportSaveWarning = async (message, details) => {
    if (!details?.length) return;
    try {
      await api.sendNotification({ type: 'warning', message: [message, ...details].join('\n') });
    } catch (error) {
      // Reporting a warning must not replace the operation's result.
      console.warn(message, details, error);
    }
  };

  const requireDestinationProfile = () => {
    if (destinationProfile === undefined) throw new Error(t('Create a {{game}} Vortex profile first.', { game: gameName }));
    return destinationProfile;
  };

  const reloadSaveLists = async ({ live = false, backups = false }) => {
    await Promise.all([
      live ? refreshLive() : undefined,
      backups ? refreshBackups() : undefined,
    ]);
  };

  const importSaves = rows => runBusy(async () => {
    const profile = requireDestinationProfile();
    const selected = rows ? undefined : await api.selectFile({
      title: t('Choose a {{game}} save or save archive', { game: gameName }),
      filters: [{ name: t('{{game}} saves', { game: gameName }), extensions: config.importExtensions }],
    });
    if (!rows && selected === undefined) return;

    const toGame = t('To game');
    const profileOnly = t('Profile only');
    const destination = await chooseAction(t('Where should these saves go?'), {
      text: rows ? rows.map(row => row.name).join(', ') : selected,
      message: noAccounts
        ? t('Use Add save location to find your game saves. Profile only stores a backup in “{{profile}}”.', { profile: profile.name })
        : t('To game lets you review the destination slots. Profile only stores a backup in “{{profile}}” without changing the game.', { profile: profile.name }),
    }, noAccounts ? [profileOnly] : [toGame, profileOnly]);
    if (destination === undefined) return;

    const options = {
      toGame: destination === toGame ? restoreSaves : undefined,
      extractArchive: (source, target) => new util.SevenZip().extractFull(source, target),
      chooseVersion: async variants => {
        const choices = new Map(variants.map(version => [t(version.label), version.id]));
        const action = await chooseAction(t('Choose the game version'), {
          text: t('The files do not identify their save variant.'),
        }, [...choices.keys()]);
        return choices.get(action);
      },
    };
    const result = rows
      ? await operations.importSaves(rows, profile.id, options)
      : await operations.importFromPath(selected, profile.id, options);
    if (result === undefined) return;
    if (result.empty) throw new Error(t('No {{extension}} save files were found.', { extension: saveExtension }));
    await reloadSaveLists({ backups: true });
    await api.sendNotification({
      id: `${gameId}-profile-save-imported`,
      type: result.copied > 0 ? 'success' : 'info',
      message: result.copied > 0
        ? t('Added {{count}} to Backup for “{{profile}}”. Skipped {{duplicates}} duplicates. Use To game to play.', { count: result.copied, duplicates: result.duplicates, profile: profile.name })
        : t('Already in Backup for “{{profile}}”. Game slots are unchanged. Use To game to play.', { profile: profile.name }),
    });
  });

  const addAccountFolder = () => runBusy(async () => {
    const selected = await api.selectDir({
      title: t(config.addLocationTitle),
      defaultPath: adapter.getSaveRoot(),
    });
    if (selected === undefined) return;
    await operations.addAccount(selected, chooseLocationVersion);
    await refreshLive();

  });

  const forgetSelectedAccount = rows => runBusy(async () => {
    const uniquePaths = [...new Set(rows.map(row => row.accountPath))];
    if (uniquePaths.length !== 1 || rows.some(row => row.kind !== 'live')) {
      throw new Error(t('Select saves from one save location to remove that folder.'));
    }
    const account = accounts.find(item => item.path === uniquePaths[0]);
    if (account === undefined) return;
    const confirmed = await chooseAction(t('Remove save location from the list?'), {
      text: t('Remove “{{account}}” from the {{game}} save locations?', { account: account.label, game: gameName }),
      message: t('This only removes the location from Vortex. Save files on disk will not be deleted.'),
    }, [t('Remove')]);
    if (confirmed === undefined) return;
    await operations.forgetAccount(account.path);
    await refreshLive();

  });

  const copySelectedToProfile = rows => runBusy(async () => {
    const profile = requireDestinationProfile();
    const result = await operations.copyToProfile(rows, profile.id, chooseLocationVersion);
    if (result === undefined) return;
    await reloadSaveLists({ backups: true });
    const { copied: backedUp, duplicates } = result;

    await api.sendNotification({
      id: `${gameId}-saves-copied-to-profile`,
      type: backedUp > 0 ? 'success' : 'info',
      message: t('Backed up {{count}} save files to “{{profile}}”. {{duplicates}} duplicates were skipped.', { count: backedUp, profile: profile.name, duplicates }),
    });
  });

  const restoreSaves = async rows => {
    if (accounts.length === 0) throw new Error(t('Add or locate a {{source}} save location first.', { source: config.liveSourceName }));
    let account;
    if (accounts.length === 1) account = accounts[0];
    else {
      const accountChoices = new Map(accounts.map((item, index) => [`${index + 1}. ${item.label} · ${item.path}`, item]));
      const action = await chooseAction(t('Choose save location'), {
        text: t('Choose the save location where the selected files should be copied.'),
      }, [...accountChoices.keys()]);
      account = accountChoices.get(action);
      if (account === undefined) return;
    }
    const planRestore = operations.requiresRestoreBackup;
    if (planRestore && destinationProfile === undefined) {
      throw new Error(t('Create a {{game}} Vortex profile to keep copies of replaced saves.', { game: gameName }));
    }
    const restorePlan = await operations.prepareRestore(rows, account, destinationProfile?.id, (save, prompt) =>
      chooseAction(t('Choose a destination slot'), {
        text: t('Choose the original slot for the older backup “{{save}}”.', { save: save.name }),
        message: prompt.message === undefined ? undefined : t(prompt.message),
      }, prompt.choices), chooseLocationVersion);
    if (restorePlan === undefined) return;

    const confirmed = await chooseAction(t('Import saves into {{game}}?', { game: gameName }), {
      text: t('Copy {{count}} selected save files into “{{location}}”?', { count: rows.length, location: `${account.label} · ${account.path}` }),
      message: planRestore
        ? [
          t('Close the game before restoring. Existing files in the destination slots will be backed up to “{{profile}}”.', { profile: destinationProfile.name }),
          ...restorePlan.destinations.flatMap(({ directory, plan }) => plan.map(({ save, targetName }) =>
            `${save.name} → ${path.join(directory, targetName)}`)),
        ].join('\n')
        : t('Existing save files will be kept.'),
    }, [t('Import')]);
    if (confirmed === undefined) return;

    let result;
    try {
      result = await operations.restore(restorePlan);
      await reportSaveWarning(t('Save restore cleanup was incomplete'), result.cleanupWarnings);
    } catch (error) {
      await reportSaveWarning(t('Save restore cleanup was incomplete'), error.cleanupWarnings);
      throw error;
    } finally {
      await reloadSaveLists({ live: true, backups: planRestore });
    }
    const { imported, duplicates } = result;

    await api.sendNotification({
      id: `${gameId}-saves-applied`,
      type: imported > 0 ? 'success' : 'info',
      message: imported > 0
        ? t('Copied {{count}} to {{location}}. Skipped {{duplicates}} identical saves.', { count: imported, location: account.path, duplicates })
        : t('The selected saves are already in {{location}}.', { location: account.path }),
    });
  };

  const deleteSelectedSaves = async rows => runBusy(async () => {
    if (rows.length === 0 || rows.some(row => row.kind === 'mod')) return;
    const confirmed = await chooseAction(t('Delete selected saves?'), {
      text: t('Delete {{count}} selected save files from their current folders?', { count: rows.length }),
      message: t('This permanently removes only the selected files. Backups and other copies remain.'),
    }, [t('Delete')]);
    if (confirmed === undefined) return;
    await operations.removeSaves(rows);
    await reloadSaveLists({ live: true, backups: true });

  });

  const moveProfileSaves = async (rows, move) => runBusy(async () => {
    const selectedProfileIds = new Set(rows.map(row => row.profileId));
    const destinations = profiles.filter(profile => !selectedProfileIds.has(profile.id));
    if (destinations.length === 0) return;
    const choices = new Map(destinations.map(profile => [`${profile.name} · ${profile.id}`, profile]));
    const action = await chooseAction(t('Choose destination profile'), {
      text: t('{{action}} {{count}} save files to another profile?', { action: move ? t('Move') : t('Copy'), count: rows.length }),
    }, [...choices.keys()]);
    const destination = choices.get(action);
    if (destination === undefined) return;
    if (move) {
      const result = await operations.moveProfileSaves(rows, destination.id);
      await reportSaveWarning(t('Some saves changed during the move and were left in the source profile.'), result.kept);
      await reportSaveWarning(t('Save move cleanup was incomplete'), result.cleanupWarnings);
    } else {
      await operations.copyToProfile(rows, destination.id);
    }
    await reloadSaveLists({ backups: true });

  });

  const exportSelectedSaves = async rows => runBusy(async () => {
    const destinationRoot = await api.selectDir({ title: t('Choose where to export selected saves') });
    if (destinationRoot === undefined) return;
    await operations.exportSaves(rows, destinationRoot);
    await api.sendNotification({ id: `${gameId}-selected-saves-exported`, type: 'success', message: t('Exported {{count}} saves.', { count: rows.length }) });
  });

  const openSaveFolder = () => util.opn(adapter.getSaveRoot());
  const readyForSaveOperation = () => busy ? t('Wait for the current save operation to finish') : true;
  const toolbarActions = [
    {
      icon: 'import',
      title: 'Import saves',
      action: () => importSaves(),
      condition: () => busy || destinationProfile !== undefined
        ? readyForSaveOperation() : t('Create a {{game}} Vortex profile first.', { game: gameName }),
      position: 10,
      options: { namespace: api.NAMESPACE },
    },
    {
      icon: 'refresh',
      title: 'Refresh saves',
      action: () => refresh(),
      condition: readyForSaveOperation,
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
      condition: readyForSaveOperation,
      position: 40,
      options: { namespace: api.NAMESPACE },
    },
  ];

  const sourceActions = {
    live: { label: t('Backup'), run: copySelectedToProfile },
    profile: { label: t('To game'), run: rows => runBusy(() => restoreSaves(rows)) },
    mod: { label: t('Import'), run: importSaves },
  };
  const tableData = [
    ...liveSaves.map(save => ({
      ...save,
      id: `live:${encodeURIComponent(save.path)}`,
      kind: 'live',
      source: `${versionNameForSave(save)}: ${save.accountLabel}`,
      actionLabel: sourceActions.live.label,
      actionTitle: t('Back up to profile “{{profile}}”', { profile: destinationProfile?.name || t('none') }),
      actionDisabled: busy || destinationProfile === undefined,
      progressLabel: formatProgressLabel(save.progress, t),
    })),
    ...profileSaves.map(save => ({
      ...save,
      id: `profile:${encodeURIComponent(save.path)}`,
      kind: 'profile',
      snapshotLabel: save.snapshotId?.replace(/^snapshot-/, '').slice(0, 8),
      source: `${t('Backup')}: ${t('Profile')} ${save.profileName} · ${versionNameForSave(save)}`,
      actionLabel: sourceActions.profile.label,
      actionTitle: t('Copy this profile backup into a save location'),
      actionDisabled: busy || noAccounts,
      progressLabel: formatProgressLabel(save.progress, t),
    })),
    ...saveMods.flatMap(mod => mod.files.map(save => ({
      ...save,
      id: `mod:${mod.id}:${save.versionId}:${encodeURIComponent(save.path)}`,
      kind: 'mod',
      source: `${t('Mod')}: ${mod.name}`,
      actionLabel: sourceActions.mod.label,
      actionTitle: t('Choose To game or Profile only'),
      actionDisabled: busy || destinationProfile === undefined,
      progressLabel: formatProgressLabel(save.progress, t),
    }))),
  ];
  const warnings = [
    error ? e(Alert, { bsStyle: 'danger', key: 'error' }, error) : null,
    profiles.length === 0 ? e(Alert, { bsStyle: 'warning', key: 'profile' }, t('Create a {{game}} profile in Vortex to back up or import saves.', { game: gameName })) : null,
    noAccounts ? e(Alert, { bsStyle: 'warning', key: 'account' }, config.noLocationsMessage) : null,
  ].filter(Boolean);


  const toolbar = e(IconBar, {
    className: useModernLayout ? undefined : 'menubar',
    buttonType: useModernLayout ? 'icon' : undefined,
    group: `${gameId}-savegame-toolbar`,
    staticElements: toolbarActions,
    t: api.translate,
  });

  return renderSavePageLayout({
    modern: useModernLayout,
    active,
    pageId: props.pageId,
    title: t(config.pageTitle),
    description: config.description ? t(config.description) : undefined,
    toolbar,
    warnings,
    table: e(SaveTable, {
      gameId, tableId, tableData, sourceActions, groupedBySource, useModernLayout, busy, t,
      profileCount: profiles.length, deleteSelectedSaves, exportSelectedSaves, forgetSelectedAccount, moveProfileSaves,
    }),
  });
}

function SaveTable({
  gameId, tableId, tableData, sourceActions, groupedBySource, useModernLayout, busy, t, profileCount,
  deleteSelectedSaves, exportSelectedSaves, forgetSelectedAccount, moveProfileSaves,
}) {
  const [tableSelection, setTableSelection] = React.useState([]);
  const rowsById = makeSaveRows(groupedBySource
    ? tableData.map(save => ({ ...save, sourceDisplay: '' }))
    : tableData);
  const selectedRows = tableSelection.map(id => rowsById[id]).filter(Boolean);
  const selectedKind = selectedRows.length > 0 && selectedRows.every(row => row.kind === selectedRows[0].kind)
    ? selectedRows[0].kind
    : undefined;
  const canForgetSelectedAccount = selectedKind === 'live'
    && new Set(selectedRows.map(row => row.accountPath)).size === 1;
  const bulkAction = sourceActions[selectedKind];
  const runRowAction = row => sourceActions[row.kind].run([row]);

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
    e(Button, { disabled: busy || bulkAction === undefined, title: bulkAction === undefined ? t('Select saves from one source to run a group action') : undefined, onClick: () => bulkAction?.run(selectedRows) },
      bulkAction === undefined ? t('Select one source') : `${bulkAction.label} (${selectedRows.length})`),
    selectedKind !== 'mod' ? e(Button, { disabled: busy, onClick: () => deleteSelectedSaves(selectedRows) }, t('Delete')) : null,
    e(Button, { disabled: busy, onClick: () => exportSelectedSaves(selectedRows) }, t('Export')),
    canForgetSelectedAccount ? e(Button, { disabled: busy, onClick: () => forgetSelectedAccount(selectedRows) }, t('Forget account')) : null,
    selectedKind === 'profile' && profileCount > 1 ? e(Button, { disabled: busy, onClick: () => moveProfileSaves(selectedRows, false) }, t('Copy profile')) : null,
    selectedKind === 'profile' && profileCount > 1 ? e(Button, { disabled: busy, onClick: () => moveProfileSaves(selectedRows, true) }, t('Move profile')) : null,
  ) : null;
  const tableStyle = e('style', null, `.header-action[class*="table-${gameId}-saves-"], .cell-actions[class*="table-${gameId}-saves-"] { display: none !important; } .cell-action[class*="table-${gameId}-saves-"] { width: 120px; min-width: 120px; text-align: left !important; } .cell-progress[class*="table-${gameId}-saves-"] { text-align: left !important; }`);
  return e(React.Fragment, null,
    useModernLayout && selectedActions !== null
      ? e('div', { className: 'px-6 pt-4' }, selectedActions)
      : selectedActions,
    tableStyle,
    tableElement,
  );
}

function renderSavePageLayout({ modern, active, pageId, title, description, toolbar, warnings, table }) {
  if (modern) {
    const pageClass = active
      ? 'relative z-1000 opacity-100 delay-0'
      : 'pointer-events-none invisible absolute inset-0 z-0 opacity-0';
    return e('div', {
      id: pageId === undefined ? undefined : `page-${pageId}`,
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
                e('h2', { className: 'text-neutral-moderate text-heading-xs transition-colors' }, title),
                description ? e('p', { className: 'text-neutral-subdued whitespace-normal break-words' }, description) : null,
              ),
              e('div', { className: 'shrink-0' }, toolbar),
            ),
          ),
        ),
        e('div', { className: '@container-[size] min-h-0 flex-1 overflow-auto outline-none', tabIndex: 0 },
          e('div', { className: 'w-full flex min-h-full flex-col gap-y-4' },
            warnings.length > 0
              ? e('div', { className: 'flex flex-col gap-y-4 px-6 pt-4' }, ...warnings)
              : null,
            e('div', { className: 'mod-list-container flex flex-1 flex-col' }, table),
          ),
        ),
      ),
    );
  }

  return e(MainPage, null,
    e(MainPage.Header, null, toolbar),
    e(MainPage.Body, null,
      e('div', { style: { paddingLeft: 16, paddingRight: 16 } },
        ...warnings,
        e('h3', null, title),
        description ? e('p', null, description) : null,
        table,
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
 * @property {import('./save-game-adapter.js').SaveAdapter} adapter
 */

/** @param {SavePageConfig} config */
function registerSaveGamePage(context, config) {
  if (typeof config?.gameId !== 'string' || typeof config?.gameName !== 'string'
      || typeof config.liveSourceName !== 'string' || typeof config.addLocationTitle !== 'string'
      || typeof config.noLocationsMessage !== 'string'
      || !Array.isArray(config.versions) || config.versions.length === 0
      || config.versions.some(version => typeof version.id !== 'string' || typeof version.label !== 'string')
      || (config.defaultVersionId !== undefined && !config.versions.some(version => version.id === config.defaultVersionId))
      || !Array.isArray(config.importExtensions) || !isSaveGameAdapter(config.adapter)) {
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
    newLayout: () => isModernSaveLayout(context.api.getState()),
    visible: () => selectors.activeGameId(context.api.store.getState()) === pageConfig.gameId,
    props: () => ({ context, config: pageConfig }),
  });
}

module.exports = { registerSaveGamePage, makeSaveRows, saveAttributes };
