# Changelog

## [1.1.9] - 2026-12-19

- Fixed: MelonLoader 0.7.4 and newer is now recognized and installed correctly.

## [1.1.8] - 2026-11-23

- Fixed: Mod files whose names only begin with README, CHANGELOG, or LICENSE (for example, License_Plates.dds) are no longer skipped during deployment.
- Added: README and CHANGELOG files spelled with a hyphen, underscore, or space (for example, READ_ME.txt or Change Log.md) are now excluded from mod conflict detection and deployment.
- Changed: Updated the extension's info.json to the latest Vortex format.

## [1.1.7] - 2026-11-04

- Changed: Browse pages no longer open ads and other pop-ups in your web browser. A blocked page shows a notification with an "Open" button instead.

## [1.1.6] - 2026-11-01

- Fixed: manifest.json and icon.png files no longer cause mod conflicts.

## [1.1.5] - 2026-10-25

- Added the Nexus mod ID to the extension info.

## [1.1.4] - 2026-10-16

- Added the game's Nexus Mods ID to the extension's info file.

## [1.1.3] - 2026-10-12

- Fixed: Mods packaged inside an outer folder whose name ends with the name of a mod loader or plugin folder (for example "Myplugins" for "plugins") now install into the right place instead of keeping part of the outer folder's name.
- Fixed: Closing the "Wrong Mod Loader" or "Mixed Mod Detected" warning without pressing Ok now cancels the install instead of installing the mod anyway.
- Fixed: A mod archive is now recognised as a BepInEx patcher or a MelonLoader plugin whichever of its files is read last.
- Fixed: The missing .NET runtime warning for MelonLoader is no longer shown twice.

## [1.1.2] - 2026-10-01

- Thunderstore package files (manifest.json, icon.png) from newly installed mods are no longer copied into the shared mod loader folder, where they collided between mods.

## [1.1.1] - 2026-09-27

- Game version now shows the real game build instead of the Unity engine version.
- The various "Open X Folder"/"Open X Page" buttons now show an error message if the folder or page can't be opened, instead of failing silently.

## [1.1.0] - 2026-09-20

- Added: "Browse Thunderstore" page, which opens the Megabonk Thunderstore site inside Vortex. Downloads started from it are installed, enabled, and named automatically, and any mods they depend on can be installed with them.
- Added: Update notifications for mods installed from the Thunderstore page.

## [1.0.2] - 2026-09-14

- Added an "Open SteamDB Page" button next to the PCGamingWiki one.
- Fixed: MelonPreferencesManager was causing errors in-game, so it is no longer offered

## [1.0.1] - 2026-09-12

- Fixed: A required mod loader or tool is no longer mistaken for an unrelated Nexus mod that shares the same file, which could show the wrong mod details or offer a bogus update for it
- Fixed: Downloads fetched for a required mod loader or tool now show "Website" as their source instead of being left blank
- Changed: MelonPreferencesManager now installs as a mod, so it appears in the mods list with its own version and Remove button instead of being copied in as a loose file
- Changed: Plugins that don't already ship their own folder are now installed into one of their own, so two mods with a same-named file no longer overwrite each other
- Fixed: Mod files with no file extension, such as Unity asset bundles, were skipped during installation
- Fixed: Files sitting outside the mod's own folder in an archive are no longer installed alongside it

## [1.0.0] - 2026-08-11

- Added: BepInEx and MelonLoader are now kept up to date - the extension checks for new releases and installs the latest instead of a fixed version
- Added: Download for BepInEx Configuration Manager, offered by notification when BepInEx is installed
- Added: Download for MelonPreferencesManager, offered by notification when MelonLoader is installed
- Added: Fallback installer for mods that no other installer recognizes
- Added: MelonLoader UserLibs mod type
- Added: Game version detection, shown in the games list
- Changed: Mod loaders now show their name in the mod list instead of their archive file name
- Changed: Rebuilt on the current extension template

## [0.1.3] - 2026-04-22

- Bump: BepInEx Config Manager to 18.4.1 - changed repo

## [0.1.2] - 2026-03-15

- Fixed: Bump BepInEx BE version to 755
- Added: .NET 6 installation check and notification for MelonLoader
- Added: Automatic detection of BepInEx patchers

## [0.1.1] - 2025-11-20

- Added support for CustomCharacters mods. Install folder is set based on which mod loader is installed.

## [0.1.0] - 2025-10-15

- Initial release
