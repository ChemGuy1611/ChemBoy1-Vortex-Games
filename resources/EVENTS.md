# Vortex Events Reference

This document lists all events that extensions can listen to or emit through the Vortex API.

## Event patterns

Vortex uses two event mechanisms:

```ts
// Synchronous events - fire-and-forget
context.api.events.on('event-name', (args) => { ... });
context.api.events.emit('event-name', args);

// Async events - handlers return promises, caller can await all handlers
context.api.onAsync('event-name', async (args) => { ... });
await context.api.emitAndAwait('event-name', args);
```

Register event handlers inside `context.once()` to ensure all extensions are loaded first.

---

## Game mode & profile

| Event                  | Args                                                         | Description                                                                                                                                                                                          |
| ---------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gamemode-activated`   | `(gameId: string)`                                           | User switched to a different game mode                                                                                                                                                               |
| `activate-game`        | `(gameId: string)`                                           | Request to activate a game                                                                                                                                                                           |
| `open-game`            | `(gameId: VortexGameId, options?: { page?: string })`        | Open a game: activate it if needed, then show `page`. Without `page`, the modern layout shows the game's last page and the classic layout shows Mods. Added after 2.12.0; earlier versions ignore it |
| `game-version-changed` | `(gameId: string, oldVersion: string, newVersion: string)`   | Active game's installed version changed since last check                                                                                                                                             |
| `profile-did-change`   | `(profileId?: string)`                                       | Profile switched; `undefined` if switch failed/cancelled                                                                                                                                             |
| `profile-will-change`  | -                                                            | About to switch profiles                                                                                                                                                                             |
| `will-remove-profile`  | `(profile: IProfile)`                                        | Async. Before a profile is deleted                                                                                                                                                                   |
| `did-remove-profile`   | `(result: undefined, profile: IProfile)`                     | Async. After a profile is deleted; clean up per-profile files here                                                                                                                                   |

`game-version-changed` is new in Vortex v2.10.0-beta.1 (not in stable v2.9.0). The bundled game
version check emits it with a plain `emit` when a game is activated and after a mod is installed,
once per change in either direction. It does not fire on the first check after a game is
discovered, since there is no stored version to compare against. The versions are whatever the
game's version lookup returns (see `GAME_VERSION_RESOLUTION.md`). It fires even when the
"game updated, mods may be incompatible" notification is skipped.

## Game discovery

| Event                        | Args                                         | Description                                  |
| ---------------------------- | -------------------------------------------- | -------------------------------------------- |
| `discover-game`              | `(gameId: string)`                           | Async. Discover a specific game installation |
| `discover-tools`             | `(gameId: string)`                           | Async. Discover tools for a game             |
| `start-discovery`            | -                                            | Start full game discovery scan               |
| `start-quick-discovery`      | `(cb?: (gameIds: string[]) => void)`         | Quick discovery of known games               |
| `cancel-discovery`           | -                                            | Cancel ongoing discovery                     |
| `refresh-game-info`          | `(gameId: string, cb: (err: Error) => void)` | Refresh cached info for a game               |
| `manually-set-game-location` | `(gameId: string, cb: (err: Error) => void)` | Manually set game install path               |

## Deployment

| Event                    | Args                                                        | Description                                                       |
| ------------------------ | ----------------------------------------------------------- | ----------------------------------------------------------------- |
| `will-deploy`            | `(profileId: string, deployment?: IDeploymentManifest)`     | Async. Before deployment begins                                   |
| `did-deploy`             | `(profileId: string, deployment?: IDeploymentManifest)`     | Async. After deployment completes                                 |
| `will-purge`             | `(profileId: string, lastDeployment?: IDeploymentManifest)` | Async. Before purge (un-deploy) begins                            |
| `did-purge`              | `(profileId: string)`                                       | Async. After purge completes                                      |
| `deploy-mods`            | `(profileId: string, cb?, ...)`                             | Request mod deployment                                            |
| `deploy-single-mod`      | `(gameId: string, modId: string, enable?: boolean)`         | Async. Deploy (or with `false`, undeploy) one mod                 |
| `will-deploy-single-mod` | `(gameId: string, modId: string, enable?: boolean)`         | Async. Inside the activation lock, before one mod is (un)deployed |
| `did-deploy-single-mod`  | `(gameId: string, modId: string, enable?: boolean)`         | Async. After a successful single-mod (un)deploy, outside the lock |
| `purge-mods`             | `(allowFallback: boolean, cb: (err: Error) => void)`        | Purge all deployed mods                                           |
| `purge-mods-in-path`     | `(gameId: string, modType: string, modPath: string)`        | Async. Purge mods in a specific path                              |
| `await-activation`       | `(cb: (err: Error) => void)`                                | Wait for current deployment to finish                             |

A single-mod deployment fires **only** the `*-single-mod` pair, never `will-deploy`/`did-deploy`, so a
`did-deploy` handler that regenerates a load order or config file does not run for it. Core never
emits `deploy-single-mod` itself: extensions do (script extender and FNIS integration, the Stardew
Valley and Witcher 3 extensions, the dependency manager), and so can a game extension that wants to
push one mod without a full deployment. Listen for `did-deploy-single-mod` too when post-deploy work
must cover that path.

## Mod installation

| Event                    | Args                                                    | Description                     |
| ------------------------ | ------------------------------------------------------- | ------------------------------- |
| `will-install-mod`       | `(gameId: string, archiveId: string, modId: string)`    | Async. Before mod installation  |
| `did-install-mod`        | `(gameId: string, archiveId: string, modId: string)`    | After mod is installed          |
| `start-install`          | `(archivePath: string, cb?: (err, id: string) => void)` | Start install from archive path |
| `start-install-download` | `(downloadId: string, ...)`                             | Start install from a download   |
| `create-mod`             | `(gameId: string, mod: IMod, cb: (err: Error) => void)` | Create a new mod entry          |
| `mod-content-changed`    | -                                                       | Mod files on disk changed       |
| `simulate-installer`     | -                                                       | Simulate mod installation       |

## Mod removal

| Event              | Args                                                              | Description                      |
| ------------------ | ----------------------------------------------------------------- | -------------------------------- |
| `will-remove-mod`  | `(gameId: string, modId: string, options?: IRemoveModOptions)`    | Async. Before single mod removal |
| `did-remove-mod`   | `(gameId: string, modId: string, ...)`                            | Async. After single mod removal  |
| `will-remove-mods` | `(gameId: string, modIds: string[], options?: IRemoveModOptions)` | Async. Before batch mod removal  |
| `did-remove-mods`  | `(gameId: string, removedMods: IMod[])`                           | Async. After batch removal       |
| `remove-mod`       | `(gameId: string, modId: string, ...)`                            | Request single mod removal       |
| `remove-mods`      | `(gameId: string, modIds: string[], ...)`                         | Request batch mod removal        |

## Mod state

| Event                           | Args                                                             | Description                                                                       |
| ------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `mod-enabled`                   | `(profileId: string, modId: string)`                             | A mod was enabled in a profile                                                    |
| `mods-enabled`                  | `(modIds: string[], enabled: boolean, gameId: string, options?)` | Mods were enabled or disabled (also emitted with `false` after `util.removeMods`) |
| `did-enable-mods`               | -                                                                | Async. Mods were enabled (load order trigger)                                     |
| `mods-refreshed`                | -                                                                | The mod list was re-read from the staging folder                                  |

## Downloads

| Event                     | Args                                                          | Description                                                                                                                                                                                                                                                                                                    |
| ------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `start-download`          | `(urls, modInfo, fileName?, cb?, ...)`                        | Start downloading a file                                                                                                                                                                                                                                                                                       |
| `start-download-url`      | `(url: string)`                                               | Start download from a direct URL                                                                                                                                                                                                                                                                               |
| `pause-download`          | `(downloadId, cb?)`                                           | Pause an active download                                                                                                                                                                                                                                                                                       |
| `resume-download`         | `(downloadId, cb?, options?)`                                 | Resume a paused download                                                                                                                                                                                                                                                                                       |
| `remove-download`         | `(downloadId, cb?, options?: IDownloadRemoveOptions)`         | Remove a download                                                                                                                                                                                                                                                                                              |
| `did-finish-download`     | `(downloadId: string, state: string)`                         | Download completed. **The state argument is always `"finished"`** — the event is emitted only from `finalizeDownload`, which runs on success, so a download that fails emits nothing at all. Code that needs to react to a failure has to watch `persistent.downloads.files` for the state transition instead. |
| `import-downloads`        | `([filePath], cb: (dlIds: string[]) => void)`                 | Import downloads from files                                                                                                                                                                                                                                                                                    |
| `did-import-downloads`    | `(dlIds: string[], cb?: (err?: Error) => void)`               | Downloads were imported                                                                                                                                                                                                                                                                                        |
| `did-move-downloads`      | -                                                             | Downloads folder was moved                                                                                                                                                                                                                                                                                     |
| `will-move-downloads`     | -                                                             | Downloads folder is about to move                                                                                                                                                                                                                                                                              |
| `refresh-downloads`       | `(gameId: string, cb: (err) => void)`                         | Refresh download list                                                                                                                                                                                                                                                                                          |
| `enable-download-watch`   | `(enabled: boolean)`                                          | Enable/disable download folder watching                                                                                                                                                                                                                                                                        |
| `set-download-games`      | `(dlId: string, gameIds: string[], fromMetadata?: boolean)`   | Async. Assign game(s) to a download                                                                                                                                                                                                                                                                            |
| `filehash-calculated`     | `(filePath: string, md5Hash: string, fileSize: number)`       | File hash was computed                                                                                                                                                                                                                                                                                         |
| `get-download-free-slots` | `(cb: (freeSlots: number) => void)`                           | Query available download slots                                                                                                                                                                                                                                                                                 |
| `start-download-update`   | `(source, modId, fileId?, ...)`                               | Async. Start download update check                                                                                                                                                                                                                                                                             |
| `browse-for-download`     | `(navUrl: string, instructions: string, skippable?: boolean)` | Async. Open browser for download. Returns `string[]`                                                                                                                                                                                                                                                           |

## Dependencies

| Event                       | Args                                                                        | Description                                                                                           |
| --------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `install-dependencies`      | `(profileId: string, gameId: string, modIds: string[], silent?: boolean)`   | Install mod dependencies                                                                              |
| `will-install-dependencies` | `(gameId: string, modId: string, recommended: boolean, cancel: () => void)` | Before a mod's dependencies (or recommendations) install; calling `cancel()` synchronously skips them |
| `install-recommendations`   | `(profileId: string, gameId: string, modIds: string[])`                     | Install recommended mods                                                                              |
| `did-install-dependencies`  | -                                                                           | Dependencies were installed                                                                           |
| `install-from-dependencies` | -                                                                           | Async. Install from dependency list                                                                   |
| `cancel-dependency-install` | `(modId: string)`                                                           | Async. Cancel dependency install                                                                      |
| `reset-dependency-installs` | -                                                                           | Async. Reset all dependency installs                                                                  |

## Conflicts

All handled by the bundled dependency manager, for the active game (`MOD_CONFLICTS.md`).

| Event                              | Args                                         | Description                                                                                       |
| ---------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `update-conflicts-and-rules`       | `(calculateOverrides: boolean)`              | Async. Refresh mod rules, then rescan file conflicts; `true` also recomputes per-file overrides   |
| `recalculate-modtype-conflicts`    | `(modIds: string[])`                         | Refresh rules, rescan conflicts and recompute overrides                                           |
| `check-file-override-redundancies` | `(gameId: string, data: { [modId]: files })` | Drop file overrides that no longer match a file in the mod                                        |

## Nexus Mods integration

| Event                    | Args                                                                      | Description                                                                                                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nexus-download`         | `(siteId, modId, fileId, ...)`                                            | Async. Download mod from Nexus                                                                                                                                                                                  |
| `endorse-nexus-mod`      | `(siteId: string, modId: string, version: string, endorseStatus: string)` | Async. Endorse a mod                                                                                                                                                                                            |
| `check-mods-version`     | `(gameId, mods: { [modId]: IModWithState }, forceFull?: boolean)`         | Async. Check mods for updates. Every listener gets all checked mods; filter to your own `source` (see `VORTEX_MOD_METADATA.md` "Update checks for mods not from Nexus")                                         |
| `get-mod-files`          | `(siteId, modId, ...)`                                                    | Async. Get available files for a mod                                                                                                                                                                            |
| `get-latest-mods`        | -                                                                         | Async. Get latest mods                                                                                                                                                                                          |
| `get-trending-mods`      | -                                                                         | Async. Get trending mods                                                                                                                                                                                        |
| `refresh-user-info`      | -                                                                         | Refresh Nexus user info / session                                                                                                                                                                               |
| `request-nexus-login`    | `(cb)`                                                                    | Prompt user to log in to Nexus                                                                                                                                                                                  |
| `did-login`              | `(err: Error)`                                                            | Nexus login completed                                                                                                                                                                                           |
| `retrieve-category-list` | `(isUpdate: boolean)`                                                     | Fetch category list from Nexus                                                                                                                                                                                  |
| `update-categories`      | `(gameId, categories, isUpdate)`                                          | Update mod categories                                                                                                                                                                                           |
| `open-mod-page`          | `(gameId, modId, source)`                                                 | Open a mod's page; emitted with `attributes.modId`/`attributes.source` by the "choose file" button of an `update-site` mod                                                                                      |
| `mod-update`             | `(gameId, nexusModId: number, fileId: number, source: string)`            | Update one mod to a newer file (per-row update button). `fileId` is the file being updated **to**, i.e. the emitting mod's `attributes.newestFileId`. The Nexus handler ignores any `source` other than `nexus` |
| `mods-update`            | `(gameId, localModIds: string[])`                                         | Update several mods ("Update all"); its handler calls the single-mod handler directly, it does not re-emit `mod-update`, and skips non-Nexus mods                                                               |
| `submit-feedback`        | -                                                                         | Submit user feedback                                                                                                                                                                                            |
| `send-metric`            | -                                                                         | Async. Send metric to Nexus                                                                                                                                                                                     |

