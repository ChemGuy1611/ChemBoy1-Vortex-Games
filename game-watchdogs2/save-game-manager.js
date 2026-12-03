'use strict';

const { createSaveGameOperations } = require('./save-game-operations.js');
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

function listGameProfiles(profileState, gameId) {
  return Object.entries(profileState || {})
    .filter(([, profile]) => profile.gameId === gameId)
    .map(([id, profile]) => ({ ...profile, id: profile.id || id }))
    .sort((a, b) => a.name.localeCompare(b.name));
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
  const operations = React.useMemo(() => createSaveGameOperations(config, userDataPath), [config, userDataPath]);
  const refreshGeneration = React.useRef(0);
  const profiles = listGameProfiles(profileState, gameId);
  const profileIdsAndNames = JSON.stringify(profiles.map(profile => [profile.id, profile.name]));
  const destinationProfile = profiles.find(profile => profile.id === activeProfileId) || profiles[0];
  const noAccounts = accounts.length === 0;

  const refresh = async () => {
    const generation = ++refreshGeneration.current;
    setError(undefined);
    try {
      const state = api.store.getState();
      const profileList = listGameProfiles(state.persistent?.profiles, gameId);
      const mods = Object.fromEntries(Object.entries(state.persistent?.mods?.[gameId] || {}).map(([id, mod]) => [
        id, { mod, installPath: selectors.getModInstallPath(state, gameId, id) },
      ]));
      const { accounts: nextAccounts, liveSaves: nextLiveSaves, profileSaves: nextProfileSaves, saveMods: nextModSaves } =
        await operations.scan(profileList, mods);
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

  const reportProfileImport = async ({ copied: planned, duplicates }) => {
    setProfileSaves(await operations.readProfileSaves(profiles));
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
      if (destinationProfile === undefined) throw new Error(t('Create a {{game}} Vortex profile first.', { game: gameName }));
      const result = await operations.importFromPath(selected, destinationProfile.id, {
        extractArchive: (source, destination) => new util.SevenZip().extractFull(source, destination),
        chooseVersion: async versions => {
          const cancel = t('Cancel');
          const actions = new Map(versions.map(version => [t(version.label), version.id]));
          const selection = await api.showDialog('question', t('Choose the game version for saves without a folder name'), {
            text: t('The files do not identify their save variant.'),
          }, [{ label: cancel }, ...Array.from(actions.keys(), label => ({ label }))]);
          return selection.action === cancel ? undefined : actions.get(selection.action);
        },
      });
      if (result === undefined) return;
      if (result.empty) throw new Error(t('No {{extension}} save files were found.', { extension: saveExtension }));
      await reportProfileImport(result);
      await refresh();
    });
  };

  const selectAccountFolder = async () => {
    const selected = await api.selectDir({
      title: t(config.addLocationTitle),
      defaultPath: adapter.getSaveRoot(),
    });
    if (selected === undefined) return;
    await runBusy(async () => {
      await operations.addAccount(selected);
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
    await operations.forgetAccount(account.path);
    await refresh();
  };

  const copyLiveToProfile = async rows => runBusy(async () => {
    if (destinationProfile === undefined) throw new Error(t('Create a {{game}} Vortex profile first.', { game: gameName }));
    const { copied: backedUp, duplicates } = await operations.copyToProfile(rows, destinationProfile.id);
    setProfileSaves(await operations.readProfileSaves(profiles));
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
    const planRestore = operations.requiresRestoreBackup;
    if (planRestore && destinationProfile === undefined) {
      throw new Error(t('Create a {{game}} Vortex profile to keep copies of replaced saves.', { game: gameName }));
    }
    const restorePlan = await operations.prepareRestore(rows, account, destinationProfile?.id, async (save, prompt) => {
      const selection = await api.showDialog('question', t('Choose a destination slot'), {
        text: t('Choose the original slot for the older backup “{{save}}”.', { save: save.name }),
        message: prompt.message === undefined ? undefined : t(prompt.message),
      }, [{ label: t('Cancel') }, ...prompt.choices.map(label => ({ label }))]);
      return selection.action;
    });
    if (restorePlan === undefined) return;

    const importLabel = t('Import');
    const confirmed = await api.showDialog('question', t('Import saves into {{game}}?', { game: gameName }), {
      text: t('Copy {{count}} selected save files into “{{location}}”?', { count: rows.length, location: `${account.label} · ${account.path}` }),
      message: planRestore
        ? [
          t('Close the game before restoring. Existing files in the destination slots will be backed up to “{{profile}}”.', { profile: destinationProfile.name }),
          ...restorePlan.destinations.flatMap(({ version, plan }) => plan.map(({ save, targetName }) =>
            `${versionNames[version] || version}: ${save.name} → ${targetName}`)),
        ].join('\n')
        : t('Existing save files will be kept.'),
    }, [{ label: t('Cancel') }, { label: importLabel }]);
    if (confirmed.action !== importLabel) return;

    let result;
    try {
      result = await operations.restore(restorePlan);
    } finally {
      setLiveSaves(await operations.readLiveSaves(accounts));
      if (planRestore) setProfileSaves(await operations.readProfileSaves(profiles));
    }
    const { imported, duplicates } = result;
    setTableSelection([]);
    await api.sendNotification({
      id: `${gameId}-saves-applied`,
      type: imported > 0 ? 'success' : 'info',
      message: t('Imported {{count}} save files into {{games}}. {{duplicates}} duplicates were skipped.', { count: imported, games: restorePlan.versionIds.map(id => versionNames[id] || id).join(', '), duplicates }),
    });
  });

  const importModSaves = rows => runBusy(async () => {
    if (destinationProfile === undefined) throw new Error(t('Create a {{game}} Vortex profile first.', { game: gameName }));
    await reportProfileImport(await operations.copyToProfile(rows, destinationProfile.id));
  });

  const deleteSelectedSaves = async rows => runBusy(async () => {
    if (rows.length === 0 || rows.some(row => row.kind === 'mod')) return;
    const deleteLabel = t('Delete');
    const confirmed = await api.showDialog('question', t('Delete selected saves?'), {
      text: t('Delete {{count}} selected save files from their current folders?', { count: rows.length }),
      message: t('This permanently removes only the selected files. Backups and other copies remain.'),
    }, [{ label: t('Cancel') }, { label: deleteLabel }]);
    if (confirmed.action !== deleteLabel) return;
    await operations.removeSaves(rows);
    setLiveSaves(await operations.readLiveSaves(accounts));
    setProfileSaves(await operations.readProfileSaves(profiles));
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
    if (move) await operations.moveProfileSaves(rows, destination.id);
    else await operations.copyToProfile(rows, destination.id);
    setProfileSaves(await operations.readProfileSaves(profiles));
    setTableSelection([]);
  });

  const exportSelectedSaves = async rows => runBusy(async () => {
    const destinationRoot = await api.selectDir({ title: t('Choose where to export selected saves') });
    if (destinationRoot === undefined) return;
    await operations.exportSaves(rows, destinationRoot);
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
        operations.clearScanCache();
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
