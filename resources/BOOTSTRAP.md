# Script Environment Bootstrap

Steps to set up the dev script environment on a new Windows PC.

---

## 1. Prerequisites

| Tool             | Notes                                                                               |
| ---------------- | ----------------------------------------------------------------------------------- |
| **Git**          | Required for all repos                                                              |
| **Python 3.11+** | Must be on `PATH`                                                                   |
| **Node.js LTS**  | Must be on `PATH`; required for `generate_explained.js`, `node --check`, and oxlint |
| **Vortex**       | Install normally; creates its data folder at `%APPDATA%\Vortex\`                    |

With more than one Python installed, `python` must be the interpreter the packages in section 3 were installed into. A newer Python placed first on `PATH` starts with none of them, and the failure is quiet: `render_svg.py` stops at its import check and the Pillow image steps are skipped with a warning. Section 7 prints which interpreter `python` resolves to.

---

## 2. Clone Repos

Everything is cloned side by side into one repos root, referred to below as `<repos>`. The drive
and folder name are up to you — scripts resolve `REPO_ROOT` from their own file location, so no
path here is baked in. This setup uses `C:\Game_Tools\0 GitHub Repos\`.

Only `ChemBoy1-Vortex-Games` is required to run the scripts — every other repo below is a reference
or side project and can be skipped. The multi-root VS Code workspace `vortex-dev.code-workspace`
sits in `<repos>` and opens the whole set together.

### Owned repos

| Folder                         | Upstream                                   | Purpose                                                            |
| ------------------------------ | ------------------------------------------ | ------------------------------------------------------------------ |
| `ChemBoy1-Vortex-Games`        | `ChemGuy1611/ChemBoy1-Vortex-Games`        | Primary repo — game extensions, dev scripts, `resources/` docs     |
| `Personal`                     | `ChemGuy1611/Personal`                     | Standalone utility scripts; has its own `SCRIPTS.md`               |
| `vortex_readyornot_extension`  | `ChemGuy1611/vortex_readyornot_extension`  | Ready or Not extension, maintained in its own repo                 |
| `vortex-unreal-engine-library` | `ChemGuy1611/vortex-unreal-engine-library` | UEMI — Unreal Engine mod integration library                       |
| `MSCModLoader-Vortex`          | `ChemGuy1611/MSCModLoader-Vortex`          | Editable fork of the My Summer Car mod loader extension            |
| `fork-Vortex`                  | `ChemGuy1611/Vortex`                       | Personal fork of the Vortex app, used for upstream pull requests   |
| `vortex-games`                 | `ChemGuy1611/vortex-games`                 | Fork of the bundled Nexus Mods game extensions; kept for reference |

### Vortex application and libraries

Reference clones — read for API shapes and runtime behaviour, not modified locally.

| Folder                      | Upstream                               | Purpose                                                                     |
| --------------------------- | -------------------------------------- | --------------------------------------------------------------------------- |
| `Vortex`                    | `Nexus-Mods/Vortex`                    | Application source; the authority on extension API and runtime behaviour    |
| `vortex-api`                | `Nexus-Mods/vortex-api`                | Published `@nexusmods/vortex-api` package — typings and generated docs      |
| `Vortex-Backend`            | `Nexus-Mods/Vortex-Backend`            | Backend data; optional reference only, no script reads it (see section 6)   |
| `node-winapi-bindings`      | `Nexus-Mods/node-winapi-bindings`      | Native Windows calls (registry, INI) used during game discovery             |
| `node-nexus-api`            | `Nexus-Mods/node-nexus-api`            | Nexus Mods client library (v1 REST plus v2 GraphQL) that Vortex ships       |
| `fomod-installer`           | `Nexus-Mods/fomod-installer`           | FOMOD installer invoked by Vortex for scripted installers                   |
| `game-description-language` | `Nexus-Mods/game-description-language` | GDL game-definition tooling                                                 |
| `vortex-parse-ini`          | `Nexus-Mods/vortex-parse-ini`          | INI parser available to extensions                                          |
| `node-exe-version`          | `Nexus-Mods/node-exe-version`          | Reads the version resource of a Windows executable (game version detection) |
| `NexusMods.App`             | `Nexus-Mods/NexusMods.App`             | Next-generation Nexus Mods app; context only, unrelated to these extensions |

### Extension references

Third-party and first-party extensions kept as worked examples.

| Folder                           | Upstream                                                                            |
| -------------------------------- | ----------------------------------------------------------------------------------- |
| `game-subnautica2`               | `Nexus-Mods/game-subnautica2`                                                       |
| `game-starfield`                 | `Nexus-Mods/game-starfield`                                                         |
| `game-oblivionremastered`        | `Nexus-Mods/game-oblivionremastered`                                                |
| `game-residentevilvillage`       | `Nexus-Mods/game-residentevilvillage`                                               |
| `game-mount-and-blade2`          | `BUTR/game-mount-and-blade2`                                                        |
| `cyberpunk2077_ext_redux`        | `E1337Kat/cyberpunk2077_ext_redux`                                                  |
| `extension-re-engine-wrapper`    | `Nexus-Mods/extension-re-engine-wrapper`                                            |
| `extension-thunderstore-handler` | `Nexus-Mods/extension-thunderstore-handler`                                         |
| `sample-extension`               | `nexus-mods/sample-extension` — clone lands in `sample-extension\sample-extension\` |

### Game tooling

Mod loaders and asset tooling that extensions install or reference — not Vortex components.

| Folder                 | Upstream                         |
| ---------------------- | -------------------------------- |
| `FrostyToolsuite`      | `CadeEvs/FrostyToolsuite`        |
| `RE-UE4SS`             | `UE4SS-RE/RE-UE4SS`              |
| `godot-mod-loader`     | `GodotModding/godot-mod-loader`  |
| `unity-mod-manager`    | `newman55/unity-mod-manager`     |
| `Darktide-Source-Code` | `Aussiemon/Darktide-Source-Code` |

### Local folders (not repos)

These are machine-local and appear in the workspace for convenience; nothing needs to be cloned.

| Path                                      | Contents                                                  |
| ----------------------------------------- | --------------------------------------------------------- |
| `%APPDATA%\Vortex\plugins`                | Extensions currently installed in Vortex on this machine  |
| `<repos>\..\00 Example Vortex Extensions` | Downloaded third-party extensions, unpacked for reference |

Vortex stores its data per-user under `%APPDATA%\Vortex\` by default. Enabling **Multi-User Mode**
in Vortex's settings moves that whole folder to `%PROGRAMDATA%\vortex\` — if that mode is on,
substitute it in the path above and anywhere else `%APPDATA%\Vortex` appears in this guide.

All paths above are the expected locations. Scripts derive `REPO_ROOT` relative to their own file, but some paths are hardcoded in env vars — match the folder layout or override with env vars (section 5).

---

## 3. Python Dependencies

Install from the repo root:

```text
pip install PySide6 Pillow pyyaml
```

| Package   | Required by                                                                                                           |
| --------- | --------------------------------------------------------------------------------------------------------------------- |
| `PySide6` | `vortex_gui.py`                                                                                                       |
| `Pillow`  | `vortex_utils.py` image resize, `fetch_cover_art.py`, `fetch_exec_icon.py`, `new_extension.py`, `patch_extensions.py` |
| `pyyaml`  | `check_nexus_api.py --check-spec` (without it the check fails rather than comparing the spec)                         |

`vortex_utils.py` itself uses stdlib only. Pillow is lazy-imported — scripts run without it but image operations are skipped with a warning.

**SVG rasterizing (`render_svg.py` only):**

```text
pip install svglib reportlab pycairo rlPyCairo
```

reportlab 5.x no longer ships its own `_renderPM` drawing backend, so `rlPyCairo` plus `pycairo` are what render the pixels — without them `renderPM` raises `RenderPMError: cannot import desired renderPM backend rlPyCairo`. The Windows `pycairo` wheel is self-contained; no GTK or system Cairo install is needed.

**Personal repo only:**

```text
pip install requests
```

Required by `steam_wishlist_prices.py`.

---

## 4. Node.js Dependencies

From `ChemBoy1-Vortex-Games\`, run command below to install dev dependencies:

```text
npm install
```

Installs dev dependencies: `oxlint` (linter), `oxfmt` (formatter, matches the Vortex app repo), `markdownlint-cli2` (doc linter), `typescript`, and `source-map`.

---

## 5. Windows Environment Variables

Set all of these under `HKEY_CURRENT_USER\Environment` (i.e. user-level, not system). The easiest way is **System Properties -> Environment Variables -> User variables**.

| Variable              | Value                    | Required by                                                                                |
| --------------------- | ------------------------ | ------------------------------------------------------------------------------------------ |
| `NEXUS_API_KEY`       | Your Nexus Mods API key  | `new_extension.py`, `fetch_nexus_stats.py`, `patch_extensions.py`, `nexus_games_report.py` |
| `STEAM_API_KEY`       | Your Steam Web API key   | `new_extension.py` (Steam app info lookups)                                                |
| `STEAM_USER_ID`       | Your Steam 64-bit ID     | `new_extension.py`                                                                         |
| `STEAMGRIDDB_API_KEY` | Your SteamGridDB API key | `fetch_cover_art.py`                                                                       |
| `EGDATA_API_KEY`      | Your egdata.app API key (from devs.egdata.app) | `new_extension.py` (Epic id lookup), `patch_extensions.py` (`--resolve` / `--verify` for Epic) |

API keys are read via `os.environ.get()` first, then `HKEY_CURRENT_USER\Environment` registry fallback. Do not hardcode them.

After setting user env vars, restart any open terminals for the changes to take effect.

---

## 6. Extension Catalog Feed

`patch_extensions.py` (extension URL patching) looks up each ChemBoy1 game extension's Nexus mod ID in Nexus's public `GET /v3/vortex/extensions` feed (see `NEXUS_MODS_API.md`). The feed needs no API key. It names games by numeric id, so the script maps them to domains with `%APPDATA%\Vortex\temp\nexus_gamelist.json`, which Vortex writes when it is launched and logged in on that PC.

The feed lists one extension per game. A game whose slot belongs to another author gets no mod ID, and its `EXTENSION_URL` is left alone. If the game list file or the network is unavailable, the script prints a warning and skips URL patching.

Vortex up to 2.6.x also cached an `extensions-manifest.json` in the same folder, and these scripts used to read it. Vortex 2.7.0 and later no longer write or refresh it, so nothing here depends on it any more.

---

## 7. Verify Setup

```text
# Check Python + key packages
python -c "import sys; print(sys.executable)"
python -c "import vortex_utils; print('vortex_utils OK')"
python -c "from PIL import Image; print('Pillow OK')"
python -c "import svglib, reportlab, cairo, rlPyCairo; print('render_svg.py deps OK')"
python -c "from PySide6.QtWidgets import QApplication; print('PySide6 OK')"

# Check Node
node --version
npx oxlint --version
npx oxfmt --version
npx markdownlint-cli2 --version

# Run the template test suite (needs npm install first)
npm test

# Check the Vortex game list cache exists (see section 6; written once Vortex has run and logged in)
python -c "import os; p=os.path.join(os.environ.get('APPDATA',''), 'Vortex', 'temp', 'nexus_gamelist.json'); print('game list OK' if os.path.exists(p) else 'MISSING: ' + p)"

# Check env vars
python -c "import os; [print(k, '=', 'SET' if os.environ.get(k) else 'MISSING') for k in ['NEXUS_API_KEY','STEAM_API_KEY','STEAM_USER_ID','STEAMGRIDDB_API_KEY','EGDATA_API_KEY']]"
```

---

## See also

`TEMPLATES_OVERVIEW.md` (what a working environment builds against). `REGISTER_GAME.md` (the
required extension file set this environment is set up to develop). `OXFMT.md` (the formatter this
setup installs, and how to run it). `MARKDOWNLINT.md` (the doc linter, also installed by this
setup). `VORTEX_DEV_BUILD.md` (the separate, much heavier toolchain needed to build the Vortex
application itself from source).
