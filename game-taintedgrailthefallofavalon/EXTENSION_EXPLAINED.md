# Tainted Grail: The Fall of Avalon — Vortex Extension Explained

## Overview

| Property | Value |
| --- | --- |
| Name | Tainted Grail: The Fall of Avalon Vortex Extension |
| Engine / Structure | Unity BepinEx/MelonLoader/Custom Loader Hybrid |
| Author | ChemBoy1 |

## Key Identifiers

| Property | Value |
| --- | --- |
| Game ID | `taintedgrailthefallofavalon` |
| Executable | `Fall of Avalon.exe` |
| Executable (Xbox) | `gamelaunchhelper.exe` |
| Executable (GOG) | `Fall of Avalon.exe` |
| Executable (Demo) | `Fall of Avalon.exe` |
| PCGamingWiki | [https://www.pcgamingwiki.com/wiki/Tainted_Grail%3A_The_Fall_of_Avalon](https://www.pcgamingwiki.com/wiki/Tainted_Grail%3A_The_Fall_of_Avalon) |

## Supported Stores

- **Steam** — `1466060`
- **GOG** — `1887281589`
- **Xbox / Microsoft Store** — `ARDigitalsp.zo.o.TaintedGrailTheFallofAvalon`

## Feature Flags

| Flag | Value | Description |
| --- | --- | --- |
| `isXna` | `false` | set to true if game is XNA engine |
| `allowSymlinks` | `true` | true if game can use symlinks without issues. Typically needs to be false if files have internal references (i.e. pak/ucas/utoc or ba2/esp) |
| `hasXbox` | `true` | toggle for Xbox version logic |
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
| `hasVersionFile` | `false` | set to true if there is a version file that contains the game version number |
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
| BepInEx Mod | `taintedgrailthefallofavalon-bepinexmod` | high | `{gamePath}/BepInEx` |
| BepInEx Plugins | `taintedgrailthefallofavalon-bepinex-plugins` | high | `{gamePath}/BepInEx/plugins` |
| BepInEx Patchers | `taintedgrailthefallofavalon-bepinex-patchers` | high | `{gamePath}/BepInEx/patchers` |
| BepInEx Config | `taintedgrailthefallofavalon-bepinex-config` | high | `{gamePath}/BepInEx/config` |
| BepInExConfigManager | `taintedgrailthefallofavalon-bepcfgman` | high | `{gamePath}/BepInEx` |
| Root Folder | `taintedgrailthefallofavalon-root` | high | `{gamePath}` |
| BepInEx Injector | `taintedgrailthefallofavalon-bepinex` | low | `{gamePath}` |
| MelonLoader Mod | `taintedgrailthefallofavalon-melonmod` | high | `{gamePath}/.` |
| MelonLoader Mods | `taintedgrailthefallofavalon-melonloader-mods` | high | `{gamePath}/Mods` |
| MelonLoader Plugins | `taintedgrailthefallofavalon-melonloader-plugins` | high | `{gamePath}/Plugins` |
| MelonLoader Config | `taintedgrailthefallofavalon-melonloader-config` | high | `{gamePath}/UserData` |
| MelonLoader UserLibs | `taintedgrailthefallofavalon-melonloader-userlibs` | high | `{gamePath}/UserLibs` |
| MelonPreferencesManager | `taintedgrailthefallofavalon-melonprefman` | high | `{gamePath}/Mods` |
| MelonLoader | `taintedgrailthefallofavalon-melonloader` | low | `{gamePath}` |
| Assembly DLL Mod | `taintedgrailthefallofavalon-assemblydll` | 60 | `{gamePath}` |
| Assets/Resources File | `taintedgrailthefallofavalon-assets` | 62 | `{gamePath}/Fall of Avalon_Data` |

## Mod Installers

Installers run in priority order (lower number = tested first). The first installer whose test returns `supported: true` handles the archive.

| Installer ID | Priority |
| --- | --- |
| `taintedgrailthefallofavalon-bepinex` | 26 |
| `taintedgrailthefallofavalon-melonloader` | 27 |
| `taintedgrailthefallofavalon-root` | 28 |
| `taintedgrailthefallofavalon-bepcfgman` | 29 |
| `taintedgrailthefallofavalon-melonprefman` | 30 |
| `taintedgrailthefallofavalon-assemblydll` | 31 |
| `taintedgrailthefallofavalon-plugin` | 33 |
| `taintedgrailthefallofavalon-assets` | 37 |
| `taintedgrailthefallofavalon-fallback` | 49 |

## Registered Tools

These tools appear in Vortex's Tools panel when this game is active:

- **Custom Launch** (`Fall of Avalon.exe`)

## Toolbar Actions

These buttons appear in the Vortex mod-icons toolbar when this game is active:

- Download Latest BepInEx BE
- Download BepInExConfigManager
- Download Latest MelonLoader
- Open Data Folder
- Open Save Folder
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
| BepInEx | 5.4.23.5 | il2cpp |

## Config & Save Paths

| Type | Path |
| --- | --- |
| Config (Registry) | `HKEY_CURRENT_USER\\Software\\Questline\\Fall of Avalon` |

## Special Features

- **Deploy Hook** (`did-deploy`) — runs custom logic (e.g., notifications, metadata patching) every time mods are deployed.
- **Purge Hook** (`did-purge`) — runs custom logic when mods are purged.
- **Auto-Downloader** — can automatically download required tools (mod loader, managers, etc.).
- **FOMOD Awareness** — installers check for and skip `fomod/ModuleConfig.xml` to avoid conflicts with the built-in FOMOD installer.
- **Xbox Game Pass Support** — detects Xbox version of the game and adjusts executable/launcher accordingly.
- **GOG Support** — detects GOG version with adjusted executable/data paths.
- **Registry Lookup** — uses Windows registry for game detection or configuration paths.
- **Version Detection** — detects game version (Steam/Xbox/GOG/Demo) and adjusts paths accordingly.
