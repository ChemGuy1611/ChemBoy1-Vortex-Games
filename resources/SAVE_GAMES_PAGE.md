# Reusable Save Games Pages

This repository's Watch Dogs 2 page is the example for adding a save page to another game extension. The page uses Vortex's `registerMainPage`; it does not depend on a particular engine. Each game supplies its own save-location adapter and progress reader because save paths and file formats belong to the game.

The repository's `template-basic`, Unity, Unreal, Godot, and Snowdrop extensions configure how mods are found and deployed. The save page follows the per-game page registration pattern used by Abiotic Factor's UE4SS and LogicMods pages: a unique page id, `group: 'per-game'`, an active-game visibility predicate, and injected context. Keep that Vortex page wiring separate from each engine's mod-installation setup.

## Files and responsibilities

| File | Responsibility |
| --- | --- |
| `save-game-manager.js` | Shared page registration, table, dialogs, selection, and notifications. |
| `save-game-operations.js` | Shared save discovery, import, backup, restore, move, deletion, and export. Runs with the game adapter and Node without Vortex UI. |
| `save-game-adapter.js` | Base `SaveGameAdapter` class for discovering, hashing and copying logical saves. |
| `save-game-manifest.js` | Shared manifest reader and writer for backup and export metadata. |
| `save-file-transaction.js` | Shared helpers for publishing save files without replacing occupied paths and cleaning up staging. |
| `save-progress-reader.js` | Shared file-content-to-progress pipeline. Accepts a reader and a format-specific extractor. |
| `save-games-core.js` | Watch Dogs 2 adapter: Ubisoft save roots, numbered `.save` slots, profile paths, and the Watch Dogs 2 save parser. |
| `save-game-config.js` | Watch Dogs 2 page title, game id, save variants, labels, file extensions, description, and adapter binding. |

For another game, package the shared page, operations, base adapter, manifest, file transaction and progress-reader modules with the extension. Define a child class of `SaveGameAdapter`, then pass an instance as `config.adapter`. Keep filesystem paths, version folder names, slot collision rules, compression/decryption, and save-format parsing in the adapter. Do not add engine checks to the shared page.

## Add the page to a game extension

1. Add `save-game-manager.js`, `save-game-operations.js`, `save-game-adapter.js`, `save-game-manifest.js`, `save-file-transaction.js`, and `save-progress-reader.js` to the game extension folder.
2. Implement the adapter functions listed below for the game's live save locations and Vortex profile directories.
3. Create a config with the game's id, display name, save variants, and adapter.
4. Register the page from the extension's `main(context)` after the game is registered:

```js
const { registerSaveGamePage } = require('./save-game-manager.js');
const saveGameConfig = require('./save-game-config.js');

function main(context) {
  registerGame(context);
  registerSaveGamePage(context, saveGameConfig);
  return true;
}
```

`gameId` must match the id passed to `context.registerGame`. The page uses it to filter Vortex profiles and mods and to show the page only for that game. `pageId` must be unique within the Vortex installation.

## Page configuration

`save-game-config.js` keeps per-game values out of the shared component:

```js
module.exports = {
  gameId: 'examplegame',
  gameName: 'Example Game',
  pageId: 'examplegame-savegames',
  menuTitle: 'Save games',
  pageTitle: 'Saves',
  description: 'Shows local saves, profile backups, and saves installed by mods.',
  icon: 'savegame',
  priority: 50,
  defaultVersionId: 'standard',
  saveExtension: '.sav',
  importExtensions: ['sav', 'zip'],
  importTempFolder: 'examplegame-save-import',
  liveSourceName: 'Local saves',
  addLocationTitle: 'Add a folder containing Example Game saves',
  noLocationsMessage: 'No save locations were found. Add a folder containing save files.',
  versions: [
    { id: 'standard', folder: '', label: 'Standard edition' },
    { id: 'remaster', folder: 'Remaster', label: 'Remastered edition' },
  ],
  adapter: {
    getSaveRoot,
    listManagedAccounts,
    getProfileSavePath,
    listSaves,
    listProfileSaves,
    collectSaveFiles,
    copyUniqueSaves,
    removeSaveUnit,
    addManagedAccount,
    forgetManagedAccount,
    readProgress,
  },
  formatProgress,
};
```

