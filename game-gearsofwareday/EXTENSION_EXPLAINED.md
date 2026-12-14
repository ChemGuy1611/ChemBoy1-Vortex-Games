# Gears of War: E-Day — Vortex Extension Explained

## Overview

| Property | Value |
| --- | --- |
| Name | Gears of War: E-Day Vortex Extension |
| Engine / Structure | Unreal Engine 4-5 Game |
| Author | ChemBoy1 |

## Key Identifiers

| Property | Value |
| --- | --- |
| Game ID | `gearsofwareday` |
| Executable | `FairlightConcept/Binaries/Win64/GoWEDay-Steam.exe` |
| Executable (Xbox) | `FairlightConcept/Binaries/WinGDK/GoWEDAY.exe` |
| Executable (GOG) | `FairlightConcept/Binaries/Win64/GoWEDAY-Epic.exe` |
| Executable (Demo) | `FairlightConcept/Binaries/Win64/GoWEDay-Steam.exe` |
| Extension Page | [https://www.nexusmods.com/site/mods/2433](https://www.nexusmods.com/site/mods/2433) |
| PCGamingWiki | [https://www.pcgamingwiki.com/wiki/Gears_of_War%3A_E-Day](https://www.pcgamingwiki.com/wiki/Gears_of_War%3A_E-Day) |

## Supported Stores

- **Steam** — `3010850`
- **Xbox / Microsoft Store** — `Microsoft.Fairlightbasegame`

## Feature Flags

| Flag | Value | Description |
| --- | --- | --- |
| `hasXbox` | `true` | toggle for Xbox version logic. |
| `multiExe` | `false` | toggle for multiple executables (Epic/GOG/Demo don't match Steam) |
| `setupNotification` | `false` | enable to show the user a notification with special instructions (specify below) |
| `hasModKit` | `false` | toggle for UE ModKit mod support |
| `hasServer` | `false` | toggle for server pak mod logic |
| `preferHardlinks` | `true` | set true to perform partition checks when IO-STORE=false for Config/Save modtypes so that hardlinks available to more users |
| `autoDownloadUe4ss` | `false` | toggle for auto downloading UE4SS (only applies when ue4ssLoadOrder is enabled) |
| `writeEngineVersion` | `true` | toggle to write ENGINE_VERSION into UE4SS-settings.ini (EngineVersionOverride) on deploy, when UE4SS is installed |
| `SIGBYPASS_REQUIRED` | `false` | set true if there are .sig files in the Paks folder |
| `IO_STORE` | `true` | true if the Paks folder contains .ucas and .utoc files |
| `hasUserIdFolder` | `true` | true if there is a folder in the Save path that is a user ID that must be read (i.e. Steam ID) |
| `debug` | `false` | toggle for debug mode |
| `exeHasGameVersion` | `false` | toggle: true if the game devs stamp the real game version (not just the UE engine version) into the exe ProductVersion |
| `PAKMOD_LOADORDER` | `true` | set to false if you don't want loadOrder. If must be in "Paks" root, disable loadOrder. |
| `FBLO` | `true` | set to false to use legacy load order page |
| `ue4ssLoadOrder` | `true` | master toggle for UE4SS support: UE4SS/Scripts/DLL/LogicMods mod types and installers, UE4SS buttons, load order page, and mods.txt writing |
| `logicModsLoadOrder` | `true` | enable load order page and load_order.txt writing for LogicMods/Blueprint pak mods |
| `collectionsLoadOrder` | `true` | include UE4SS and LogicMods load orders in collections (ANDed with the toggles above) |
| `SYM_LINKS` | `true` | true if symlink deployment is enabled for this game |
| `CHECK_CONFIG` | `false` | boolean to check if game, staging folder, and config and save folders are on the same drive |
| `CHECK_SAVE` | `false` | secondary same as above (if save and config are in different locations) |
| `mod_update_all_profile` | `false` | for mod update to keep them in the load order and not uncheck them |
| `updating_mod` | `false` | used to see if it's a mod update or not |

## Mod Types

Mod types define where each category of mod gets deployed:

| Name | ID | Priority | Target Path |
| --- | --- | --- | --- |
| UE4SS Script-LogicMod Combo | `gearsofwareday-ue4sscombo` | high | `{gamePath}` |
| UE4SS LogicMods (Blueprint) | `gearsofwareday-logicmods` | high | `{gamePath}/FairlightConcept/Content/Paks/LogicMods` |
| Paks (no "~mods") | `gearsofwareday-pakalt` | high | `{gamePath}/FairlightConcept/Content/Paks` |
| Root Folder | `gearsofwareday-root` | high | `{gamePath}` |
| UE Sortable Pak Mod | `gearsofwareday-uesortablepak` | 25 | `{gamePath}/FairlightConcept/Content/Paks/~mods` |
| UE4SS Script Mod | `gearsofwareday-scripts` | 50 | `{gamePath}/FairlightConcept/Binaries/Win64/ue4ss/Mods` |
| UE4SS DLL Mod | `gearsofwareday-ue4ssdll` | 52 | `{gamePath}/FairlightConcept/Binaries/Win64/ue4ss/Mods` |
| Binaries (Engine Injector) | `gearsofwareday-binaries` | 54 | `{gamePath}/FairlightConcept/Binaries/Win64` |
| UE4SS | `gearsofwareday-ue4ss` | 56 | `{gamePath}/FairlightConcept/Binaries/Win64` |
| Config (Local AppData) | `gearsofwareday-config` | 62 | `?` |
| Saves (Local AppData) | `gearsofwareday-save` | 64 | `?` |

## Mod Installers

Installers run in priority order (lower number = tested first). The first installer whose test returns `supported: true` handles the archive.

| Installer ID | Priority |
| --- | --- |
| `gearsofwareday-ue4sscombo` | 26 |
| `gearsofwareday-logicmods` | 27 |
| `gearsofwareday-modsettings` | 28 |
| `gearsofwareday-uesortablepak` | 29 |
| `gearsofwareday-ue4ss` | 31 |
| `gearsofwareday-scripts` | 35 |
| `gearsofwareday-ue4ssdll` | 37 |
| `gearsofwareday-root` | 39 |
| `gearsofwareday-config` | 41 |
| `gearsofwareday-save` | 43 |
| `gearsofwareday-binaries` | 49 |

## Toolbar Actions

These buttons appear in the Vortex mod-icons toolbar when this game is active:

- Open Paks Folder
- Open Binaries Folder
- Open UE4SS Mods Folder
- Open LogicMods Folder
- Open Config Folder
- Open Saves Folder
- Download UE4SS
- Open UE4SS Settings INI
- Open UE4SS mods.txt
- Open PCGamingWiki Page
- Open Nexus Mods Page
- Open SteamDB Page
- View Changelog
- Submit Bug Report
- Open Downloads Folder

## Auto-Downloaded Dependencies

| Dependency | Version | Details |
| --- | --- | --- |
| UE4SS | — | — |

## Special Features

- **Load Order** — mods are assigned numbered folder names or sorted based on their position in the load order.
- **UE4SS Load Order** — manages UE4SS script/DLL mod load order via a dedicated page; serializes order to `mods.txt` on deploy.
- **Deploy Hook** (`did-deploy`) — runs custom logic (e.g., notifications, metadata patching) every time mods are deployed.
- **Purge Hook** (`did-purge`) — runs custom logic when mods are purged.
- **Auto-Downloader** — can automatically download required tools (mod loader, managers, etc.).
- **FOMOD Awareness** — installers check for and skip `fomod/ModuleConfig.xml` to avoid conflicts with the built-in FOMOD installer.
- **Xbox Game Pass Support** — detects Xbox version of the game and adjusts executable/launcher accordingly.
- **Registry Lookup** — uses Windows registry for game detection or configuration paths.
- **Version Detection** — detects game version (Steam/Xbox/GOG/Demo) and adjusts paths accordingly.
