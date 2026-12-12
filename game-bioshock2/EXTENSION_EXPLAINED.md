# BioShock 2: Legacy Edition — Vortex Extension Explained

## Overview

| Property | Value |
| --- | --- |
| Name | BioShock 2 Legacy Edition Vortex Extension |
| Engine / Structure | UE2/3 TFC |
| Author | ChemBoy1 |

## Key Identifiers

| Property | Value |
| --- | --- |
| Game ID | `bioshock2` |
| Executable | `Bioshock2HD.exe` |
| Executable (Xbox) | `gamelaunchhelper.exe` |
| Extension Page | [https://www.nexusmods.com/site/mods/921](https://www.nexusmods.com/site/mods/921) |
| PCGamingWiki | [https://www.pcgamingwiki.com/wiki/BioShock_2](https://www.pcgamingwiki.com/wiki/BioShock_2) |

## Supported Stores

- **Steam** — `409720`
- **Epic Games Store** — `b22ce34b4ce0408c97a888554447479b`
- **GOG** — `1482265668`
- **Xbox / Microsoft Store** — `79ACB67D.5993561b-0f7f-4f86-a385-0bfdcfe22a01`

## Feature Flags

| Flag | Value | Description |
| --- | --- | --- |
| `hasXbox` | `false` | toggle for Xbox version logic |
| `has64Bit` | `false` | toggle for 64-bit version logic |
| `allowSymlinks` | `true` | true if game can use symlinks without issues. Typically needs to be false if files have internal references (i.e. pak/ucas/utoc or ba2/esp) |
| `fallbackInstaller` | `true` | enable fallback installer. Set false if you need to avoid installer collisions |
| `setupNotification` | `false` | enable to show the user a notification with special instructions (specify below) |
| `upkFolderPicker` | `false` | true to ask where loose .upk files go (main CookedPC folder or one of the DLCSUB_FOLDERS) when the archive has no recognized folder |
| `debug` | `false` | toggle for debug mode |

## Mod Types

Mod types define where each category of mod gets deployed:

| Name | ID | Priority | Target Path |
| --- | --- | --- | --- |
| TFC Mod | `bioshock2-tfcmod` | high | `{gamePath}/TFCInstaller/Mods` |
| Movies Mod | `bioshock2-movies` | high | `{gamePath}/ContentBaked/pc/BinkMovies` |
| Root Folder | `bioshock2-root` | high | `{gamePath}` |
| Root Sub Folder | `bioshock2-rootsub` | high | `{gamePath}/ContentBaked/pc` |
| Cooked Sub Folder | `bioshock2-cookedsub` | high | `{gamePath}/ContentBaked/pc/BulkContent` |
| TFC Installer | `bioshock2-tfcinstaller` | low | `{gamePath}/.` |
| UPK Explorer | `bioshock2-tfcexplorer` | low | `{gamePath}/.` |
| Binaries (Engine Injector) | `bioshock2-binaries` | 40 | `{gamePath}/Build/Final` |

## Mod Installers

Installers run in priority order (lower number = tested first). The first installer whose test returns `supported: true` handles the archive.

| Installer ID | Priority |
| --- | --- |
| `bioshock2-tfcinstaller` | 25 |
| `bioshock2-tfcexplorer` | 27 |
| `bioshock2-tfcmod` | 29 |
| `bioshock2-root` | 31 |
| `bioshock2-cookedsub` | 33 |
| `bioshock2-movies` | 35 |
| `bioshock2-binaries` | 37 |
| `bioshock2-fallback` | 49 |

## Registered Tools

These tools appear in Vortex's Tools panel when this game is active:

- **Custom Launch** (`Build/Final/Bioshock2HD.exe`)
- **Custom Launch** (`Build/FinalEpic/Bioshock2HD.exe`)
- **Custom Launch** (`SP/Builds/Binaries/Bioshock2.exe`)

## Toolbar Actions

These buttons appear in the Vortex mod-icons toolbar when this game is active:

- Open Config Folder
- Open Save Folder
- View Changelog
- Open Downloads Folder
- Open PCGamingWiki Page
- Open Nexus Mods Page
- Open SteamDB Page
- Submit Bug Report

## Special Features

- **Deploy Hook** (`did-deploy`) — runs custom logic (e.g., notifications, metadata patching) every time mods are deployed.
- **Auto-Downloader** — can automatically download required tools (mod loader, managers, etc.).
- **FOMOD Awareness** — installers check for and skip `fomod/ModuleConfig.xml` to avoid conflicts with the built-in FOMOD installer.
- **Xbox Game Pass Support** — detects Xbox version of the game and adjusts executable/launcher accordingly.
- **Epic Games Store Support** — detects EGS version and uses the Epic launcher.
- **Registry Lookup** — uses Windows registry for game detection or configuration paths.
- **Version Detection** — detects game version (Steam/Xbox/GOG/Demo) and adjusts paths accordingly.
