# template-unitymelonloaderbepinex-hybrid Changelog

## [2026-12-19]

- Fixed: `testMelon` recognises MelonLoader 0.7.4 and newer, whose proxy dll changed from `version.dll` to `winhttp.dll`. `MELON_DLL_FILE` is now the array `MELON_DLL_FILES = ["winhttp.dll", "version.dll"]`, matched case-insensitively, so older and custom builds that still ship `version.dll` keep working. The BepInEx installer is unaffected: it also needs a `BepInEx` folder, and the MelonLoader installer needs a `MelonLoader` folder.

## [2026-11-23]

- Changed: `PARAMETERS` is an empty list when `PARAMETERS_STRING` is empty, so a blank argument is never passed, and the game object always sets `parameters: PARAMETERS`. Setting `PARAMETERS_STRING` is now the only step needed to add launch arguments.
- Fixed: the Steam branch of `requiresLauncher` sends `addInfo: { appId: STEAMAPP_ID, parameters: PARAMETERS }`. A Steam launch passes only these parameters, not the game's own, so launch arguments were dropped.
- Added: the Epic and Xbox branches of `requiresLauncher` pass `PARAMETERS` too (Epic in `addInfo.parameters`, Xbox after the `{ appExecName }` object, which must stay first). Vortex ignores them on these stores for now; they take effect once Vortex supports launch arguments there.
- Changed: the alt-executable launch tool gets an empty `parameters` list instead of `[""]`.

## [2026-11-11]

- Fixed: bundled `downloader.js` - a download whose target file cannot be opened (a file the running game holds, a missing folder) no longer throws an uncaught error and leaves the install hanging; a download that fails part-way no longer replaces a working file or empties a managed requirement's folder; a pinned requirement is checked for its pinned version without needing `resolveVersion`; a loose direct copy works from a Nexus page; the update notification id is scoped to the game, so hiding it for one game no longer hides it for others.
- Changed: bundled `bepinexbe_downloader.js` - an install the user cancels is no longer reported as a failure, and a real failure no longer offers a report to the Vortex team.

## [2026-11-08]

- Added: the `changelog` and `readme` patterns in `IGNORE_CONFLICTS` and `IGNORE_DEPLOY` also match a hyphen, underscore or space between the words (`READ_ME.txt`, `Change Log.md`), written as `change?([-_ ])log` and `read?([-_ ])me`.
- Fixed: the `changelog*`, `readme*` and `license*` globs in `IGNORE_CONFLICTS` and `IGNORE_DEPLOY` also matched mod files that only begin with those names (`License_Plates.dds`), which `IGNORE_DEPLOY` then skipped silently. Each is now a pair: `name!(*.*)` for files with no extension and `name*.{txt,md,rtf,pdf,html,htm}` for documents.

## [2026-11-01]

- Changed: removed `manifest.json` and `icon.png` from `IGNORE_CONFLICTS` and `IGNORE_DEPLOY`, so they are no longer skipped during deployment and conflict checks. The plugin installer still drops Thunderstore package metadata through `PACKAGE_META_FILES`. Applied to every game on this template.
- Fixed: restored both to `IGNORE_CONFLICTS`, because mods that do not wrap their files (no-dll packages through the fallback installer, metadata inside a `plugins/` or `Mods/` folder) showed conflicts on them. `IGNORE_DEPLOY` still leaves them out, so those copies deploy. Applied to every game on this template.

## [2026-10-23]

- Added: `hasTextureReplacer` toggle (default off) for games with a Texture Replacer BepInEx plugin that loads `.png` textures from `BepInEx/plugins/TextureReplacer`. When on, it registers a "Texture Replacer Textures" mod type (`TEXTURES_ID`) deploying to that folder, adds the folder to the setup write check, and registers an installer at priority 35 for archives holding a `.png` whose file name starts with `TEXTURES_STRING` (placeholder `"XXX"`, never matches until set) and no `.dll`. The installer anchors on the shallowest matching texture, so textures sorted into subfolders keep them and outer wrapper folders are dropped. First used by `game-storyofseasonsgrandbazaar` (prefix `tex_`).

## [2026-10-20]

- Fixed: the save installer gave save mods the assets mod type, so they deployed to the Unity data folder instead of the save folder. With `enableSaveInstaller` on, a "Save" mod type (`SAVE_ID`, priority 64) is now registered and the installer uses it. It deploys to `SAVE_PATH`, read when Vortex asks for the folder, so the Xbox save location applies once the Xbox build is detected. Added `SAVE_NAME`.

