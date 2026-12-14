# Changelog

## [1.3.3] - 2026-12-14

- Changed: UE4SS now downloads from the modding community's UE4SS v4.0.0 page. If you already have UE4SS installed, remove it first, then click the Download UE4SS button.
- Fixed: The Xbox / Game Pass version now downloads the UE4SS file made for it.

## [1.3.2] - 2026-11-23

- Fixed: Mod files whose names only begin with README, CHANGELOG, or LICENSE (for example, License_Plates.dds) are no longer skipped during deployment.
- Added: README and CHANGELOG files spelled with a hyphen, underscore, or space (for example, READ_ME.txt or Change Log.md) are now excluded from mod conflict detection and deployment.
- Changed: Updated the extension's info.json to the latest Vortex format.

## [1.3.1] - 2026-11-06

- Fixed: A UE4SS installed manually (outside Vortex) is now detected, so the UE4SS and LogicMods load orders and the UE4SS settings update work with it.

## [1.3.0] - 2026-11-05

- Changed: LogicMods (Blueprint) mods now always install directly into the LogicMods folder. Installed mods convert automatically when you next manage the game. Deploy when prompted.
- Added: A notification when a pak mod looks like a Blueprint mod, with a button to set it as a LogicMods mod.

## [1.2.9] - 2026-11-03

- Fixed: LogicMods (Blueprint) mods installing into a second LogicMods folder, which stopped mods packaged in a subfolder from loading. Reinstall any affected mods.

## [1.2.8] - 2026-11-01

- Changed: Internal cleanup of how file paths are handled. No change to how mods install.

## [1.2.7] - 2026-10-23

- Fixed: RuneSchema Loader now shows on the UE4SS load order page as its Vortex mod instead of a manual mod.

## [1.2.6] - 2026-10-16

- Added the game's Nexus Mods ID to the extension's info file.

## [1.2.5] - 2026-10-12

- Fixed: Mods packaged inside an outer folder whose name ends with the name of an expected folder (for example "MyContent" for "Content") now install into the right place instead of keeping part of the outer folder's name.
- Fixed: Blueprint (LogicMods) mods with an upper-case ".PAK" extension now get the correct name on the LogicMods load order.
- Fixed: Pak + UE4SS combo mods now show up on the UE4SS load order page on the Xbox / Game Pass version, instead of being listed as manual mods.

## [1.2.4] - 2026-09-29

- Fixed: Leftover Vortex marker files inside the RuneSchema mods folder are now cleaned up after deployment.

## [1.2.3] - 2026-09-28

- Fixed: Correct UE4SS file is now downloaded - Steam latest - extension makes it work for Xbox too.

## [1.2.2] - 2026-09-27

- Game version now shows the real game build instead of the Unreal engine version.
- The various "Open X Folder"/"Open X Page" buttons now show an error message if the folder or page can't be opened, instead of failing silently.

## [1.2.1] - 2026-09-26

- Fixed: Missing variable reassignment for RuneSchema modType path on Xbox version

## [1.2.0] - 2026-09-25

- Updated: RuneSchema support for new RSDW Modding Community framework and mods

## [1.1.1] - 2026-09-21

- Improved: Pak mods still carrying the old shared mod type are now retagged automatically instead of prompting you to reinstall them.

## [1.1.0] - 2026-09-20

- Added support for RuneSchema mods with .json/.jsonc files
- Removed installer for character saves (to allow for RuneSchema installer to handle .json files)

## [1.0.0] - 2026-09-17

- Added Xbox version support
- Added a Load Order page for UE4SS script mods, with a Configure button for mods that ship a config file
- Added a separate Load Order page for LogicMods (Blueprint) pak mods
- Pak, UE4SS, and LogicMods load orders now support locking entries, multi-select, and a right-click menu for common actions
- Added a status filter to the load order pages
- Added support for including UE4SS and LogicMods load order in Collections
- Load order is now preserved automatically when a mod updates
- Fixed: Mod files with no file extension were skipped during installation
- Added an "Open SteamDB Page" button next to the PCGamingWiki one
- Added an "Open Save Characters Folder" button

## [0.2.1] - 2026-08-11

- Added Epic Games Store support
- Steam version now launches through Steam

## [0.2.0] - 2026-05-07

- Fixed: Issue with Load Order sorting not working if certain other UE game extensions were installed. You will need to reinstall all pak mods to be able to sort them properly. A notification will be sent reminding you to do this.
- Added: Notification indicating deployment is required after changing the load order.
- Fixed: Missing FOMOD installer check for pak mods.
- Fixed: path strings
- Added: Buttons to open PCGamingWiki page, view changelog, and submit bug reports
- Improved: Made UE4SS Scripts, UE4SS DLL, LogicMods, and Root Folder mod installers case-insensitive to folder names
