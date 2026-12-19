# unitymelonloaderbepinex-hybrid suite Changelog

Covers `template-unitymelonloaderbepinex-hybrid`. Suite file: `tests/templates/unitymelonloaderbepinex-hybrid.test.js`.

## [2026-12-19]

- Added: a MelonLoader archive with a `winhttp.dll` proxy (0.7.4 and newer) is matched by the MelonLoader installer and installs at the game folder root, following the template's `MELON_DLL_FILES` change of this date. The existing `version.dll` cases stay, covering older and custom builds.

## [2026-11-23]

- Changed: the `requiresLauncher` assertions expect the Steam result to carry `addInfo: { appId, parameters: [] }` and the Epic result `parameters: []`, matching the template's change of this date. The Xbox result is unchanged, because an empty `PARAMETERS` adds nothing after the `{ appExecName }` object.
- Changed: the alt launch tool test expects `parameters` to be `[]` instead of `[""]`.

## [2026-11-11]

- Changed: the Bleeding Edge "cannot download" test expects the failure notification to carry `allowReport: false`. `bepinexbe_downloader.js` now passes it, so a download failure no longer offers a report to the Vortex team; the test had pinned the old two-argument call.

## [2026-11-08]

- Changed: the ignore list expectations follow the template's `change?([-_ ])log` and `read?([-_ ])me` patterns (see the template's changelog entry of this date).
- Changed: the ignore list expectations follow the template replacing the `changelog*`, `readme*` and `license*` globs with document-only pairs (see the template's changelog entry of this date).

## [2026-11-01]

- Changed: the ignore list test follows the template dropping `manifest.json` and `icon.png` from `IGNORE_CONFLICTS` and `IGNORE_DEPLOY` (see the template's changelog entry of this date).
- Changed: the same test follows the template restoring both to `IGNORE_CONFLICTS`.

## [2026-10-23]

- Added: tests for the new `hasTextureReplacer` toggle (see the template's changelog entry of this date): registration (mod type at 44 with its name, installer at 35, both absent with the toggle off) and routing (prefixed `.png` in any case, unprefixed `.png`, wrong extension, an archive with a `.dll`); the placeholder prefix never matching; install output anchored on the shallowest texture with a subfolder listed first, and a full `BepInEx/plugins/TextureReplacer` path flattened to the folder's root; setup creating the `TextureReplacer` folder only with the toggle on. Suite is now 473 tests.

## [2026-10-20]

- Changed: the template's save installer now sets the new save mod type (see its changelog entry of this date). The three save install-output tests expect `XXX-save` instead of `XXX-assets`; the one titled "installs a save file as an assets mod, since there is no save mod type" is renamed "installs a save file as a save mod".
- Added: the save registration test also checks the save mod type (priority 64, after assets, named "Save") and that it is absent with the toggle off. A new save-folder test checks its folder (LocalLow for a Steam build, the Xbox location once the Xbox build is detected), its game check and that its test never claims a mod. Suite is now 468 tests.

## [2026-10-19]

- Changed: the Mono game with two executables test expects `UnityPlayer.dll` as the required file instead of the managed assembly. The template switched to the root file (see its changelog entry of this date) because the two builds name their data folders differently; the suite had not followed and was the one red test in `npm test`.

## [2026-10-11]

- Changed: the template fixes listed in its changelog entry of this date. The `known gap` tests for the swapped custom-loader names, the wrapper-name cuts (root, MelonLoader, BepInExConfigManager, custom mod data file, plugins folder), the deconflict and purge custom-loader checks, the MelonLoader button, the alt build version and `EACCESS` now assert the fixed result and lost their `known gap:` prefix. The test that pinned "a dismissed dialog lets the install go ahead" asserts the install is cancelled.
- Added: a loop over the four folder branches of the plugin sorter (plugins, patchers, Mods, Plugins) in a wrapper named like the folder; a custom mod data file named like its wrapper folder; every kind of refusal (BepInEx beside MelonLoader, the reverse, a mixed archive, a custom plugin beside BepInEx, a BepInEx plugin beside the custom loader) cancelled when the dialog answers Cancel or Close, and still going ahead with `preventPluginInstall` off; a second MelonLoader button test (a forced download when MelonLoader is already installed); the alt build keeping the manifest path only when the Xbox helper is present; the `.NET` notice shown exactly once; and a plugin and a patcher (or a Melon mod and plugin) in one archive sorted the same way whichever dll is read last, by delaying each file in turn. Suite is now 457 tests.
- Added: a table test over the installers that flatten to a marker file (BepInEx, MelonPreferencesManager, game assembly, assets, custom mod data file, custom loader file and installer, save), a loose plugin, and a custom loader mods folder: a parent folder named after the marker's whole file name must not stay in any destination. Found by reverting each fixed cut one at a time (9 of 12 hybrid sites were unguarded). Suite is now 467 tests.
- Added: red proof. 19 of the new and flipped tests fail against the template as it was at the last commit and pass with the fixes.

## [2026-10-10]

- Added: the suite, 450 tests. Both bundled downloader modules are faked for most tests (`downloader.js`, `bepinexbe_downloader.js`), and a slow variant of the fake shows whether a caller waits for a download. Covers registration and the priority ladder (the fourteen spec mod types, assembly and assets, the installers, the twelve toolbar actions, the three event handlers); the game definition (mod type folders, executable choice between base, Xbox helper and second executable, launcher per store); the toggles (`isXna`, Mono versus IL2CPP, `hasCustomMods`, `hasCustomLoader`, `customLoaderInstaller`, the save installer, no fallback, a loader served from the game's Nexus page), including loads with other toggle values that also run the contract checks; routing and FOMOD handling for every installer, with and without the optional ones; install output for every installer, with and without a wrapper folder, and the root installer against a real temporary staging folder for a build with its own data folder; the plugin sorter against real dll contents (BepInEx plugins and patchers, MelonLoader mods and plugins with the generated manifest, unknown dlls, the folder name a loose plugin is wrapped in, every refusal dialog and the cancellation it raises, the custom loader branches); the fallback and unknown-dll notices and their buttons; the loader choice dialog and each download it starts; the conflict dialog and each removal it starts; `setup` (folders created, optional notices, the .NET check, the preferences manager path reassigned); the version checks and every requirement set; the deploy and purge handlers; the tiered game version (version file, Xbox manifest, executable, Steam, Epic, GOG, hash with its cache); the save folder; the toolbar and download buttons; the three loaders served from a Nexus page; the custom loader's installer reminder and launch; and the bundled `bepinexbe_downloader.js` as the real module, offline, against a fake builds.bepinex.dev index page, including the template's own Bleeding Edge requirement.
- Added: mutation check. The first pass broke the template's `index.js` 1485 ways (operators, literals, strings, `await`s) and 1185 of the 1480 valid breaks turned the suite red. About 100 of the 295 survivors were real gaps and are now covered (FOMOD guards per installer, unwrapped installs, exact dialog wording and cancellation errors, downloads and removals that must be awaited, the custom loader branches, the base-executable version path). A second pass over the survivors killed 224 more. About 60 of the 78 that remain are dead or unobservable: unused constants and scaffold placeholders, the unused `getSavePath`, `void 0` written as `void 1`, `getDiscoveryPath`'s null checks (the value is always an object), error text a catch swallows, radix 11 for epoch digits, an unused indicator-file name. The ten that were real gaps were closed after that pass and have not had a third mutation pass.
- Added: `known gap` tests for template defects, each of which turns red when the template is fixed: the two custom loader mod types carry each other's display names; with a mod-based custom loader, conflict resolution never removes the custom loader and a purge tells the user to run an installer it does not have; the Download Latest MelonLoader button fetches the upstream release even for a fork served from the game's Nexus page; a build with its own executable reports game version `0.0.0`, because the alternative build is marked with the same string as the Xbox build; a destination cut at the first occurrence of the folder name keeps a wrapper whose name ends in that name, for the root, MelonLoader, config manager, custom data and plugins folder installers; and `"EACCESS"` instead of `"EACCES"` in the custom loader installer launch.
- Note: `resources/templates/TEMPLATE_UNITYMELONLOADERBEPINEX_HYBRID.md` is corrected. It listed a Remove MelonPreferencesManager button and an Open Config Folder button that the template does not have, and put the custom loader installer behind `customLoaderInstaller` instead of `hasCustomLoader`. It now also says which buttons need a placeholder filled in and what `isXna` drops (the Bleeding Edge button stays).
- Note: the placeholder Xbox id equals the placeholder Steam id, which switches the Xbox logic on by default; a suite that wants it off sets a different `XBOXAPP_ID`.
