# Warhammer 40,000: Dawn of War IV — Vortex Extension Explained

## Overview

| Property | Value |
| --- | --- |
| Name | Warhammer 40,000: Dawn of War IV Vortex Extension |
| Engine / Structure | Unity BepinEx/MelonLoader/Custom Loader Hybrid |
| Author | ChemBoy1 |

## Key Identifiers

| Property | Value |
| --- | --- |
| Game ID | `warhammer40000dawnofwariv` |
| Executable | `DawnOfWar4/DawnOfWar4.exe` |
| Executable (Xbox) | `DawnOfWar4/gamelaunchhelper.exe` |
| Executable (GOG) | `DawnOfWar4/DawnOfWar4.exe` |
| Executable (Demo) | `DawnOfWar4/DawnOfWar4.exe` |
| Extension Page | [https://www.nexusmods.com/site/mods/2668](https://www.nexusmods.com/site/mods/2668) |
| PCGamingWiki | [https://www.pcgamingwiki.com/wiki/Warhammer_40%2C000%3A_Dawn_of_War_IV](https://www.pcgamingwiki.com/wiki/Warhammer_40%2C000%3A_Dawn_of_War_IV) |

## Supported Stores

- **Steam** — `2272360`

## Feature Flags

| Flag | Value | Description |
| --- | --- | --- |
| `isXna` | `false` | set to true if game is XNA engine |
| `allowSymlinks` | `true` | true if game can use symlinks without issues. Typically needs to be false if files have internal references (i.e. pak/ucas/utoc or ba2/esp) |
| `hasXbox` | `false` | toggle for Xbox version logic |
| `multiExe` | `false` | set to true if there are multiple executables (typically for Xbox/EGS) |
| `setupNotification` | `false` | enable to show the user a notification with special instructions (specify below) |
| `fallbackInstaller` | `true` | enable fallback installer. Set false if you need to avoid installer collisions |
| `preventPluginInstall` | `true` | set to true if you want to prevent plugins not for the current mod loader from installing. Disable if using cross-compatibility plugins. |
| `loaderSwitchRestart` | `false` | set to true if you need to restart the extension after switching mod loaders |
| `enableSaveInstaller` | `false` | set to true if you want to enable the save installer (only recommended if saves are stored in the game's folder) |
| `hasCustomMods` | `true` | set to true if there are modTypes with folder paths dependent on which mod loader is installed |
| `hasCustomLoader` | `false` | set to true if there is a custom mod loader |
| `customLoaderInstaller` | `false` | set true if the custom loader uses an installer |
| `hasTextureReplacer` | `false` | set to true if the game has a Texture Replacer BepInEx plugin that loads .png textures from BepInEx/plugins/TextureReplacer (set TEXTURES_STRING below) |
| `debug` | `false` | toggle for debug mode |
| `exeHasGameVersion` | `false` | toggle: true if the game devs stamp the real game version (not just the Unity player version) into the exe ProductVersion |
| `hasVersionFile` | `true` | set to true if there is a version file that contains the game version number |
| `hasUserIdFolder` | `false` | true if there is a folder in the Save path that is a user ID that must be read (i.e. Steam ID) |
| `loaderChoice` | `false` | true if loader choice is enabled |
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
| BepInEx Mod | `warhammer40000dawnofwariv-bepinexmod` | high | `{gamePath}/DawnOfWar4/BepInEx` |
| BepInEx Plugins | `warhammer40000dawnofwariv-bepinex-plugins` | high | `{gamePath}/DawnOfWar4/BepInEx/plugins` |
| BepInEx Patchers | `warhammer40000dawnofwariv-bepinex-patchers` | high | `{gamePath}/DawnOfWar4/BepInEx/patchers` |
| BepInEx Config | `warhammer40000dawnofwariv-bepinex-config` | high | `{gamePath}/DawnOfWar4/BepInEx/config` |
| BepInExConfigManager | `warhammer40000dawnofwariv-bepcfgman` | high | `{gamePath}/DawnOfWar4/BepInEx` |
| Root Folder | `warhammer40000dawnofwariv-root` | high | `{gamePath}/DawnOfWar4` |
| Addressables Bundle | `warhammer40000dawnofwariv-bundle` | high | `{gamePath}/Addressables/Base` |
| Game Install Folder | `warhammer40000dawnofwariv-gameroot` | high | `{gamePath}/.` |
| BepInEx Injector | `warhammer40000dawnofwariv-bepinex` | low | `{gamePath}/DawnOfWar4` |
| MelonLoader Mod | `warhammer40000dawnofwariv-melonmod` | high | `{gamePath}/DawnOfWar4` |
| MelonLoader Mods | `warhammer40000dawnofwariv-melonloader-mods` | high | `{gamePath}/DawnOfWar4/Mods` |
| MelonLoader Plugins | `warhammer40000dawnofwariv-melonloader-plugins` | high | `{gamePath}/DawnOfWar4/Plugins` |
| MelonLoader Config | `warhammer40000dawnofwariv-melonloader-config` | high | `{gamePath}/DawnOfWar4/UserData` |
| MelonLoader UserLibs | `warhammer40000dawnofwariv-melonloader-userlibs` | high | `{gamePath}/DawnOfWar4/UserLibs` |
| MelonPreferencesManager | `warhammer40000dawnofwariv-melonprefman` | high | `{gamePath}/DawnOfWar4/Mods` |
| MelonLoader | `warhammer40000dawnofwariv-melonloader` | low | `{gamePath}/DawnOfWar4` |
| ModKit Pack | `warhammer40000dawnofwariv-custommod` | 58 | `?` |
| Assembly DLL Mod | `warhammer40000dawnofwariv-assemblydll` | 60 | `{gamePath}/DawnOfWar4` |
| Assets/Resources File | `warhammer40000dawnofwariv-assets` | 62 | `{gamePath}/DawnOfWar4/DawnOfWar4_Data` |

## Mod Installers

Installers run in priority order (lower number = tested first). The first installer whose test returns `supported: true` handles the archive.

| Installer ID | Priority |
| --- | --- |
| `warhammer40000dawnofwariv-bepinex` | 26 |
| `warhammer40000dawnofwariv-melonloader` | 27 |
| `warhammer40000dawnofwariv-gameroot` | 28 |
| `warhammer40000dawnofwariv-root` | 29 |
| `warhammer40000dawnofwariv-bepcfgman` | 30 |
| `warhammer40000dawnofwariv-melonprefman` | 31 |
| `warhammer40000dawnofwariv-assemblydll` | 32 |
| `warhammer40000dawnofwariv-custommod` | 33 |
| `warhammer40000dawnofwariv-plugin` | 34 |
| `warhammer40000dawnofwariv-bundle` | 35 |
| `warhammer40000dawnofwariv-assets` | 37 |
| `warhammer40000dawnofwariv-fallback` | 49 |

## Registered Tools

These tools appear in Vortex's Tools panel when this game is active:

- **Custom Launch** (`DawnOfWar4/DawnOfWar4.exe`)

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
| Config (Registry) | `HKEY_CURRENT_USER\\Software\\\\DawnOfWar4` |

## Special Features

- **Deploy Hook** (`did-deploy`) — runs custom logic (e.g., notifications, metadata patching) every time mods are deployed.
- **Purge Hook** (`did-purge`) — runs custom logic when mods are purged.
- **Auto-Downloader** — can automatically download required tools (mod loader, managers, etc.).
- **FOMOD Awareness** — installers check for and skip `fomod/ModuleConfig.xml` to avoid conflicts with the built-in FOMOD installer.
- **Registry Lookup** — uses Windows registry for game detection or configuration paths.
- **Version Detection** — detects game version (Steam/Xbox/GOG/Demo) and adjusts paths accordingly.