Each `versions` entry describes one save variant. Its `id` is carried on table rows as `versionId` and passed to `getProfileSavePath`; `folder` is the subfolder inside a multi-version live location. Use `folder: ''` when that version stores saves directly in the location. A single-version game can provide one entry.

## Adapter contract

The shared page and operation module call these functions. Keep them game-specific and return the same small data shapes. The operation module resolves capabilities when it is created and binds the hooks to the adapter instance, so prototype methods can use `this`. The available capabilities cover progress reading, copying a logical save for export, and restricted live restore.

| Function | Contract |
| --- | --- |
| `getSaveRoot()` | Returns the default directory to scan or open. |
| `listManagedAccounts(userDataPath, saveRoot)` | Returns live save locations as `{ path, label, direct, versionId? }`. `direct` means the location itself contains save files; otherwise the page appends each configured version folder. Persist custom/ignored paths under `userDataPath`. |
| `getProfileSavePath(userDataPath, profileId, versionId)` | Returns the destination directory for one Vortex profile and save variant. Validate profile ids before joining paths. |
| `listSaves(folderPath)` | Returns logical saves with `{ name, path, root, members, size, modified }`. `members` contains the real file paths relative to `root`. |
| `collectSaveFiles(rootPath, observe?)` | Recursively finds importable saves and returns complete logical saves. `versionId` identifies the save variant when the adapter can infer it. A custom scanner can call and await `observe(path, stat?)` for directories and files that affect its results to invalidate cached mod scans when they change. |
| `copyUniqueSaves(items, destination)` | Copies selected files into a destination and prevents collisions. Returns `{ planned, duplicates }`. The base class checks duplicates and calls `planSaveCopies` for game-specific backup layout. |
| `inspectSaveLocation(path)` | Optional. Describes a folder before it is added. If a direct folder has no known `versionId` and the game has multiple variants, the page asks the user. |
| `addManagedAccount(userDataPath, saveRoot, path, versionId?)` | Validates and remembers a user-selected live save location and any supplied direct version. |
| `forgetManagedAccount(userDataPath, saveRoot, path)` | Removes a remembered location without deleting save files. |
| `listProfileSaves(folderPath)` | Lists logical saves in profile storage. The base class delegates to `listSaves`. Override for nested backup layouts. |
| `removeSaveUnit(save)` | Removes the members of the logical save. The base class leaves unrelated files and folders in place. |
| `planLiveRestore` and `restoreLiveSaves` | Both enable restricted live restore. An adapter may also provide `restoreLiveSaveBatch` to commit multiple destinations together. Without live restore support, the operation module copies saves through `copyUniqueSaves`. |
| `getLegacyRestorePrompt(save)` | Optional. Returns `{ choices, message }` when the user must choose an original slot, or `undefined` when no choice is needed. The page translates the adapter-provided message and shows the slot names as actions. |
| `readProgress(path, save)` | Optional. Reads and extracts structured progress for the table column. Return `undefined` when the format is unknown or unreadable. |

The base class calls `identifySaves(folder, entries)` on the child class. Return one `{ name, members }` per logical save, with each member path relative to the scanned folder. A save can have one member, several companion files, or members inside a slot folder. Override `getSaveVersion(save, scanRoot)` for archive paths that identify a store or edition, and `planSaveCopies(items, existingNames)` for game-specific backup layout. Override `getDeduplicationIdentity(save)` when the game identifies a slot differently from its logical name. The base adapter deduplicates by that identity, total size, and a content hash that includes paths for saves with multiple members. It reads historical contents only for candidates with the same identity and size.

The operation module passes complete save units to the adapter for backup, restore, export, profile moves, and deletion. A profile move copies verified replicas and removes only sources whose file identities and contents still match. If a source changes, its copy can remain at the destination and the newer source stays in place. Adapters that do not extend the base class must supply `listProfileSaves` and `removeSaveUnit`. Exports use the base member-aware `copySaveUnit` by default. Override it if the game requires custom export behavior.

