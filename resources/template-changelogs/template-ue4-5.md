# template-ue4-5 Changelog

## [2026-12-15]

- Fixed: the "Open Paks Folder" toolbar button always opens the `Paks` folder, cutting a trailing `~mods` from `PAK_PATH`. It opened the alternate pak folder before, which with `PAKMOD_LOADORDER` off was an empty `~mods` folder.

## [2026-11-23]

- Changed: `PARAMETERS` is an empty list when `PARAMETERS_STRING` is empty, so a blank argument is never passed, and the game object always sets `parameters: PARAMETERS`. Setting `PARAMETERS_STRING` is now the only step needed to add launch arguments.
- Fixed: the Steam branch of `requiresLauncher` sends `addInfo: { appId: STEAMAPP_ID, parameters: PARAMETERS }`. A Steam launch passes only these parameters, not the game's own, so launch arguments were dropped.
- Added: the Epic and Xbox branches of `requiresLauncher` pass `PARAMETERS` too (Epic in `addInfo.parameters`, Xbox after the `{ appExecName }` object, which must stay first). Vortex ignores them on these stores for now; they take effect once Vortex supports launch arguments there.

## [2026-11-11]

- Fixed: bundled `downloader.js` - a download whose target file cannot be opened (a file the running game holds, a missing folder) no longer throws an uncaught error and leaves the install hanging; a download that fails part-way no longer replaces a working file or empties a managed requirement's folder; a pinned requirement is checked for its pinned version without needing `resolveVersion`; a loose direct copy works from a Nexus page; the update notification id is scoped to the game, so hiding it for one game no longer hides it for others.

## [2026-11-08]

- Added: the `changelog` and `readme` patterns in `IGNORE_CONFLICTS` and `IGNORE_DEPLOY` also match a hyphen, underscore or space between the words (`READ_ME.txt`, `Change Log.md`), written as `change?([-_ ])log` and `read?([-_ ])me`.
- Fixed: the `changelog*`, `readme*` and `license*` globs in `IGNORE_CONFLICTS` and `IGNORE_DEPLOY` also matched mod files that only begin with those names (`License_Plates.dds`), which `IGNORE_DEPLOY` then skipped silently. Each is now a pair: `name!(*.*)` for files with no extension and `name*.{txt,md,rtf,pdf,html,htm}` for documents.

## [2026-11-06]

- Changed: `isUe4ssInstalled` also returns true when the UE4SS proxy dll (`UE4SS_FILE`) is on disk in the Binaries folder, so a manual UE4SS install counts. The check runs only when no mod has the UE4SS mod type. This affects the UE4SS and LogicMods load order syncs and the engine version write in `didDeploy`, and the Nexus UE4SS download skip. Applied to every game on this template (`game-robocoproguecity` keeps its per-game mod type id and discovery path).

## [2026-11-05]

- Removed: `migrateLogicModsLayout`, `moveStagedLogicMod`, `logicModsDeployedCount` and the `setup()` call. Games built from the template never have the old layout. `logicModsDeployNotify` stays, for `notifyBlueprintPak`. Every game that shipped on the old layout keeps its own copy of the migration.
- Fixed: `pakHasModActor` missed every Blueprint mod on a game whose pak footer has extra bytes (Black Myth: Wukong adds 2 after the version), because the index location read from the footer was impossible. A pak like that is now searched whole, up to the existing 50 MB limit.

## [2026-11-04]

- Changed: `LOGICMODS_PATH` now ends in the `LogicMods` folder (`LOGICMODS_FOLDER` moved above it and used in it), so a pak mod switched to the LogicMods type deploys to the right place. The five sites that joined the folder on again (`MODTYPE_FOLDERS`, `deserializeLogicMods`, three "Open LogicMods Folder" buttons) no longer do.
- Changed: `installLogic` roots on the `LogicMods` folder, not the first pak, and stages every file inside it flat. A duplicate file name keeps the first and logs a warning. Files beside the folder are dropped. An archive with a pak outside the folder installs as `UE4SSCOMBO_ID`, with each file keeping its path under `Paks`, and records only the paks inside `LogicMods`.
- Added: `migrateLogicModsLayout`, awaited in `setup()` when `ue4ssLoadOrder` is on, converts installed mods on every activation and is a no-op once done. It purges the old deployment first, moves nothing while the old manifest still lists files (a running game refuses the purge, so the next activation retries), then flattens each staged mod and offers Deploy. Helpers: `logicModsDeployedCount`, `moveStagedLogicMod`, `logicModsDeployNotify`.
- Added: `notifyBlueprintPak`, chained after `retagFomodPakMod` on `did-install-mod`, suggests the LogicMods type when every pak at a sortable pak mod's staging root holds a `ModActor` asset (`pakHasModActor`, `bufferHasModActor`). It never changes the type itself, and stays quiet during a collection install. Pilot: `game-finalfantasy7rebirth` 1.1.0.