`mods-update` carries no fileId. To get the same "updating to" value a listener
must read `attributes.newestFileId` off each local mod id in
`persistent.mods[gameId]` — that is exactly what the core handler forwards to the
single-mod path. The target fileId is the only reliable way to tell a completed
update from the version being replaced: until the new file installs, the mod is
still present and enabled under its old `attributes.fileId`, and the mod id is
reused across the update. See [VORTEX_LOAD_ORDER.md](VORTEX_LOAD_ORDER.md) and
[VORTEX_NEXUS_INTEGRATION.md](VORTEX_NEXUS_INTEGRATION.md).

## Collections

| Event                             | Args                               | Description                         |
| --------------------------------- | ---------------------------------- | ----------------------------------- |
| `get-nexus-collection`            | `(collectionId, revisionId?, ...)` | Async. Get a Nexus collection       |
| `get-nexus-collections`           | -                                  | Async. Get multiple collections     |
| `get-my-collections`              | -                                  | Async. Get user's collections       |
| `get-nexus-collection-revision`   | -                                  | Async. Get collection revision      |
| `resolve-collection-url`          | `(collectionUrl: string)`          | Async. Resolve URL to collection ID |
| `rate-nexus-collection-revision`  | -                                  | Async. Rate a collection revision   |
| `will-install-collection`         | -                                  | Async. Before collection install    |
| `did-install-collection`          | -                                  | Collection was installed            |
| `did-download-collection`         | -                                  | Collection was downloaded           |
| `collection-postprocess-complete` | -                                  | Collection post-processing done     |
| `submit-collection`               | -                                  | Submit collection to Nexus          |