Export uses `<version>/<source-kind>-<selection-index>/<save name>` inside the export folder. Archive that folder to re-import saves with their companion files intact.

Exports and new Watch Dogs 2 snapshots include a `vortex-save-manifest.json` with `schemaVersion: 1`. Each entry records a path relative to the manifest and a `slotName`, plus `versionId` and `snapshotId` when known. Import uses that metadata only for saves already discovered by the adapter. Archives without a usable manifest still use the game's existing file and folder discovery. Older Watch Dogs 2 backups whose original slot is unknown still prompt for a slot. The adapter still parses progress from the game's binary save files.

A Watch Dogs 2 snapshot is a batch of newly copied save units. Unchanged slots stay in their earlier snapshots. To restore a set, select its companion and playable saves together, even when they are listed under different snapshots.

Watch Dogs 2 plans live restores separately from backup numbering. The playable destinations are `2.save` through `4.save`. The companion file keeps `1.save`. Older backups with ambiguous filenames require a slot choice. The confirmation shows which files will be written, and any displaced file is backed up to the destination profile first. Restore captures the actual file displaced at each occupied slot and compares it with the plan. A concurrent change stops the restore. If another writer has occupied the slot in the meantime, the displaced file is kept at the recovery path reported in the error. A failed restore rolls back its own writes where possible. Cleanup runs for every disposable staging directory and reports failures separately. Existing flat backups are still listed.

The page maps the three source groups to common actions: live saves can be backed up to a profile, profile saves can be copied to a live location, and mod-installed saves can be imported to a profile. If a game has different restore or source semantics, implement those operations in its adapter before reusing the table component.

## Reading progress from save content

The shared reader separates file access from format parsing. `createSaveProgressReader` takes an optional `readContent(path, save)` function and a required `extractProgress(content, path, save)` function:

```js
const { createSaveProgressReader } = require('./save-progress-reader.js');

const readProgress = createSaveProgressReader({
  readContent: filePath => fs.promises.readFile(filePath),
  extractProgress: content => {
    const parsed = JSON.parse(content.toString('utf8'));
    return { chapter: parsed.chapter, playTime: parsed.playTime };
  },
});

function formatProgress(progress) {
  if (!progress) return '—';
  return `Chapter ${progress.chapter} · ${progress.playTime}`;
}
```

Replace `readContent` for compressed, encrypted, database-backed, or multi-file saves. The extractor returns data for one game's format; `formatProgress(progress, t)` turns that data into the localized string shown in the Progress column. The shared page does not parse save bytes or assume Unity, Unreal, Disrupt, or another engine.

The Watch Dogs 2 adapter uses this pipeline to read the binary `.save` file and extract its embedded JSON records. Other games can return a chapter name, quest id, completion percentage, character level, or any concise value suitable for a table cell.

## Vortex page behavior

The Saves page subscribes to Vortex’s Redux state for the active profile, per-game profile list, installed mods and their resolved staging paths, table grouping, and layout. Opening or reactivating the page refreshes all sources. Profile changes refresh backups, mod or staging changes refresh mod saves, and layout changes only render the selected layout. The page discards results from scans that finish after a newer scan or after it becomes inactive. Progress is cached by file path, size, and modification time. Automatic reloads and **Refresh** both reuse cached progress and mod discovery. The base scanner checks metadata for previously visited directories, known saves and companion files, and manifests. A changed installation record, staging path, or tracked path triggers a new scan of that installation.

`registerSaveGamePage` registers a per-game main page with a unique id and visibility predicate. The shared page uses the Vortex React singleton, `Table`, the active Vortex profile, and `selectors.getModInstallPath` to find profile saves and mod-installed files. Do not add React to an extension archive; follow [VORTEX_REACT_PAGES.md](VORTEX_REACT_PAGES.md) for Vortex's runtime module resolution and `registerMainPage` options.

Keep a single shared source for the save modules when a second extension adopts the page, and bundle those modules into each extension ZIP using the repository packaging workflow.
