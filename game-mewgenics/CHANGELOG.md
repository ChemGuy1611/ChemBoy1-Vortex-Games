# Changelog

## Planned Improvements (Not Yet Released)

- Fixed: Launching from Vortex no longer makes the game start twice through Steam. The first copy crashed, and could leave Vortex showing "Can't deploy while the game or a tool is running" after the game was closed.
- Fixed: DLL mods that install into their own folder inside "mods" (for example Quick Cleanup) are now loaded by Mewjector without needing Mewtator. Only mods enabled in the load order are loaded, in load order.

## [1.1.2] - 2026-11-23

- Fixed: Mod files whose names only begin with LICENSE (for example, License_Plates.dds) are no longer skipped during deployment.
- Changed: Updated the extension's info.json to the latest Vortex format.

## [1.1.1] - 2026-11-04

- Changed: Browse pages no longer open ads and other pop-ups in your web browser. A blocked page shows a notification with an "Open" button instead.

## [1.1.0] - 2026-11-03

- Changed: Replaced the "Browse Thunderstore" page with a "Browse ModWorkshop" page, where the game's mods are, and added an "Open ModWorkshop Page" button.

## [1.0.2] - 2026-10-25

- Added the Nexus mod ID to the extension info.

## [1.0.1] - 2026-10-16

- Added the game's Nexus Mods ID to the extension's info file.

## [1.0.0] - 2026-10-12

- The various "Open X Folder"/"Open X Page" buttons now show an error message if the folder or page can't be opened, instead of failing silently.
- Fixed: Mods packaged inside an outer folder whose name contains the name of the mod's own folder or file (for example "MyData" for "Data") now install into the right place.

## [0.4.0] - 2026-09-20

- Added: "Browse Thunderstore" page, which opens the Mewgenics Thunderstore site inside Vortex. Downloads started from it are installed, enabled, and named automatically, and any mods they depend on can be installed with them.
- Added: Update notifications for mods installed from the Thunderstore page.

## [0.3.5] - 2026-09-18

- Fixed: Mod files with no file extension were skipped during installation
- Added an "Open SteamDB Page" button next to the PCGamingWiki one.
- Fixed: A mod with no subfolder in its archive could get a garbled name in the load order after Nexus changed its download archive filenames.

## [0.3.4] - 2026-09-06

- Fixed: Locked load order entries could be moved out of position when using "Move to Top", "Move to Bottom" or the position number box on another entry. Locked entries now keep their place.
- Fixed: The load order position number box now accepts low numbers even when a locked entry is further down the list.

## [0.3.3] - 2026-09-04

- Added: Right-click menu on the load order: enable or disable an entry, lock or unlock it, move it to the top or bottom, and open its mod folder, staging folder or mod page. Works on one entry or several at once.
- Added: Lock button on each load order row, plus ctrl/shift multi-select.
- Added: Load order filter by status (enabled, disabled, locked, unlocked, unmanaged) with a matched/total count.
- Added: Load order entries for mods Vortex does not manage are now marked "Not managed by Vortex".
- Fixed: A locked load order entry no longer unlocks itself after deploying or reopening the load order page.
- Fixed: Opening the load order on a fresh install could fail with a "Vortex tried to access modlist.txt but it doesn't exist" error. The file is now created if it is missing.

## [0.3.2] - 2026-07-29

- Fixed: The load order could disappear after deploying while a mod update was in progress, and only came back after deploying a second time.
- Added: A message now appears if you change the load order while a mod update is still finishing, so it is clear the change was not applied and needs to be made again.
- Fixed: After a mod update finished, the load order page could keep showing out-of-date information until another deployment was run.

## [0.3.1] - 2026-07-25

- Fixed: Using "Update all" to update several mods at once could move them in the load order or uncheck them.

## [0.3.0] - 2026-07-22

- Fixed: Updating a mod could uncheck it or move it in the load order, especially on profiles other than the one you were using.

## [0.2.0] - 2026-04-22

- Improved: Load Order rendering using React - show mod image thumbnails
- Fixed: Properly assign mod attribute at install for Load Order

## [0.1.3] - 2026-03-25

- Added: Mewjector support

## [0.1.2] - 2026-03-25

- Added: Mewjector support
- Added: Level Editor support (launch tool)

## [0.1.1] - 2026-02-19

- Added: SaveEditor support (installer and launch tool)
- Fixed: Mod order instructions now clarify that mods higher up take priority over mods lower
- Removed: Unnecessary mod count launch parameter

## [0.1.0] - 2026-02-13

- Inital Release
