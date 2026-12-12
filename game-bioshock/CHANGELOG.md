# Changelog

## [1.1.0] - 2026-12-12

- Added: Support for the Xbox (Microsoft Store / Game Pass) version of the game.
- Changed: Remastered references renamed to Legacy Edition, the game's current name.

## [1.0.4] - 2026-11-23

- Changed: Updated the extension's info.json to the latest Vortex format.

## [1.0.3] - 2026-11-15

- Fixed: Mod files whose names only begin with LICENSE (for example, License_Plates.dds) are no longer skipped during deployment.
- Fixed: Mods packaged with a FOMOD installer are no longer picked up by the TFC Installer and UPK Explorer tool installers.
- Changed: The fallback TFC Installer download now points to the current version (2.5.7.0).

## [1.0.2] - 2026-10-25

- Added the Nexus mod ID to the extension info.

## [1.0.1] - 2026-10-16

- Added the game's Nexus Mods ID to the extension's info file.

## [1.0.0] - 2026-10-12

- Added a fallback installer: when no other installer matches a mod, Vortex now shows a notice and installs the files to the game folder.
- Fixed: Mods packaged inside an outer folder whose name ends with a game folder's name (for example "MyData" for "Data") now install into the right place instead of a doubled folder.
- Fixed: Mods made up only of loose package files (no containing folder) could fail to install.
- The game version shown in Vortex is now read from the installed game's executable.
- Fixed: Mod files with no file extension were skipped during installation
- Added an "Open SteamDB Page" button next to the PCGamingWiki one.
- The various "Open X Folder"/"Open X Page" buttons now show an error message if the folder or page can't be opened, instead of failing silently.

## [0.6.2] - 2026-05-06

- Fixed: Type error on race condition due to null path assignment

## [0.6.1] - 2025-11-16

- Further improvements to TFC mod installer.
- Add installer for .dll files to the "Binaries" folder.
- Added installer for .blk files to the "BulkContent" folder.

## [0.6.0] - 2025-11-12

- Improved TFC mod installer to better handle different packaging methods.
- Added buttons to open Config and Save folders (folder icon in Mods toolbar).
- Technical fixes and improvements.

## [0.5.2] - 2025-09-18

- Improved TFC downloader to avoid potential issues.

## [0.5.1]

- Tweak TFC Installer mod installer criteria

## [0.5.0]

- Improved support for TFC Installer and mods that use it
- Moved TFC mods to "TFC Installer\Mods" folder
- Added installer for root folders (ContentBaked)
- Added a tool for UPK Explorer if the user installs it to the game folder
- Removed an obsolete parameter that caused downloading updates from the Moddding Tools domain, including TFC Installer, to fail with wrong URL
