# How to Fish — Vortex Extension Explained

## Overview

| Property | Value |
| --- | --- |
| Name | How to Fish Vortex Extension |
| Engine / Structure | Unity BepinEx/MelonLoader/Custom Loader Hybrid |
| Author | ChemBoy1 |

## Key Identifiers

| Property | Value |
| --- | --- |
| Game ID | `howtofish` |
| Executable | `How to Fish/How to Fish.exe` |
| Executable (Xbox) | `gamelaunchhelper.exe` |
| Executable (GOG) | `How to Fish/How to Fish.exe` |
| Executable (Demo) | `How to Fish/How to Fish.exe` |
| Extension Page | [https://www.nexusmods.com/site/mods/2211](https://www.nexusmods.com/site/mods/2211) |
| PCGamingWiki | [https://www.pcgamingwiki.com/wiki/How_to_Fish](https://www.pcgamingwiki.com/wiki/How_to_Fish) |

## Supported Stores

- **Steam** — `4001890`

## Feature Flags

| Flag | Value | Description |
| --- | --- | --- |
| `thunderstoreBrowser` | `true` | register the "Browse Thunderstore" page |
| `allowSymlinks` | `true` | true if game can use symlinks without issues. Typically needs to be false if files have internal references (i.e. pak/ucas/utoc or ba2/esp) |
| `hasXbox` | `false` | toggle for Xbox version logic |
| `multiExe` | `false` | set to true if there are multiple executables (typically for Xbox/EGS) |
| `setupNotification` | `false` | enable to show the user a notification with special instructions (specify below) |
| `fallbackInstaller` | `true` | enable fallback installer. Set false if you need to avoid installer collisions |
| `preventPluginInstall` | `true` | set to true if you want to prevent plugins not for the current mod loader from installing. Disable if using cross-compatibility plugins. |
| `loaderSwitchRestart` | `false` | set to true if you need to restart the extension after switching mod loaders |
| `enableSaveInstaller` | `false` | set to true if you want to enable the save installer (only recommended if saves are stored in the game's folder) |
| `hasCustomMods` | `false` | set to true if there are modTypes with folder paths dependent on which mod loader is installed |
| `hasCustomLoader` | `false` | set to true if there is a custom mod loader |
| `customLoaderInstaller` | `false` | set true if the custom loader uses an installer |
| `hasTextureReplacer` | `false` | set to true if the game has a Texture Replacer BepInEx plugin that loads .png textures from BepInEx/plugins/TextureReplacer (set TEXTURES_STRING below) |
| `debug` | `false` | toggle for debug mode |
| `exeHasGameVersion` | `false` | toggle: true if the game devs stamp the real game version (not just the Unity player version) into the exe ProductVersion |
| `hasVersionFile` | `false` | set to true if there is a Version.info file that contains the game version number |
| `hasUserIdFolder` | `false` | true if there is a folder in the Save path that is a user ID that must be read (i.e. Steam ID) |
| `loaderChoice` | `true` | true if loader choice is enabled |
| `allowBepCfgMan` | `true` | should BepInExConfigManager be downloaded (via notification)? |
| `allowMelPrefMan` | `false` | should MelonPreferencesManager be downloaded (via notification)? disabled 2026-09-14 - plugin causes in-game errors when loaded |
| `allowBepinexNexus` | `true` | allow Nexus Mods download of BepInEx/MelonLoader |
| `allowMelonNexus` | `true` | allows MelonLoader to be downloaded from Nexus Mods |
| `useMelonNightly` | `false` | use Nightly build of MelonLoader? |
| `customInstalled` | `false` |  |

## Mod Types

Mod types define where each category of mod gets deployed:

| Name | ID | Priority | Target Path |
| --- | --- | --- | --- |
| BepInEx Mod | `howtofish-bepinexmod` | high | `{gamePath}/How to Fish/BepInEx` |
| MelonLoader Mod | `howtofish-melonmod` | high | `{gamePath}/How to Fish` |
| BepInEx Plugins | `howtofish-bepinex-plugins` | high | `{gamePath}/How to Fish/BepInEx/plugins` |
| BepInEx Patchers | `howtofish-bepinex-patchers` | high | `{gamePath}/How to Fish/BepInEx/patchers` |
| BepInEx Config | `howtofish-bepinex-config` | high | `{gamePath}/How to Fish/BepInEx/config` |
| MelonLoader Mods | `howtofish-melonloader-mods` | high | `{gamePath}/How to Fish/Mods` |
| MelonLoader Plugins | `howtofish-melonloader-plugins` | high | `{gamePath}/How to Fish/Plugins` |
| MelonLoader Config | `howtofish-melonloader-config` | high | `{gamePath}/How to Fish/UserData` |
| MelonLoader UserLibs | `howtofish-melonloader-userlibs` | high | `{gamePath}/How to Fish/UserLibs` |
| BepInExConfigManager | `howtofish-bepcfgman` | high | `{gamePath}/How to Fish/BepInEx` |
| MelonPreferencesManager | `howtofish-melonprefman` | high | `{gamePath}/How to Fish/Mods` |
| Root Folder | `howtofish-root` | high | `{gamePath}/How to Fish` |
| BepInEx Injector | `howtofish-bepinex` | low | `{gamePath}/How to Fish` |
| MelonLoader | `howtofish-melonloader` | low | `{gamePath}/How to Fish` |
| Assembly DLL Mod | `howtofish-assemblydll` | 60 | `{gamePath}/How to Fish/How to Fish_Data/Managed` |
| Assets/Resources File | `howtofish-assets` | 62 | `{gamePath}/How to Fish/How to Fish_Data` |

## Mod Installers

Installers run in priority order (lower number = tested first). The first installer whose test returns `supported: true` handles the archive.

| Installer ID | Priority |
| --- | --- |
| `howtofish-bepinex` | 26 |
| `howtofish-melonloader` | 27 |
| `howtofish-root` | 28 |
| `howtofish-bepcfgman` | 29 |
| `howtofish-melonprefman` | 30 |
| `howtofish-assemblydll` | 31 |
| `howtofish-plugin` | 33 |
| `howtofish-assets` | 37 |
| `howtofish-fallback` | 49 |

## Registered Tools

These tools appear in Vortex's Tools panel when this game is active:

- **Custom Launch** (`How to Fish/How to Fish.exe`)

## Toolbar Actions

These buttons appear in the Vortex mod-icons toolbar when this game is active:

- Download Latest BepInEx BE
- Download BepInExConfigManager
- Download Latest MelonLoader
- Open Data Folder
- Open BepInEx Config
- Open BepInEx Log
- Open MelonLoader Config
- Open MelonLoader Log
- Open PCGamingWiki Page
- Open Nexus Mods Page
- Open SteamDB Page
- View Changelog
- Submit Bug Report
- Open Downloads Folder

## Auto-Downloaded Dependencies

| Dependency | Version | Details |
| --- | --- | --- |
| BepInEx | 5.4.23.5 | mono |

## Config & Save Paths

| Type | Path |
| --- | --- |
| Config (Registry) | `HKEY_CURRENT_USER\\Software\\XXX\\XXX` |

## Special Features

- **Deploy Hook** (`did-deploy`) — runs custom logic (e.g., notifications, metadata patching) every time mods are deployed.
- **Purge Hook** (`did-purge`) — runs custom logic when mods are purged.
- **Auto-Downloader** — can automatically download required tools (mod loader, managers, etc.).
- **FOMOD Awareness** — installers check for and skip `fomod/ModuleConfig.xml` to avoid conflicts with the built-in FOMOD installer.
- **Registry Lookup** — uses Windows registry for game detection or configuration paths.
- **Version Detection** — detects game version (Steam/Xbox/GOG/Demo) and adjusts paths accordingly.
