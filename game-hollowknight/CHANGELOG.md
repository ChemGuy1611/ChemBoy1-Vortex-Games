# Changelog

## [3.0.6] - 2026-12-19

- Fixed: MelonLoader 0.7.4 and newer is now recognized and installed correctly.

## [3.0.5] - 2026-11-23

- Fixed: Mod files whose names only begin with README, CHANGELOG, or LICENSE (for example, License_Plates.dds) are no longer skipped during deployment.
- Added: README and CHANGELOG files spelled with a hyphen, underscore, or space (for example, READ_ME.txt or Change Log.md) are now excluded from mod conflict detection and deployment.
- Changed: Updated the extension's info.json to the latest Vortex format.

## [3.0.4] - 2026-11-01

- Changed: manifest.json and icon.png files are no longer skipped during deployment.

## [3.0.3] - 2026-10-25

- Added the Nexus mod ID to the extension info.

## [3.0.2] - 2026-10-16

- Added the game's Nexus Mods ID to the extension's info file.

## [3.0.1] - 2026-10-12

- Fixed: Mods packaged inside an outer folder whose name ends with the name of a mod loader or plugin folder (for example "Myplugins" for "plugins") now install into the right place instead of keeping part of the outer folder's name.
- Fixed: Closing the "Wrong Mod Loader" or "Mixed Mod Detected" warning without pressing Ok now cancels the install instead of installing the mod anyway.
- Fixed: A mod archive is now recognised as a BepInEx patcher or a MelonLoader plugin whichever of its files is read last.
- Fixed: The missing .NET runtime warning for MelonLoader is no longer shown twice.
- Fixed: The game version for a build with its own executable (GOG/Epic) now shows the real version instead of 0.0.0.

## [3.0.0] - 2026-10-01

- Changed: BepInEx is now installed and managed by this extension instead of Vortex's built-in BepInEx support. Your installed BepInEx and mods are carried over automatically - no action needed.
- BepInEx now checks for updates and notifies you when a newer version is available. It is no longer held at 5.4.23.5, but it is never updated without you choosing to.
- Plugins that don't already ship their own folder are now installed into one of their own, so two mods with a same-named file no longer overwrite each other.
- New installs: BepInExConfigManager is now offered through a notification instead of being installed automatically.
- Added: "Download Latest MelonLoader" button. Only one mod loader can be installed at a time - if both are present, you'll be asked to choose which one to keep.
- Thunderstore package files (manifest.json, icon.png) from newly installed mods are no longer copied into the shared mod loader folder, where they collided between mods.

## [2.1.4] - 2026-09-28

- The various "Open X Folder"/"Open X Page" buttons now show an error message if the folder or page can't be opened, instead of failing silently.
- Game version now shows the real game build instead of the Unity engine version.

## [2.1.3] - 2026-09-13

- Updated: BepInExConfigManager now automatically checks for and installs the latest version instead of staying pinned to 18.4.1, and shows its proper name in the mod list
- Added an "Open SteamDB Page" button next to the PCGamingWiki one.

## [2.1.2] - 2026-09-12

- Fixed: Mod files with no file extension, such as Unity asset bundles, were skipped during installation

## [2.1.1] - 2026-03-29

- Added: Fallback installer with notification if Vortex could not determine how to install a mod.

## [2.1.0] - 2026-03-28

- Updated: BepInEx to latest 5.4.23.5
- Updated: BepInExConfigManager to latest 18.4.1 and added download button

## [2.0.2] - 2026-03-16

- Fixed: Correctly launch Xbox version

## [2.0.1] - 2026-03-06

- Fixed: Corrected some mod folder write checks for Xbox and GOG versions

## [2.0.0] - 2025-12-23

- Initial release
