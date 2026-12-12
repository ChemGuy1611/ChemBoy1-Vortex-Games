# BioShock Infinite: Legacy Edition — Vortex Extension Explained

## Overview

| Property | Value |
| --- | --- |
| Name | BioShock Infinite Legacy Edition Vortex Extension |
| Engine / Structure | UE2/3 Game (TFC Installer) |
| Author | ChemBoy1 |

## Key Identifiers

| Property | Value |
| --- | --- |
| Game ID | `bioshockinfinite` |
| Executable | `Binaries/Win32/BioShockInfinite.exe` |
| Executable (Xbox) | `gamelaunchhelper.exe` |
| Extension Page | [https://www.nexusmods.com/site/mods/922](https://www.nexusmods.com/site/mods/922) |
| PCGamingWiki | [https://www.pcgamingwiki.com/wiki/BioShock_Infinite](https://www.pcgamingwiki.com/wiki/BioShock_Infinite) |

## Supported Stores

- **Steam** — `8870`
- **Epic Games Store** — `f9d6f0530ea140909f8e8a997a7532d7`
- **GOG** — `1752654506`
- **Xbox / Microsoft Store** — `79ACB67D.BioShockInfinite`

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
| TFC Mod | `bioshockinfinite-tfcmod` | high | `{gamePath}/TFCInstaller/Mods` |
| Movies Mod | `bioshockinfinite-movies` | high | `{gamePath}/XGame/Movies` |
| Root Folder | `bioshockinfinite-root` | high | `{gamePath}` |
| Root Sub Folder | `bioshockinfinite-rootsub` | high | `{gamePath}/XGame` |
| Cooked Sub Folder | `bioshockinfinite-cookedsub` | high | `{gamePath}/XGame/CookedPCConsole_FR` |
| TFC Installer | `bioshockinfinite-tfcinstaller` | low | `{gamePath}/.` |
| UPK Explorer | `bioshockinfinite-tfcexplorer` | low | `{gamePath}/.` |
| Binaries (Engine Injector) | `bioshockinfinite-binaries` | 30 | `{gamePath}/Binaries/Win32` |

## Mod Installers

Installers run in priority order (lower number = tested first). The first installer whose test returns `supported: true` handles the archive.

| Installer ID | Priority |
| --- | --- |
| `bioshockinfinite-tfcinstaller` | 25 |
| `bioshockinfinite-tfcexplorer` | 27 |
| `bioshockinfinite-tfcmod` | 29 |
| `bioshockinfinite-root` | 31 |
| `bioshockinfinite-cookedsub` | 33 |
| `bioshockinfinite-movies` | 35 |
| `bioshockinfinite-binaries` | 37 |
| `bioshockinfinite-fallback` | 49 |

## Registered Tools

These tools appear in Vortex's Tools panel when this game is active:

- **Custom Launch** (`Binaries/Win32/BioShockInfinite.exe`)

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