## [2026-10-19]

- Changed: for a Mono game with two executables whose data folders are named differently (`GAME_STRING` and `GAME_STRING_ALT` differ), `requiredFiles` is `UnityPlayer.dll` in the game root instead of the `Assembly-CSharp.dll` inside one build's data folder. Only a root file is common to both builds. An IL2CPP game with two executables still requires the game assembly.

## [2026-10-17]

- Added: a `modId` field to `info.json`, directly after `gameId`, set to the `"XXX"` placeholder. `release_extension.py` replaces it with the mod id at the end of the extension's `EXTENSION_URL` when the extension is released, so a finished extension carries a number, not a string.

## [2026-10-16]

- Added: a `gameId` field to `info.json`, directly after `id`, set to the `"XXX"` placeholder that `new_extension.py` replaces with the numeric Nexus Mods game id of the game's Nexus domain (for example `1303` for `stardewvalley`). In a finished extension it is a number, not a string.

## [2026-10-11]

- Fixed: the two custom-loader mod types showed each other's display names (`CUSTOMLOADER_MOD_ID` was registered with `CUSTOMLOADER_PLUGIN_NAME` and the plugin type with `CUSTOMLOADER_MOD_NAME`). Each now carries its own.
- Fixed: the installers cut each destination with `indexOf(...)`, which finds the FIRST occurrence of the marker's name in the path, so a wrapper folder whose name ends in the folder name (`Myplugins/plugins/x.dll`, `MyMelonLoader/MelonLoader/...`, `MyXXX_Data/XXX_Data/...`) kept part of the wrapper in the destination. The BepInEx, MelonLoader, custom loader, BepInExConfigManager, MelonPreferencesManager, assembly, root, assets, save and plugin installers (the loose-file cut and the four plugins/patchers/Mods/Plugins folder branches) now use `lastIndexOf`. The custom mod data file installer cut at the first occurrence of the file's base name (which could sit inside the wrapper's name); it now cuts at the data file itself.
- Fixed: the "custom loader installed" decision in `deconflictModLoaders` and after a purge used the installer's marker file, so a mod-based custom loader (no installer) was never removed when another loader was kept and the user was told to run an installer it does not have. Both now ask `isCustomInstalled` (the mod, or the marker file for a loader with an installer). A new `hasCustomMarker` is the plain file check; `checkCustomInstalled` (which also shows the reminder) now only runs after a deploy for a loader with an installer, and files are still only removed on a purge when the marker file exists.
- Fixed: the "Download Latest MelonLoader" toolbar button always fetched the upstream release, even for a MelonLoader fork hosted on the game's Nexus page. It now downloads from the Nexus page when `melonFromNexus` is on.
- Fixed: `ALT_VERSION` shared the Xbox build's label (`"xbox"`), so an Epic/GOG/demo build with its own executable was taken for the Xbox build, looked for `appxmanifest.xml` and reported `0.0.0` without trying the store, hash or executable sources. The default is now `"alt"`, and the root installer's data-folder rename covers both the alt label and the Xbox build.
- Fixed: the "report this error" check in `runCustom` listed `"EACCESS"`, a code Node never raises, so an access-denied failure to start the custom loader's installer was never offered for reporting. It now lists `"EACCES"` (both failure routes).
- Fixed: dismissing a "Wrong Mod Loader" or "Mixed Mod Detected" dialog without pressing Ok let the install go ahead even with `preventPluginInstall` on. The install is now cancelled for every kind of refusal whichever way the dialog is closed.
- Fixed: the `.NET` check for MelonLoader showed its notice twice when the registry key returned no entries; it now returns after the first.
- Fixed: whether a BepInEx archive counted as a patcher, and a MelonLoader archive as a plugin, depended on which dll was read last. Any patcher (or plugin) dll now decides, whatever the read order.

## [2026-10-06]

- Added: an "Open Nexus Mods Page" button in the Mods toolbar that opens the game's mods page on Nexus Mods (`https://www.nexusmods.com/<GAME_ID>/mods`). It sits beside the PCGamingWiki and SteamDB buttons and only shows while this game is the active game.

## [2026-10-01]

- Changed: `IGNORE_DEPLOY` narrows `path.join("**", "manifest.json")`/`path.join("**", "icon.png")` to `path.join("*", ...)`. Vortex matches deploy-ignore patterns against `<mod folder>\<relative path>`, so `*` hits only a file at a mod's top level - Thunderstore metadata that an unwrapped install drops into the shared loader folder. A wrapped plugin's own `manifest.json` (`<mod>\<wrap>\manifest.json`) now deploys, which fixes MelonLoader skipping wrapped mods: `installPlugin` generates that manifest, but the `**` pattern kept it from ever deploying. `IGNORE_CONFLICTS` keeps `**` - conflict detection walks staging, where already-installed mods still carry the root files.
- Added: `PACKAGE_META_FILES` (`manifest.json`, `icon.png`). `installPlugin` drops archive-root copies of them on unwrapped installs (`BEPINEX_MOD_ID`/`MELON_MOD_ID`/unknown), so a root-layout Thunderstore package (`manifest.json`, `icon.png`, `plugins/x.dll`) no longer stages them into `BepInEx\`. Wrapped installs keep them in their own folder.

## [2026-09-30]

- Added: an `id` field as the first key of `info.json`, set to the `XXX` placeholder that `new_extension.py` replaces with the `GAME_ID`. Vortex uses `id` as the extension's stable identity (registered name, install folder and localization namespace) instead of deriving them from the folder or archive name.

## [2026-09-28]

- Added: a `license*` glob (`path.join("**", "license*")`) alongside the existing `changelog*`/`readme*` entries in `IGNORE_CONFLICTS`/`IGNORE_DEPLOY`, so LICENSE files are treated the same as README/CHANGELOG - never flagged as a mod conflict, never deployed into the game folder.

## [2026-09-27] (2)

- Changed: `resolveGameVersion` now resolves the real game build instead of the Unity player version stamped in the exe's `ProductVersion`, which barely changes across content patches and made curator/user "Game version mismatch" checks meaningless. New tiered chain, ported from the `game-prodeus` pilot (`ue-unity-game-version-soaring-creek` plan, live-tested OK): `hasVersionFile` stays tier 0 (extracted into `readVersionFile()`, now returns `undefined` on a read failure instead of `"0.0.0"` so the chain falls through); then Xbox appxmanifest (unchanged); then a new `exeHasGameVersion` toggle (default off) for games whose devs do stamp the real version into the exe; then store build metadata - Steam `appmanifest_<id>.acf` `buildid` (walking up from the game path to find `steamapps/common`), Epic launcher `.item` manifest `AppVersionString`, GOG registry `ver`; then an MD5-of-MD5s hash of `ASSEMBLY_FILES` (IL2CPP `GameAssembly.dll` or Mono `Assembly-CSharp.dll`+`Assembly-CSharp-firstpass.dll`, never the Unity exe stub), cached per sorted file mtimes so it is paid once per build rather than on every `mod-installed` health check; last resort falls through to the old exe `ProductVersion` read, then `"0.0.0"`. Never throws. Requires `crypto`, newly added to the require block (`winapi-bindings` was already present).
- Note: existing collection revisions were published against the old Unity-player-version values, so users will see a one-time "Game version mismatch" dialog on games ported to this resolver until the curator republishes.

## [2026-09-27]

- Fixed: `setGameVersion()`'s Xbox branch called `statCheckAsync(gamePath, EXEC_XBOX)` without `await` — a Promise is always truthy, so on any game with `hasXbox = true` the check always passed regardless of the actual install, misclassifying every non-Xbox install as Xbox and swapping `DATA_FOLDER`/`ASSETS_PATH`/`ASSEMBLY_PATH`/`SAVE_PATH` to the Xbox variants. The equivalent `multiExe`/`EXEC_ALT` check two lines below already awaited correctly. Found while debugging a `prodeus` version-resolver pilot that returned "0.0.0" on a real Steam install (`ue-unity-game-version-soaring-creek.md` W2).
- Changed: the deprecated `util.<ErrorClass>(...)` constructors (`UserCanceled`, `ProcessCanceled`, `DataInvalid`, and the rest of that family) are replaced with direct `new VortexError(message, { kind, ... })` construction, and `VortexError` is added to the `vortex-api` require. `util.toPromise((cb) => api.events.emit(..., cb))` is replaced with a plain `new Promise((resolve, reject) => ...)` whose event callback is `(err, result) => (err ? reject(err) : resolve(result))`. No behavior change.
- Changed: `downloader.js`'s requirement loop now checks `err?.data?.kind === "process-canceled"` instead of `err instanceof util.ProcessCanceled`. A plain `VortexError` is never `instanceof` the old subclass, so without this a skipped requirement (for example a GitHub rate limit) would surface as a "Failed to install" error instead of being logged and skipped.

## [2026-09-25]

- Changed: `util.opn(...)` (deprecated Bluebird-promise API) replaced with `window.api.shell.openUrl()`/`openFile()` (void, no promise) at every call site (`index.js`, `downloader.js`, `bepinexbe_downloader.js`), each wrapped in `try`/`catch` reporting failures via `showErrorNotification(..., { allowReport: false })` instead of the old silent `.catch(() => null)`.

## [2026-09-15]

- Fixed: `getRequirements()` pushed `BEPINEX_REQUIREMENTS`/`MELON_REQUIREMENTS` (GitHub-sourced) whenever the matching loader was installed, with no check for `bepinexFromNexus`/`melonFromNexus`. For a game whose loader is a Nexus-hosted fork - `bepinexFromNexus`/`melonFromNexus` true - the auto-update checker would have compared the installed Nexus build against the wrong upstream GitHub release. Now gated on those flags, matching the check `getBepinexBeRequirements()` already had. Found while porting `grimshire` (Wave 4 of `unity-loader-downloader-migration-amber-pinion`), the plan's first Nexus-sourced-loader game.

## [2026-09-14] (3)

- Fixed: `allowMelPrefMan` default reverted to `false`. MelonPreferencesManager itself throws errors in-game once MelonLoader loads it - not a download or install failure, the managed-mod mechanism is unaffected - so it is no longer offered by default until that is fixed.

## [2026-09-14] (2)

- Fixed: `BEP_BE_VER`/`BEP_BE_COMMIT` fallback bumped from build 785/`6abdba4` (2026-08-05) to the current builds.bepinex.dev newest build 788/`5b766a3` (2026-09-01). Propagated to every game carrying the constant except `mywintercar`, which keeps its hardcoded loader URLs frozen by the 2026-09-14 decision to drop it from the downloader-migration plan.

## [2026-09-14]

- Fixed: the seven MelonLoader mod types (`MELON_MOD_ID`, `MELON_MODS_ID`, `MELON_PLUGINS_ID`, `MELON_CONFIG_ID`, `MELON_USERLIB_ID`, `MELONPREFMAN_ID`, `MELON_ID`) were still registered via `context.registerModType` on an XNA game, even though the matching `MELON_ID` installer and `MODTYPE_FOLDERS` were already gated on `!isXna`. They now live in an `if (!isXna) { spec.modTypes.push(...) }` block after the `spec` object instead of sitting unconditionally in the `modTypes` array literal, matching the `spec.modTypes.push()` pattern used elsewhere in the codebase for optional mod types.

## [2026-09-12]

- Added an "Open SteamDB Page" button next to "Open PCGamingWiki Page", opening the game's `https://steamdb.info/app/<STEAMAPP_ID>/` page.

## [2026-09-11]

- Fixed: installers scoped their file list to the mod root with `file.indexOf(rootPath) !== -1`, a substring test that silently dropped every extension-less file. `path.dirname()` returns `"."` when the mod file sits at the archive root, which collapses the test to "the path contains a dot", so asset bundles and other extension-less payloads never reached the staging folder; the same test also matched sibling folders that happen to share a name prefix. Each installer now derives `const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;` and filters with `file.startsWith(rootPrefix)`.
- Fixed: `installRoot` had its scoping filter removed entirely as a workaround for that bug, so it copied every file in the archive - including anything sitting outside the mod root - and only dropped directory entries. It now scopes to `rootPrefix` like the other installers, which keeps the extension-less files the workaround was protecting.

## [2026-09-08]

- Changed: retired the `fs-extra` dependency. The two `fsExtra.unlinkSync` calls that remove a stale deploy-file marker are now `fs.unlinkSync` (identical behaviour — `fs-extra` re-exports node's own), and `const fsExtra = require("fs-extra")` is gone. `fs-extra` is a Vortex-bundled module, not something an extension should import.
- Changed: MelonPreferencesManager installs as a managed mod instead of a loose file copied into the MelonLoader `Mods` folder. `MELONPREFMAN_REQUIREMENTS` uses `directCopyAsMod` with `MELONPREFMAN_ID`, so it gets a mod-list row with its version, an enable/disable toggle, ordinary conflict handling and a working Remove. `resolveVersion` moves to `resolveVersionByModVersion`. On the first update check after this change, a pre-existing loose `Mods\melonprefmanager.<build>.dll` and its `.version.json` marker are removed once and replaced by the managed copy - `directCopyPath` is kept, demoted to that legacy pointer, and `setup()` still reassigns it. A MelonPreferencesManager the user installed by hand as an archived mod is left untouched.
- Removed: the "Remove MelonPreferencesManager" toolbar button and `removeMelonPrefMan`. A managed mod has Vortex's own Remove; the hand-unlink deleted a deployed link and left the staging file to redeploy on the next deployment.
- Removed: `directCopyModType` from the requirement and `resolveVersionByDirectCopyMarker` from the module import. In managed-mod mode a mod of the requirement's own type would count as proof the file exists, so a hand-deleted loader would never be re-fetched; and there is no sidecar marker file to read a version from.
- Changed: `installPlugin` wraps a loose plugin in its own folder. A BepInEx plugin or patcher, or a MelonLoader Mod or Plugin, that arrives without a `plugins`/`patchers`/`mods` folder of its own is installed into a per-mod folder named after the plugin's subfolder in the archive, or after the DLL when it sits at the archive root. Two mods that each ship a `README.md`, an `icon.png` or a same-named dependency DLL no longer overwrite each other in the loader folder. An archive that already carries its loader folder is installed exactly as before. Both loaders read nested and flat alike.
- Added: a wrapped MelonLoader mod gets a generated `manifest.json` in its folder (`generatefile`), because MelonLoader silently skips a `Mods`/`Plugins` subfolder that has no manifest. An archive that already ships its own manifest keeps it. BepInEx wrappers get no manifest - nothing reads one there.
- Changed: the MelonPreferencesManager download prompt's "More" dialog no longer says the file is copied straight to the Mods folder rather than installed as a mod.

## [2026-09-06]

- Changed: migrated off the deprecated `vortex-api` `fs` wrapper onto native node `fs`. `fs` now means node's own module (`const fs = require("fs")`, plus `const fsp = fs.promises` for the async calls), and the vortex-api wrapper is still imported alongside it as `vfs`. Call sites move across 1:1 - `fs.statAsync` becomes `fsp.stat`, `fs.readdirAsync` becomes `fsp.readdir`, `fs.readFileAsync`/`fs.writeFileAsync` become `fsp.readFile`/`fsp.writeFile`, `fs.renameAsync` becomes `fsp.rename` - while the two that need options change shape: `fs.ensureDirSync(p)` becomes `fs.mkdirSync(p, { recursive: true })` and `fs.removeAsync(p)` becomes `fsp.rm(p, { recursive: true, force: true })`. `fs.copyAsync` becomes `fsp.cp` and always gains `recursive: true`, because native `cp` throws `ERR_FS_EISDIR` on a directory without it.
- Note: `ensureDirWritableAsync` stays on the wrapper as `vfs.ensureDirWritableAsync` - it has no native equivalent, and it is the call that creates a mod folder inside the game install and offers the elevation prompt when that folder is not writable. `vfs.unlinkAsync` is kept for the same reason where it appears. Everything else loses the wrapper's retry-and-elevate handling, which upstream deprecated deliberately; reach for `vfs.forcePerm` if a migrated write turns out to need it.
- Changed: the bundled `downloader.js` carries the same migration and stays byte-identical to `resources/downloader/downloader.js`.

## [2026-08-29]

- Added: `isXna` now gates every Unity-only path instead of only flipping three values. With `isXna` false nothing changes. With it true: MelonLoader's installer, its mod-type folders and its three toolbar buttons are not registered; the ASSETS mod type and installer are skipped, since `.assets`/`.resource`/`.ress` are Unity container formats; `ASSEMBLY_PATH`/`ASSEMBLY_FILES` point at the managed dll beside the executable rather than at a `Managed` folder; `BEPINEX_DLL_FILE` becomes `d3d11.dll`, because a .NET game has no Unity player to intercept and a game-specific fork hooks a DLL the game itself loads; the BepInEx 5 `BepInEx.dll` rename is skipped, since such a fork is BepInEx 6; the "Download Latest BepInEx BE" button is not registered, as no Bleeding Edge build applies; `getRequirements()` returns nothing, because a loader published on the game's own mod page has no release feed to check; and `downloadBepinex()` routes to the Nexus helper when a page is configured.
- Fixed: `MODTYPE_FOLDERS` no longer lists MelonLoader's folders on an XNA game, and `setup()` no longer adds `ASSEMBLY_PATH`/`ASSETS_PATH` to it there. That list is passed to `ensureDirWritable`, which creates each entry, so folders belonging to a loader the game cannot run were being created inside the game install on every launch.
- Fixed: the three Nexus download helpers sorted candidate files by `Number.parseInt(file.uploaded_time, 10)`, but that field is an ISO 8601 string, so every sort key evaluated to the year and the sort did nothing. They now use `uploaded_timestamp`, which is the numeric field.
- Added: `BEPINEX_NEXUS_PATTERN`, `MELON_NEXUS_PATTERN` and `CUSTOMLOADER_NEXUS_PATTERN`, all null by default. A loader page that publishes more than one main file - a Linux build, an installer, a server package - cannot be resolved by "newest main file" alone; setting a pattern selects the right archive by name.
- Changed: `allowBepCfgMan`, `allowMelPrefMan` and `allowMelonNexus` are now `let` and are forced off for an XNA game, since both in-game config editors ship Unity-only builds and MelonLoader has no build that can load such a game. The "Download BepInExConfigManager" button follows `allowBepCfgMan` rather than always being registered.
- Changed: the "Open Save Folder", "Open PCGamingWiki Page" and "Submit Bug Report" buttons are only registered once their placeholder has been filled in, rather than being offered with an `XXX` value behind them.
- Changed: an XNA game now resolves its loader from the Bleeding Edge builds. BepInEx 6 is the only line that ships `NET.Framework` and `NET.CoreCLR` builds, and 6.x has never had a stable release, so the 5.x GitHub releases - which are Unity Mono only - can never serve such a game. The `isXna` block pins `BEPINEX_BUILD` to `il2cpp`, which is this template's name for the Bleeding Edge route rather than a statement about the game's engine, and the comment says so.
- Added: `BEPINEX_BE_ARTIFACT` names which Bleeding Edge artifact a game takes, with the available runtimes listed beside it, and both the match pattern and the fallback URL are derived from it. A Unity game keeps `BepInEx-Unity.IL2CPP-win-<arch>`; an XNA game gets `BepInEx-NET.Framework-net452-win-x86` as a starting point and is told to change it to the target framework the game builds against.
- Added: `bepinexFromNexus` and `melonFromNexus`, replacing four copies of the same inline test. A loader served from the game's own Nexus page is a game-specific fork with no upstream feed, so it - not the engine - is what decides whether there is a release to resolve, a version to check, or a Bleeding Edge button to offer.

## [2026-08-28]

- Fixed: `downloader.js` searches Vortex's downloads for the game being managed only. Vortex keeps one flat list of downloads across every managed game, so a requirement whose archive has a common name - `Release.zip` is used by more than a dozen extensions - could match an archive downloaded for a different game and install it in place of the real requirement. The version check read the same list and could likewise report a version taken from another game's archive.

## [2026-08-21]

- Changed: `context.once()` now calls through the local `api` constant declared at the top of the block instead of repeating `context.api` on each call.

## [2026-08-17]

- Changed: the BepInEx mono requirement tracks its release version instead of the GitHub asset upload time. `trackByAssetDate` is gone and `resolveVersion` now uses `resolveVersionByModVersion`, so the mod list shows `5.4.23-5` rather than a timestamp. This is possible because `downloader.js` maps a fourth version segment onto a prerelease identifier — the reason the requirement was on asset-date is fixed at the module level. Asset selection is unchanged; the version comes from the release tag. An install made under the old behaviour reports one update, which the update re-stamps.

## [2026-08-11]

- Added: MelonLoader nightly builds are version-checked like every other requirement. `MELON_NIGHTLY_REQUIREMENTS` uses the new nightly mode in `downloader.js`, which reads the newest successful `alpha-development` CI run from the GitHub Actions API and compares builds by run number. `useMelonNightly` now selects between the two requirement arrays; the stable-release path is unchanged while the toggle is off.
- Added: a "Remove MelonPreferencesManager" toolbar button, beside the existing download button and gated on `allowMelPrefMan` the same way. MelonPreferencesManager is direct-copied rather than installed as a mod, so it has no mod-list row and no Remove button; this deletes the `.dll` and its `.version.json` marker together. A file that is already gone is not treated as an error.
- Changed: nightly builds install through `downloader.js` and so now show "MelonLoader" in the mod list instead of `MelonLoader.Windows.x64.CI.Release.zip`.
- Removed: `downloadMelonNightly` and `MELON_URL_ERR`. The module handles the nightly path now, so the hand-rolled download and its fallback error page are gone. `MELON_URL_NIGHTLY` is kept as the requirement's `nightlyUrl`.

## [2026-08-10]

- Added: `downloader.js` and `bepinexbe_downloader.js` are now bundled with the template, and every mod-loader requirement is version-checked instead of being fetched from a hardcoded URL. MelonLoader, BepInEx mono and BepInExConfigManager are `downloader.js` requirements; MelonPreferencesManager uses its direct-copy mode because the release is a naked `.dll`; IL2CPP BepInEx resolves the newest Bleeding Edge build from `builds.bepinex.dev`. `BEP_BE_VER`/`BEP_BE_COMMIT` are now only the fallback used when that index page is unreachable.
- Added: `getRequirements(api)` returns the requirements belonging to the loader that is currently installed, and never both loaders at once. `getBepinexBeRequirements(api)` does the same for the Bleeding Edge requirement, which the separate module owns. A `check-mods-version` handler in `context.once()` runs both.
- Added: `setup()` reassigns `MELONPREFMAN_REQUIREMENTS[0].directCopyPath` after `GAME_PATH` is known. The array is built at module load, when `GAME_PATH` is still empty, so without this the destination path never resolves.
- Changed: `downloadBepinex`, `downloadMelon`, `downloadBepCfgMan` and `downloadMelonPrefMan` now delegate to the modules. The function names are unchanged, so `chooseModLoader`, `deconflictModLoaders`, the notification actions and the toolbar buttons all still work. Requirements installed this way show their readable name in the mod list instead of the archive file name.
- Changed: the MelonLoader nightly build moved into its own `downloadMelonNightly` function. `useMelonNightly` still selects it, unchanged — nightly builds are CI artifacts rather than GitHub releases, so the module cannot reach them.
- Changed: the "Download BepInExConfigManager" and "Download Latest BepInEx BE" toolbar buttons install directly instead of opening a browser and asking the user to pick the right file. Both now resolve the newest release themselves, so the "(Browse)" step and the wrong-file rejection it needed are gone. "Download MelonPreferencesManager" and "Download Latest MelonLoader" already install directly.
- Changed: `BEPCFGMAN_VARIANT` replaces the paired `if (BEPINEX_BUILD === 'mono')` reassignments for the ConfigurationManager archive name.
- Removed: `downloadBepinexManual` and `downloadBepCfgManManual`, the two browse-for-download functions the buttons above used to call.
- Removed: `BEPINEX_ZIP`, `MELON_URL`, `BEPCFGMAN_URL_DIRECT`, `MELONPREFMAN_URL`, `MELONPREFMAN_URL_ERR`, `BEPINEX_URL_ERR`, `BEPINEX_ARCHIVE_NAME`, `BEPCFGMAN_URL_MAIN` and `BEPCFGMAN_URL_ERR`, all superseded by the requirement definitions or orphaned with the browse functions. `BEPINEX_URL` is kept as the Bleeding Edge fallback URL.
- Changed: `hasXbox` is now derived from the active discovery IDs. It is declared with `let` and initialised to `false`, followed by `if (DISCOVERY_IDS_ACTIVE.includes(XBOXAPP_ID)) hasXbox = true;`, so adding the Xbox app ID to `DISCOVERY_IDS_ACTIVE` is enough to switch on the Xbox version logic. Setting the initialiser to `true` still forces it on for games that need it without an Xbox ID in the list.

## [2026-07-29]

- Changed: scaffold version raised from 0.1.0 to 1.0.0 in `info.json`, the `CHANGELOG.md` entry, the `index.js` header block, and the version marker `.txt` filename. Extensions created from this template now start at 1.0.0.

## [2026-07-01]

- Changelog tracking started for this template.