## [2026-11-01]

- Changed: `pathSegments` and the UE4SS mod folder lookup in `installUe4ssCombo` split on `path.sep` instead of a literal separator regex. Their input is always native (Vortex's installer file list, or `getAllFiles`), so behavior is unchanged. Applied to every game on this template.

## [2026-10-27]

- Fixed: with `writeEngineVersion` on, the engine version written into `UE4SS-settings.ini` (`EngineVersionOverride`) was taken from the shipping executable's ProductVersion whenever that read succeeded, even when the executable carries the game's own version. A game whose executable reports `1.0.0.0` (FINAL FANTASY RESONANCE) got `MajorVersion = 1`, `MinorVersion = 0`. The executable's version is now used only when its major part is `4` or `5`, and is not read at all when `exeHasGameVersion` is on; otherwise the `ENGINE_VERSION` constant is written.

## [2026-10-21]

- Changed: the ModKit mod type's display name is now `ModKit Mod` (was `ModKit mod`), matching the capitalisation of the other mod type names.

## [2026-10-17]

- Added: a `modId` field to `info.json`, directly after `gameId`, set to the `"XXX"` placeholder. `release_extension.py` replaces it with the mod id at the end of the extension's `EXTENSION_URL` when the extension is released, so a finished extension carries a number, not a string.

## [2026-10-16]

- Added: a `gameId` field to `info.json`, directly after `id`, set to the `"XXX"` placeholder that `new_extension.py` replaces with the numeric Nexus Mods game id of the game's Nexus domain (for example `1303` for `stardewvalley`). In a finished extension it is a number, not a string.

## [2026-10-11]

- Fixed: the installers cut each destination with `indexOf(...)`, which finds the FIRST occurrence of the marker's name in the path, so a wrapper folder whose name ends in the folder name (`MyXXX/XXX/...`, `MyContent/Content/...`, `MyBinaries/Binaries/...`, `MyLogicMods/LogicMods/...`) kept part of the wrapper in the destination. The root installer (game folder and subfolder cases), the UE4SS combo, LogicMods and every other installer that flattens to a marker now use `lastIndexOf`, which always lands on the marker's own path segment.
- Fixed: a LogicMods pak with an upper-case extension (`B.PAK`) was recorded in `logicModFiles` with the extension still on (`B.PAK`), because the extension was stripped with a case-sensitive compare. The LogicMods and UE4SS combo installers and the LogicMods load order reader now strip whatever extension the file has and keep the case of the name (`B`), the form the LogicMods loader matches.
- Fixed: the UE4SS combo installer for the Xbox build never recorded the `ue4ssModFolder` attribute, because it rebuilds its file list from the staged files (files only) and looked for a `Scripts` folder entry. The mod folder is now read from the path segments around `Scripts`, which works for both list shapes, so the mod no longer shows as a manual mod on the UE4SS page.
- Fixed: the "Open LogicMods Folder" toolbar button opened the Paks folder, the same as "Open Paks Folder". It now opens the `LogicMods` folder inside it, as the LogicMods load order page does.
- Fixed: `beatsPakInstaller` (used to retag a FOMOD-installed pak mod) counted a LogicMods folder only when `logicModsLoadOrder` was on, but the LogicMods installer registers under `ue4ssLoadOrder`. It now uses `ue4ssLoadOrder`, and its comment says so, so a FOMOD pak with a LogicMods folder is no longer retagged as a sortable pak when the LogicMods installer would have claimed it.
- Fixed: the legacy load order `preSort` threw when a listed mod was missing from the profile's mod state (or had no attributes). It now falls back to the name it was given.
- Fixed: the ModKit installer threw a `TypeError` when `mod.json` had no `modPluginName`. It now keeps the wrapper or archive name as the mod folder.

## [2026-10-06]

- Added: an "Open Nexus Mods Page" button in the Mods toolbar that opens the game's mods page on Nexus Mods (`https://www.nexusmods.com/<GAME_ID>/mods`). It sits beside the PCGamingWiki and SteamDB buttons and only shows while this game is the active game.

## [2026-09-30]

- Added: an `id` field as the first key of `info.json`, set to the `XXX` placeholder that `new_extension.py` replaces with the `GAME_ID`. Vortex uses `id` as the extension's stable identity (registered name, install folder and localization namespace) instead of deriving them from the folder or archive name.

## [2026-09-28]

- Added: a `license*` glob (`path.join("**", "license*")`) alongside the existing `changelog*`/`readme*` entries in `IGNORE_CONFLICTS`/`IGNORE_DEPLOY`, so LICENSE files are treated the same as README/CHANGELOG - never flagged as a mod conflict, never deployed into the game folder.

## [2026-09-27]

- Changed: the deprecated `util.<ErrorClass>(...)` constructors (`UserCanceled`, `ProcessCanceled`, `DataInvalid`, and the rest of that family) are replaced with direct `new VortexError(message, { kind, ... })` construction, and `VortexError` is added to the `vortex-api` require. `util.toPromise((cb) => api.events.emit(..., cb))` is replaced with a plain `new Promise((resolve, reject) => ...)` whose event callback is `(err, result) => (err ? reject(err) : resolve(result))`. No behavior change.
- Changed: `downloader.js`'s requirement loop now checks `err?.data?.kind === "process-canceled"` instead of `err instanceof util.ProcessCanceled`. A plain `VortexError` is never `instanceof` the old subclass, so without this a skipped requirement (for example a GitHub rate limit) would surface as a "Failed to install" error instead of being logged and skipped.

## [2026-09-26]

- Changed: `resolveGameVersion` (non-Xbox path) now resolves the real game build instead of the Unreal engine version stamped in the shipping exe's `ProductVersion`, which is identical across every content patch and made curator/user "Game version mismatch" checks meaningless. New tiered chain, ported from the `game-subnautica2`/`game-witchfire`/`game-fatekeeper` pilots (`ue-unity-game-version-soaring-creek` plan): an `exeHasGameVersion` toggle (default off) for games whose devs do stamp the real version into the exe; then store build metadata - Steam `appmanifest_<id>.acf` `buildid` (walking up from the game path to find `steamapps/common`), Epic launcher `.item` manifest `AppVersionString` (matched by `AppName` or install path), GOG registry `ver` (matched by registry `path`); then an MD5-of-MD5s hash of `SHIPPING_EXE` (Vortex's own removed `gameversion-hash` extension's algorithm), cached per sorted file mtimes so it is paid once per build rather than on every `mod-installed` health check; last resort falls through to the old exe `ProductVersion` read, then `"0.0.0"`. Never throws. Requires `crypto` and `winapi-bindings`, both newly added to the require block.
- Note: existing collection revisions were published against the old engine-version values, so users will see a one-time "Game version mismatch" dialog on games ported to this resolver until the curator republishes.

## [2026-09-25]

- Changed: `util.opn(...)` (deprecated Bluebird-promise API) replaced with `window.api.shell.openUrl()`/`openFile()` (void, no promise) at every call site (`index.js`, `downloader.js`), each wrapped in `try`/`catch` reporting failures via `showErrorNotification(..., { allowReport: false })` instead of the old silent `.catch(() => null)`. `Ue4ssItemRenderer`'s `onConfigure` (a React function component with neither a bare `api` param nor a `context` param in scope) uses `vortexContext.api` via its existing `React.useContext(MainContext)` instead.

## [2026-09-15]

- Added: a `did-install-mod` handler (`retagFomodPakMod`) that retags a FOMOD-installed pak mod as `UE5_SORTABLE_ID` so it shows up on the Load Order page. Every pak installer yields to Vortex's built-in FOMOD installer whenever an archive contains `fomod/ModuleConfig.xml`; that built-in installer never emits a `setmodtype` instruction, so a FOMOD-installed mod's type stayed `''` forever and `deserializeLoadOrder()` only ever pulls in enabled mods whose type is exactly `UE5_SORTABLE_ID`. A pak mod packaged with a FOMOD checkbox wizard (a common pattern for mods offering optional components) was therefore invisible to Load Order and never got a load-order-prefixed deploy path, even though it deployed correctly otherwise.
- Added: `beatsPakInstaller()` + `pathSegments()` helpers. `beatsPakInstaller()` reruns, on the mod's staged files, the marker checks for every installer registered ABOVE the pak installer's priority (Mod Kit when `hasModKit`, UE4SS Combo, LogicMods when `logicModsLoadOrder`) — this is what tells `retagFomodPakMod` a FOMOD-installed mod is a plain pak mod rather than one of those types that also happened to route through FOMOD. `pathSegments()` splits a file list into path segments because `getAllFiles()` walks the staging folder and returns files only, unlike an archive listing (which carries standalone directory entries) — a folder-name marker matched via `path.basename()` never fires against a walked tree.
- After retagging, `retagFomodPakMod` re-reads and re-dispatches the load order (mirroring `didDeploy`'s existing pattern) and requests a deployment, skipping both when `installing_dependencies` is non-empty (mid-collection-install; core's own `did-deploy` re-deserializes by then with the type already fixed) or when the mod isn't yet in the refreshed order (still disabled — dispatching would drop it and deploy it under a `ZZZZ-` prefix). Skips mods staged in full game-root layout, since `installPak()` only ever flattens a shallow-staged archive.
- Ported from `game-stalker2heartofchornobyl` 2.0.4/2.1.1 (PR #4), generalized off the template's own installer ladder (Mod Kit 25 / UE4SS Combo 26 / LogicMods 27 vs. the pak installer's 29) rather than that game's Merger/Herbatamod/2.0-Pak markers, which are game-specific subsystems with no template equivalent.

## [2026-09-13]

- Changed: `downloadUe4ss` moved off `browse-for-download` onto the shared `downloader.js` module. It previously opened the RE-UE4SS releases page and asked the user to pick the archive by hand; it now resolves and installs the asset itself. The ~90-line body collapses to `return download(api, UE4SS_REQUIREMENTS, !check);`, keeping the function name and signature so `setup()` and the `Download UE4SS` toolbar action both keep working. `downloader.js` is now part of the template folder.
- Added: a `check-mods-version` handler (`onCheckModVersion` + `asyncForEachTestVersion`, registered first in `context.once()` and gated on `gameId === GAME_ID`), so UE4SS gets update notifications like any other requirement.
- Added: `UE4SS_REQUIREMENTS`, `UE4SS_URL_API` and `UE4SS_ARC_PATTERN`. The requirement pins `prereleaseTag: "experimental-latest"` — **not** `experimental`, which is a 2023 archive holding 857 assets whose `assets.find` would return the oldest build.
- Fixed: the old guard `result[0].toLowerCase().includes("ue4ss_v")` also matched `zDEV-UE4SS_v….zip`, so a user who picked the 34 MB debug build passed the check and installed it. `UE4SS_ARC_PATTERN` is anchored (`/^UE4SS_v…/i`), which excludes that sibling.
- Changed: the installed mod's version is taken from the asset filename rather than the release tag, which never changes on a rolling tag — `UE4SS_v3.0.1-1133-gb4cefa18.zip` stamps `3.0.1-1133` via the pattern's capture group. **Do not extend the capture to include the `-g<hash>`:** it is valid semver but parses to a single alphanumeric prerelease identifier compared as ASCII text, so build 10000 would sort below 9999 and updates would stall permanently at that rollover.
- Note: `UE4SS_URL` (the plain releases-page link) is removed as orphaned; `UE4SS_DLFILE_STRING` stays, the requirement uses it. `downloadUe4ssNexus` is untouched — a game with `UE4SS_PAGE_NO !== 0` still ships the Nexus route.
- Added `autoInstall: false` to the requirement. `testRequirementVersion`'s missing-branch does not notify — it calls `download()` and installs — so without this the update check silently installs UE4SS on any profile where it is absent, regardless of `autoDownloadUe4ss` (which gates `setup()` only). `setup()` and the toolbar button are unaffected: both call `download()` directly, and `download()` never reads the flag.
- The `check-mods-version` handler is gated `gameId !== GAME_ID || UE4SS_PAGE_NO !== 0 || !ue4ssLoadOrder`. A game that sources UE4SS from its own Nexus page must not be offered a GitHub update, because the notification's Download action installs from GitHub and would replace that curated copy. `ue4ssLoadOrder` is in the same gate because it is the master UE4SS toggle and a live update check is a UE4SS surface like any other — so a game scaffolded with UE4SS off does no update checking.

## [2026-09-12]

- Fixed: installers scoped their file list to the mod root with `file.indexOf(rootPath) !== -1`, a substring test that silently dropped every extension-less file. `path.dirname()` returns `"."` when the mod file sits at the archive root, which collapses the test to "the path contains a dot", so extension-less payloads never reached the staging folder; the same test also matched sibling folders that happen to share a name prefix. All 10 installers now derive `const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;` and filter with `file.startsWith(rootPrefix)`. `installScripts` and `installDll` reassign `rootPath` in a branch before the filter runs, so their `rootPrefix` is declared immediately above the filter rather than beside the `rootPath` declaration, to pick up the final value.
- Added an "Open SteamDB Page" button next to "Open PCGamingWiki Page", opening the game's `https://steamdb.info/app/<STEAMAPP_ID>/` page.

## [2026-09-06] (2)

- Changed: migrated off the deprecated `vortex-api` `fs` wrapper onto native node `fs`. `fs` now means node's own module (`const fs = require("fs")`, plus `const fsp = fs.promises` for the async calls), and the vortex-api wrapper is still imported alongside it as `vfs`. Call sites move across 1:1 - `fs.statAsync` becomes `fsp.stat`, `fs.readdirAsync` becomes `fsp.readdir`, `fs.readFileAsync`/`fs.writeFileAsync` become `fsp.readFile`/`fsp.writeFile`, `fs.renameAsync` becomes `fsp.rename` - while the two that need options change shape: `fs.ensureDirSync(p)` becomes `fs.mkdirSync(p, { recursive: true })` and `fs.removeAsync(p)` becomes `fsp.rm(p, { recursive: true, force: true })`. `fs.copyAsync` becomes `fsp.cp` and always gains `recursive: true`, because native `cp` throws `ERR_FS_EISDIR` on a directory without it.
- Note: `ensureDirWritableAsync` stays on the wrapper as `vfs.ensureDirWritableAsync` - it has no native equivalent, and it is the call that creates a mod folder inside the game install and offers the elevation prompt when that folder is not writable. `vfs.unlinkAsync` is kept for the same reason where it appears. Everything else loses the wrapper's retry-and-elevate handling, which upstream deprecated deliberately; reach for `vfs.forcePerm` if a migrated write turns out to need it.
- Added: a local `ensureFileAsync` helper, replacing `fs.ensureFileAsync`. It does `fsp.mkdir(path.dirname(filePath), { recursive: true })` followed by an `fsp.open(filePath, "a")` and a `close`, which creates the file when missing and leaves an existing file's contents untouched.

## [2026-09-06]

- Fixed: the load order context menu no longer drags locked entries out of position. "Move to Top", "Move to Bottom" (single and multi-select) and the type-a-number index input all rebuilt the whole order with every locked entry hoisted into a block at the front. They now reorder only the unlocked entries and lay them back into the unlocked slots, so a locked row keeps its absolute index. "Move to Top"/"Move to Bottom" on a locked row are no-ops, and `onApplyIndex` bails when the target is locked. Applies to all three pages (Pak, UE4SS, LogicMods). Drag-and-drop was already correct — core's `DraggableListItem` blocks dragging a locked row or dropping onto one; only the menu path bypassed it.
- Fixed: with a lock anywhere in the order, the index input's minimum was `lockedEntriesCount + 1`, making low row numbers untypable even when the leading rows were unlocked. Core's `LoadOrderIndexInput` derives its floor from `lockedEntriesCount` on the assumption that locks sit at the top; the template now passes only the count of the _leading_ locked run (`leadingLockedCount`), so a lock further down no longer raises the floor.
- Ported from `game-subnautica2` 0.5.6 and `game-menace` (live-tested there first). Propagated to all 17 games at template parity plus 11 non-parity games carrying the hand-ported menu (`game-helldivers2` with its `isEntryLocked`/`entry`/`target` naming, `game-kingdomcomedeliverance2`, `game-lobotomycorporation`, `game-marvelrivals`, `game-mewgenics`, `game-middleearthshadowofwar`, `game-thelastofuspart2`, `game-warhammer40000spacemarine2`, `game-warhammer40kdarkheresy`, `game-warhammer40kdarktide`, `game-warhammer40kroguetrader`).

## [2026-08-24]

- Fixed: `loadOrderPrefix` no longer throws `TypeError: loadOrder.findIndex is not a function` when `persistent.loadOrder[profileId]` is not an array. It now branches on the shape of the stored value rather than on the `FBLO` toggle: an array takes `findIndex`, a plain object takes the legacy `Object.keys(...).indexOf` path, and anything else (including the missing key) falls through to the existing `ZZZZ-` "not in load order" prefix. The key is genuinely absent more often than it looks — Vortex's own `gamemode-activated` deserialize is commented out, and both remaining write paths (`genProfilesChange`, `genDeploymentEvent`) bail out while `installing_dependencies` is non-empty, so a collection install deploys before any load order state exists. Vortex rethrows a `mergeMods` error for a real mod, so the deployment died. Reported against `game-stalker2heartofchornobyl` 2.0.0.
- Fixed: `deserializeLoadOrder` now wraps the load order file read (`ensureLOFile`, `readFileAsync`, `JSON.parse`) in its try block and falls back to the order already held in state. Previously those three sat outside the try, so an unwritable game folder or a damaged load order file rejected the deserializer; Vortex discards that rejection without storing anything, leaving the load order unset for the rest of the session. The fallback is deliberately the stored order and never an empty list — an empty list would diff against the stored order, trigger `applyNewLoadOrder`, and serialize straight back over the file. `game-windrose` carries the same fix in its parallel `deserializeLoadOrderServer`.
- Note: the commented-out "Corrupt load order file" dialog inside the following try block is now stale — the `fileData` it reads is scoped to the new try block, and the new catch covers the same case silently. Left in place, not deleted.
- Propagated to all 15 games at template parity plus `game-marvelrivals` (PAK-region carve-out).

## [2026-08-11]

- Fixed: `setup()` now pushes `BINARIES_PATH` onto `MODTYPE_FOLDERS` unconditionally, so the Binaries folder is created and checked for write access regardless of `ue4ssLoadOrder`. `SCRIPTS_PATH` is `BINARIES_PATH` plus the UE4SS mods subfolder, so before the previous release's gating that push was also what ensured the Binaries folder existed. Once `ue4ssLoadOrder` gated it, a game with UE4SS support off left the `BINARIES_ID` mod type — which is never gated — without an ensured target folder. Propagated to all 13 games at template parity. No behavior change on the 11 that run `ue4ssLoadOrder = true`, since the folder was already being created via `SCRIPTS_PATH`; it is a real fix only for `game-tekken8` and `game-fantasylifeithegirlwhostealstime`. `game-stalker2heartofchornobyl` uses a direct `fs.ensureDirWritableAsync` call instead of a `MODTYPE_FOLDERS` push, matching how that file already handles `SCRIPTS_PATH`; `game-windrose` needed the push in both `setup()` and `setupServer()`.

## [2026-08-10] (2)

- Changed: `hasXbox` is now derived from the active discovery IDs. It is declared with `let` and initialised to `false`, followed by `if (DISCOVERY_IDS_ACTIVE.includes(XBOXAPP_ID)) hasXbox = true;`, so adding the Xbox app ID to `DISCOVERY_IDS_ACTIVE` is enough to switch on the Xbox version logic. Setting the initialiser to `true` still forces it on for games that need it without an Xbox ID in the list.

## [2026-08-10]

- Changed: `ue4ssLoadOrder` is now the master toggle for UE4SS support, not just for the load order page. Its comment says so. When it is off, the template no longer registers any of the UE4SS pieces:
  - Mod types: `SCRIPTS_ID`, `DLL_ID`, `UE4SS_ID` and the declarative `LOGICMODS_ID` entry (removed from `spec.modTypes` by a filter next to the existing `hasModKit` block).
  - Installers: `LOGICMODS_ID`, `UE4SS_ID`, `SCRIPTS_ID`, `DLL_ID`.
  - Folders created by `setup()`: the UE4SS Mods folder, its `BPModLoaderMod` subfolder, and the LogicMods entry in `MODTYPE_FOLDERS`.
  - The UE4SS auto-download in `setup()`: `autoDownloadUe4ss` keeps its own toggle but now only applies when `ue4ssLoadOrder` is on, so a game with UE4SS support off cannot download UE4SS on setup.
  - Toolbar buttons: "Open UE4SS Mods Folder", "Open LogicMods Folder", "Download UE4SS", "Open UE4SS Settings INI", "Open UE4SS mods.txt".

    `UE4SSCOMBO_ID` is deliberately left ungated - that installer also handles mods with both Binaries and Content folders that have nothing to do with UE4SS. LogicMods is gated on `ue4ssLoadOrder` rather than `logicModsLoadOrder` because LogicMods are blueprint paks loaded by UE4SS's `BPModLoaderMod`. Button order is unchanged: the guards wrap the buttons where they already sat, so no button moves relative to the ungated ones. Propagated to all 11 games at template parity; no behavior change there, since every one of them has `ue4ssLoadOrder = true`.

## [2026-07-29] (2)

Mod-update load order guard: placeholder row replaced by a freeze. Applied across all 20 files carrying the guard, template included.

- Fixed: the load order went blank after a deployment that landed while a mod update was in flight, and only reappeared after a second deployment. While the guard was armed, every `deserialize*` returned a synthetic `mod update in progress` row. That row is not display-only - whatever a deserializer returns becomes the load order state, because core FBLO dispatches `deserializeLoadOrder`'s result straight into `persistent.loadOrder[profileId]` unfiltered and `didDeploy` dispatches the UE4SS/LogicMods results into their own reducers. The matching `serialize*` was suppressed, so the on-disk order survived and only the next deserialize could restore it. Each deserializer now returns the stored order for `selectors.lastActiveProfileForGame(state, gameId)` unchanged: positions are still frozen for the duration of the update, but the page keeps showing the real order. Note that rejecting instead of returning is not a safe way to decline - three of core's four `deserializeLoadOrder` call sites swallow the error, but `onStartUp` routes it through `errorHandler` and shows the user a failed-operation notification on page open.
- Added: `notifyLoadOrderPaused(api, gameId)`, called by `serializeLoadOrder`, `serializeUe4ss` and `serializeLogicMods` before their early return. With the real order now on screen the page looks interactive, so a reorder attempted mid-update would otherwise be dropped silently. Fixed notification id per game, so repeated attempts collapse into one.
- Fixed: the pak/FBLO page still showed the frozen order after the update finished, until another deployment ran. `emitAndAwait` fans `did-deploy` out to all listeners concurrently and invokes them in registration order, and core's file_based_loadorder extension is registered before any game extension - so core's `genDeploymentEvent` calls `deserializeLoadOrder` and reads `mod_update_all_profile` synchronously, before `didDeploy` reaches the line that clears it. The sidecar UE4SS/LogicMods orders were unaffected because `didDeploy` re-deserializes those itself, after clearing. `didDeploy` now captures `guardWasArmed` before the reconciliation loop and, on the deploy that actually clears the guard, re-runs `deserializeLoadOrder` and dispatches `actions.setFBLoadOrder(profileId, refreshedLO)` - the same thing core would have done. Forcing a second deployment would also work but re-links every managed file; this is one deserialize and one dispatch. `deserializeLoadOrder({ api })` is safe because the whole chain (`generateProps`, `ensureLOFile`) only ever reads `context.api`.

## [2026-07-29]

- Changed: scaffold version raised from 0.1.0 to 1.0.0 in `info.json`, the `CHANGELOG.md` entry, the `index.js` header block, and the version marker `.txt` filename. Extensions created from this template now start at 1.0.0.

## [2026-07-28]

React/load-order audit, perf and polish pass (F12-F18), ported from game-subnautica2 0.5.3 (live-tested there first).

- Added: three shared hooks at the top of the React block - `useInjectStyleOnce(styleId, css)`, `useDismissOnOutside(onClose)` and `useClampedMenuPosition(x, y)` - plus the `LO_INDEX_FOCUS_CSS` / `LO_ROW_HIDDEN_CSS` / `LO_CTX_MENU_CSS` constants. They replace 8 inline style-injection blocks over 4 style ids, 3 copies of the context-menu dismiss effects and 3 copies of `clampRef`. The context menus and row renderers themselves are deliberately left triplicated: a template is a copy-paste artifact, so consolidation stays inside the one file.
- Fixed: the lock icon on a load order row no longer selects the row. The lock `div` called `onClick: onLock` bare, so the click bubbled to the row's `onSelect`. Back-ported from `game-warhammer40kdarktide`, which already had the guard.
- Changed: mod enable/disable on the load order surfaces now calls `actions.setModsEnabled(api, profileId, modIds, enable, { allowAutoDeploy: true })` instead of hand-rolling `util.batchDispatch` + a custom deployment notification. Six sites: both multi-select menu handlers, both single-item menu handlers, the pak row's mod toggle and the LogicMods row's Disable button. The helper diffs `willChange` first, runs inside `api.withPrePost('enable-mods')` and emits `mods-enabled`, all of which the manual path skipped, so other extensions never saw the change. `allowAutoDeploy: true` does not force a deploy - core auto-deploys only when the user's `settings.automation.deploy` is on, and otherwise dispatches `setDeploymentNecessary`, which raises Vortex's own "Deployment Required" banner in place of the extension's custom one.
- Changed: `Ue4ssItemRenderer` stats the conventional config locations instead of running `util.walk` over its mod folder. The walk ran per row on every page open and profile switch, and its `found` flag did not stop it early. It now stats `UE4SS_CONFIG_FILES` plus `<id>.txt|.ini|.json` in the mod folder, its `Scripts` folder and its `dlls` folder - 18 stats, no directory reads. Trade-off: a config file kept below some other subfolder no longer surfaces a Configure button.
- Changed: `LoadOrderItemRenderer` reads `item.position` and `item.lockedEntriesCount`, which FBLO already precomputes and memoises per row, falling back to the old whole-order scans. Rows no longer all re-render on any load order change.
- Changed: the UE4SS row uses the react-bootstrap `Checkbox` (already destructured, previously unused) rather than a raw `<input type="checkbox">`, matching the other rows.
- Removed: the UE4SS and LogicMods pages no longer register their own click/contextmenu dismiss listeners. Each menu now owns its dismissal through `useDismissOnOutside`, so the LogicMods menu is no longer dismissed twice and the UE4SS menu no longer depends on its page for it.

## [2026-07-27]

React/load-order audit fix set, ported from game-subnautica2 0.5.2 (live-tested there first).

- Fixed: `serializeUe4ss` could truncate `mods.txt`. The splice used `lines.slice(0, bpIdx + 1)` and `lines.slice(kbIdx)` unguarded, so a missing `Keybinds` line (`kbIdx === -1`) reduced the tail to the final line and a missing `BPModLoaderMod` line dropped the header. Replaced with `headEnd = bpIdx >= 0 ? bpIdx + 1 : 0` and `tailStart = kbIdx >= headEnd ? kbIdx : lines.length`, so a missing marker degrades to rebuilding the band. Note: `lines.length` is the wrong `headEnd` fallback - the head would then swallow the previously written order and the mapped order would be appended after it, duplicating the whole block on every write.
- Fixed: the load order band no longer wipes stock lines. Upstream `mods.txt` keeps `jsbLuaProfilerMod : 0` and the `; Built-in keybinds, do not move up!` comment between the two markers, and both were overwritten on every serialize. The band is now re-emitted through a whitelist: comments and `UE4SS_NATIVE_MODS` lines survive, everything else is treated as load-order-owned. A blacklist ("keep anything not in the current order") was rejected because it preserves the line of a removed mod forever, and each stale line is a live UE4SS load instruction for a folder that no longer exists.
- Changed: `UE4SS_NATIVE_MODS` now lists all 11 folders RE-UE4SS ships. `ActorDumperMod` and `jsbLuaProfilerMod` were missing, so ActorDumperMod got both a stock `: 0` line and an extension-written `: 1` line, and jsbLuaProfilerMod's stock disabled line was wiped and re-added enabled. Side effect: any load order entry persisted for those two folders is dropped on the next deserialize, and they no longer receive an `enabled.txt`.
- Fixed: locked entries no longer move. "Move to Top" built `[...locked, item, ...rest]`, which duplicated a locked `item` into the order, and "Move to Bottom" ignored locks entirely. Both single-item handlers now bail on a locked target, and multi-select "Move to Bottom" counts locked entries into `rest` - filtering them out of the selection alone would drop them from the order completely.
- Fixed: the filter box on the UE4SS and LogicMods pages threw a TypeError on the first keystroke after a collection install. Collection data carries no `name` until the first deserialize, so the pages now filter on `(e.name ?? e.id)` and the row renderers display `item.name ?? item.id`.
- Fixed: `deserializeUe4ss` / `deserializeLogicMods` on page mount had no `.catch`, so opening a page with the mods folder unreadable (UE4SS not installed) produced an unhandled rejection. Both now log a warning instead.
- Fixed: locks on the LogicMods page were lost on every deploy. `makeEntry` dropped `locked`, and `deserializeLogicMods` rebuilds every entry on each `did-deploy` and profile switch. It now takes the persisted entry as `prev` and carries the flag across.
- Fixed: shift-select on the Pak page spanned rows hidden by the status filter, because `allIds` came from the full order. It is now built from the status-filtered order, memoized in the renderer (`React.useMemo` keyed on the order, filter set and `modState`) - filtering per row would be O(n^2) over the load order.
- Fixed: the `enabled.txt` reconcile notification over-reported deletions. `fs.removeAsync` is rimraf and never reports a missing file, so the delete branch counted every folder; it now stats the marker first.

## [2026-07-25]

- Added: `mods-update` listener beside the existing `mod-update` one. The "Update all" button only emits `mods-update` (with local mod ids), so the mod-update load order guard never armed for batch updates. The listener resolves each local id to its `attributes.modId` before tracking it, since `remove-mod` looks tracking up by Nexus mod id.
- Changed: `updateModIds` is now a `Map` of Nexus mod id to `{ firstSeen, targetFileId }`, and `didDeploy` reconciles it per id instead of clearing it wholesale. Tracking for a mod is released only once a mod with that Nexus id, carrying the `fileId` being updated TO, is installed and enabled for the profile - or after `MAX_UPDATE_WAIT_MS` (5 minutes) if the update never lands. Previously a deploy firing part-way through a batch disarmed the guard for every mod still waiting to be reinstalled, and the UE4SS/LogicMods blocks further down the same handler then rewrote their order files with those mods missing.
- Note: the `fileId` comparison is what makes the reconciliation correct. A plain "installed and enabled" check cannot tell the new version from the one being replaced, since a mod whose update has not started yet is also still installed and enabled - so it would release tracking for the rest of the batch on the first deploy. `mod-update` supplies the target fileId as its third argument; the `mods-update` path reads `attributes.newestFileId` from state. When the target is unknown (non-Nexus mod, or no update chain) the check falls back to "installed and enabled".

- Added: Mod-update load order guard, ported from game-subnautica2 0.4.1. Updating a mod no longer unchecks it or moves it in the load order (Pak, UE4SS, LogicMods), including on profiles other than the one you're using. Tracks in-flight updates via the `mod-update`/`remove-mod`/`will-install-mod` events and pauses load order read/write until deployment confirms the update settled.

## [2026-07-20]

- Added: `writeEngineVersion` toggle (default off). When enabled, `didDeploy` writes `ENGINE_VERSION` (`MajorVersion`/`MinorVersion`) into the `EngineVersionOverride` section of `UE4SS-settings.ini` whenever UE4SS is installed, using `vortex-parse-ini` (`IniParser`/`WinapiFormat`). Generalized from `game-witchfire` 0.4.1.

## [2026-07-12]

- Added: Status filtering on all load order pages (Enabled/Disabled, Locked/Unlocked, Unmanaged), ported from game-subnautica2 0.4.0. Pak Load Order page gets filter pills in the info panel (`StatusPills` + `usePakLOState` statusFilter state + `lo-row-hidden` row hiding with injected `:has()` CSS); UE4SS and LogicMods pages get a `LoadOrderStatusFilter` dropdown beside the search box. Shows a "matched / total" count while a filter is active. Shared `matchesStatus` predicate (AND across groups, OR within a group; text search ANDs on top).
- Added: `getModPageURL` and `getModStagingFolder` helpers; "Open Mod Page" and "Open Staging Folder" context-menu items on all load order pages (Vortex-managed entries only). UE4SS multi-select gets "Open Staging Folders (N)".
- Added: `setVortexModsEnabled` helper; "Disable Vortex Mod" / "Enable Vortex Mod" toggle on the UE4SS Load Order context menu (single + "Disable Vortex Mod (N)" multi).
- Changed: LogicMods context menu "Disable Mod" is now a two-way "Disable Vortex Mod" / "Enable Vortex Mod" toggle; Pak context menu "Disable Mod" renamed to "Disable Vortex Mod".
- Changed: Context menus on all load order pages aligned to the canonical section order, with the Vortex mod enable/disable section moved to the bottom of each menu.

## [2026-07-01]

- Changelog tracking started for this template.