**Removed:** `collection-mod-skipped` is no longer emitted. The collection install driver stopped
listening for it during the install-session rework, and skip decisions are now resolved through
`util/collectionSkip.ts` against the install session state instead of an event. Do not subscribe.

## Extensions

| Event                             | Args                            | Description                              |
| --------------------------------- | ------------------------------- | ---------------------------------------- |
| `install-extension`               | `(ext: IExtensionDownloadInfo)` | Async. Install an extension              |
| `install-extension-from-download` | `(archiveId: string)`           | Async. Install extension from download   |
| `show-extension-page`             | `(modId: number)`               | Show extension manager page              |
| `download-script-extender`        | `(gameId: string)`              | Async. Download script extender for game |

## Settings

| Event              | Args                                                          | Description                         |
| ------------------ | ------------------------------------------------------------- | ----------------------------------- |
| `bake-settings`    | `(gameId: string, mods: IMod[], profile: IProfile)`           | Async. Apply settings to game files |
| `apply-settings`   | `(profile: IProfile, filePath: string, parser: IniFile<any>)` | Async. Apply INI/config settings    |
| `settings-changed` | `(path: string[])`                                            | Application settings changed        |

## UI & navigation

| Event                 | Args                                                              | Description                   |
| --------------------- | ----------------------------------------------------------------- | ----------------------------- |
| `show-main-page`      | `(pageId: string)`                                                | Navigate to a main page       |
| `refresh-main-page`   | -                                                                 | Refresh current main page     |
| `open-knowledge-base` | `(articleId: string)`                                             | Open a knowledge base article |
| `hide-modal`          | `(modal: string)`                                                 | Hide a modal dialog           |
| `preview-files`       | `(files: IPreviewFile[], cb?: (selection: IPreviewFile) => void)` | Show file preview dialog      |
| `quick-launch`        | -                                                                 | Quick launch game/tool        |

## Analytics

| Event                         | Args                                                                 | Description           |
| ----------------------------- | -------------------------------------------------------------------- | --------------------- |
| `analytics-track-event`       | `(category: string, action: string, label?: string, value?: number)` | Track analytics event |
| `analytics-track-click-event` | `(page: string, element: string)`                                    | Track UI click        |

## Miscellaneous

| Event              | Args                                  | Description                  |
| ------------------ | ------------------------------------- | ---------------------------- |
| `startup`          | -                                     | Application startup complete |
| `report-feedback`  | `(errorMessage: string)`              | Report feedback/error        |
| `trigger-test-run` | `(eventType: string, delay?: number)` | Trigger test runner          |

---

## See also

`VORTEX_EVENT_BUS.md` (the `emitAndAwait`/`onAsync` mechanism these events ride on).
`VORTEX_DEPLOYMENT.md` (`will-deploy`/`did-deploy`/`will-purge`/`did-purge`). `MOD_CONFLICTS.md`
(what the conflict events recompute and when). `VORTEX_MOD_INSTALL.md`
(`will-install-mod`/mod-enabled/disabled events). `VORTEX_DOWNLOAD_MGMT.md`
(`start-download`/`import-downloads`). `VORTEX_NEXUS_INTEGRATION.md`
(`check-mods-version`/endorse events). `COLLECTIONS_FEATURE.md` (collection install/export
events). `VORTEX_EXTENSION_LOADING.md` (`startup`/extension-load lifecycle).
`USER_CONFIGURABLE_MOD_PATHS.md` (`purge-mods-in-path` clearing a mod type's old target before its
folder setting changes).
