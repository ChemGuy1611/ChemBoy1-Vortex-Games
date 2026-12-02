# context.registerGame()

Registers a game with Vortex. Must be called synchronously inside `main()` (or inside `applyGame()` called from `main()`). Called once per game extension.

```js
context.registerGame(game); // game: IGame
```

---

## IGame shape

IGame extends ITool. Fields marked **required** will cause discovery or deployment to break if omitted.

### From ITool (required)

| Field           | Type                          | Notes                                                                        |
| --------------- | ----------------------------- | ---------------------------------------------------------------------------- |
| `id`            | `string`                      | **Required.** Unique game id; must match `GAME_ID` constant. Lowercase slug. |
| `name`          | `string`                      | **Required.** Full display name.                                             |
| `executable`    | `(discoveredPath?) => string` | **Required.** Returns exe path relative to game dir. Must be sync.           |
| `requiredFiles` | `string[]`                    | **Required.** Files used to verify game discovery; relative to game dir.     |

### From ITool (optional)

| Field            | Type                                                 | Notes                                                                                     |
| ---------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `shortName`      | `string`                                             | Up to ~8 chars; used in tight UI spaces.                                                  |
| `logo`           | `string`                                             | Image path. Conventionally `${GAME_ID}.jpg`. **2:3 portrait (400×600)** — see note below. |
| `queryPath`      | `() => string \| Promise<string \| IGameStoreEntry>` | Auto-resolve install path. In templates this is built by `makeFindGame()`.                |
| `parameters`     | `string[]`                                           | CLI args passed at launch. Omit (not empty array) to avoid sending blank arg.             |
| `environment`    | `{ [key: string]: string }`                          | Extra env vars set at launch. Commonly contains store app IDs.                            |
| `detach`         | `boolean`                                            | Launch outside Vortex process tree.                                                       |
| `shell`          | `boolean`                                            | Launch via shell.                                                                         |
| `exclusive`      | `boolean`                                            | Blocks other Vortex-launched apps until done.                                             |
| `onStart`        | `"hide" \| "hide_recover" \| "close"`                | What Vortex does when this game launches.                                                 |
| `supportedTools` | `ITool[]`                                            | Additional launchable tools shown in Vortex.                                              |

### IGame-specific (required)

| Field          | Type                                 | Notes                                                                                                                         |
| -------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `queryModPath` | `(gamePath: string) => string`       | **Required.** Where mods live. Use `.` for in-place (game root). In templates built by `makeGetModPath()`.                    |
| `mergeMods`    | `boolean \| ((mod: IMod) => string)` | **Required.** `true` = all mods share one dir. `false` = each mod gets its own subdir. Function = custom subdir name per mod. A mod type registered with its own `mergeMods` option uses that instead; left undefined it falls back to this value (default `true`). |

### IGame-specific (optional)

| Field               | Type                                                    | Notes                                                                                                    |
| ------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `setup`             | `async (discovery: IDiscoveryResult) => Promise<void>`  | Runs every time game mode activates. Use to ensure directories exist (`vfs.ensureDirWritableAsync`).     |
| `requiresLauncher`  | `(gamePath, store?) => Promise<{ launcher, addInfo? }>` | Force launch via Steam / Epic / Xbox. See `REQUIRES_LAUNCHER.md` for full reference.                     |
| `details`           | `{ [key: string]: any }`                                | Freeform bag. Standard keys below.                                                                       |
| `compatible`        | `{ [key: string]: boolean }`                            | Feature flags, see [`compatible` flags](#compatible-flags).                                              |
| `queryArgs`         | `{ [storeId]: string \| IStoreQuery \| IStoreQuery[] }` | Declarative store discovery; wins over `queryPath` when both are set. See [Discovery](#discovery).       |
| `mergeArchive`      | `(filePath) => boolean`                                 | Which archives get content-merged on deploy.                                                             |
| `requiresCleanup`   | `boolean`                                               | If `true`, empty dirs are cleaned up on deploy.                                                          |
| `directoryCleaning` | `"tag" \| "all"`                                        | `"tag"` (default) = only tagged dirs. `"all"` = any empty dir.                                           |
| `contributed`       | `string`                                                | Community contributor name. Leave `undefined` for official games.                                        |
| `final`             | `boolean`                                               | Mark extension as fully tested.                                                                          |
| `version`           | `string`                                                | Extension version string.                                                                                |
| `overrides`         | `string[]`                                              | Removed in Vortex 2.12.0-beta.1 (was: game ids to hide when discovered in the same folder). Do not set.  |
| `deploymentGate`    | `() => Promise<void>`                                   | Delay auto-deployment until this resolves.                                                               |

### Standard `details` keys

```js
details: {
  steamAppId:       +STEAMAPP_ID,     // number — coerce with unary +
  gogAppId:         GOGAPP_ID,        // string
  epicAppId:        EPICAPP_ID,       // string
  xboxAppId:        XBOXAPP_ID,       // string
  nexusPageId:      'nexus-slug',     // if different from GAME_ID
  supportsSymlinks: true,             // boolean
  hashFiles:        ['file.pak'],     // INERT since Vortex 2.7.0 (gameversion-hash ext removed) - hash inside getGameVersion instead
  ignoreConflicts:  [],               // file patterns to skip conflict check
  ignoreDeploy:     [],               // file patterns to skip deployment
  stopPatterns:     ['\\.pak$'],      // regex strings: mark the mod root for FOMOD + util.declareInstallers
  compatibleDownloads: ['otherdomain'], // also accept nxm downloads for these game ids / Nexus domains
  nxmLinkId:        'nxm-domain',     // domain in nxm:// links, when it differs from nexusPageId
}
```

| Key | Read by | Effect |
| --- | --- | --- |
| `stopPatterns` | FOMOD installer, `util.declareInstallers` `stopPatterns` match | Regex strings (compiled case-insensitive) marking files that sit at the mod root. `FOMOD_INSTALLER.md`, `INSTALLER_SYSTEM.md`. |
| `compatibleDownloads` | Nexus download handler, download-list game filter | An nxm link or download for a listed game id is accepted while this game is active instead of failing with "Invalid game id", and those downloads show in this game's download list. Core's own use: Skyrim VR accepting `skyrimse` downloads. |
| `nxmLinkId` | `convertGameId` (`toNXMId`, `convertGameIdReverse`) | Id written into and matched from nxm links, checked before `nexusPageId`. |

The two ignore lists are matched against **different path shapes**, both case-insensitive minimatch:

| Key | Matched by | Path the pattern sees |
| --- | --- | --- |
| `ignoreDeploy` | core `BlacklistSet` (deploy, per file) | `<mod staging folder>\<path inside the mod>` |
| `ignoreConflicts` | `mod-dependency-manager` conflict scan (walks staging, `dot: true`) | absolute, lowercased deploy target: `<mod type target>[\<per-mod subfolder>]\<path inside the mod>` |

So `path.join("**", "x")` behaves the same in both, but a depth-limited pattern does not. In `ignoreDeploy`, `path.join("*", "manifest.json")` matches only a `manifest.json` at a mod's top level and leaves `<mod>\<subfolder>\manifest.json` deploying. The same pattern in `ignoreConflicts` never matches, because the conflict path starts at a drive letter. Conflict detection reads staging, not the deployment, so a file kept out of deployment by `ignoreDeploy` can still raise a conflict unless `ignoreConflicts` also covers it. Full detection mechanics: `MOD_CONFLICTS.md`.

Both lists test file paths only, and a pattern like `path.join("**", "license*")` must fit the last path segment. A folder named `License to Kill` is therefore never matched and the files inside it are unaffected, but a file named `License to Kill.pak` or `License_Plates.dds` is matched and silently skipped by `ignoreDeploy`. To limit a pattern to documents, pair an extglob for names with no extension with brace expansion for document extensions: `path.join("**", "license!(*.*)")` matches `LICENSE` and `LICENSE-MIT`, and `path.join("**", "license*.{txt,md,rtf,pdf,html,htm}")` matches `LICENSE.txt` and `License-MIT.md`. `mod-dependency-manager` also has its own built-in `path.join("**", "readme*")` conflict pattern that an extension cannot remove.

Repo convention: every `game-*`/`template-*` extension sets `IGNORE_CONFLICTS`/`IGNORE_DEPLOY` to the document pair above for each of `changelog`, `readme` and `license` (the first two written as `change?([-_ ])log` and `read?([-_ ])me`, to include spellings such as `READ_ME.txt` and `Change Log.md`), so those files are never flagged as mod conflicts or deployed into the game folder, while mod files that only begin with one of the names still deploy. A separate global helper extension also applies these patterns, plus credit, third-party notice, other document and system file patterns, to every known game at runtime (via `util.getGame(gameId).details`), independent of what any individual extension's own `index.js` declares. A multi-word name can cover a hyphen, underscore or space in one pattern with a character class: `path.join("**", "THIRD[-_ ]PARTY[-_ ]NOTICES.txt")`. Writing the separator as `?([-_ ])` also matches names with no separator, such as `ThirdPartyNotices.txt`.

### `compatible` flags

| Flag | Read by | Effect |
| --- | --- | --- |
| `dinput: false` | bundled `modtype-dinput` | Removes the "Engine Injector" mod type from this game. The bundled `dinput` installer (priority 50) has no game check and ignores this flag. |
| `enb: false` | bundled `modtype-enb` | Removes the `enb` mod type from this game. |
| `deployToGameDirectory: false` | `modtype-dinput`, `modtype-enb` | Removes both of the above at once. |
| `symlinks: false` | symlink deployment methods | Same as `details.supportsSymlinks: false` (`NTFS_LINKS.md`). |
| `moveActivator: false` | move deployment method | Same as `details.supportsMoveActivator: false`. |
| `nulldeployment: true` | "no deployment" method | **Opt-in**: makes the method that leaves mods in staging available, for games that load mods straight from the staging folder. |

Without `dinput: false`, any untyped mod with a top-level `dinput8.dll` is retyped to the game folder after a DLL warning dialog, see `MOD_TYPES.md`.

### Standard `environment` keys

```js
environment: {
  SteamAPPId: STEAMAPP_ID,
  GogAPPId:   GOGAPP_ID,
  EpicAPPId:  EPICAPP_ID,
  XboxAPPId:  XBOXAPP_ID,
}
```

### Which store keys Vortex actually reads

Only the Steam pair. `GameModeManager.storeGame` pulls the Steam ID out of `queryArgs.steam[0].id` and backfills `details.steamAppId` (as a number) and `environment.SteamAPPId` when the game object leaves either undefined. Nothing in Vortex core reads `gogAppId`, `epicAppId`, `xboxAppId`, `uPlayAppId` or their `*APPId` environment twins.

That makes the non-Steam keys documentation and process environment variables, not wiring. What actually drives behaviour for those stores is the discovery ID list (`discovery.ids` / `queryArgs`) and the matching `requiresLauncher` branch — a resolved ID that reaches neither is invisible to Vortex no matter how many `details` keys carry it. The keys are still worth filling in for consistency: they are the only in-file record of which stores an extension supports.

---

## The spec / applyGame pattern

Templates split the game object into a static `spec.game` data block and a runtime `applyGame()` function that merges in the function fields before calling `registerGame`.

```js
// --- SPEC (data, defined near constants) ---
const spec = {
  game: {
    id: GAME_ID,
    name: GAME_NAME,
    shortName: GAME_NAME_SHORT,
    logo: `${GAME_ID}.jpg`,
    mergeMods: true,
    requiresCleanup: true,
    modPath: MOD_PATH_DEFAULT,
    modPathIsRelative: true,
    requiredFiles: [REQ_FILE],
    compatible: { dinput: false, enb: false },
    details: {
      steamAppId: +STEAMAPP_ID,
      gogAppId: GOGAPP_ID,
      epicAppId: EPICAPP_ID,
      xboxAppId: XBOXAPP_ID,
      supportsSymlinks: SYM_LINKS,
    },
    environment: {
      SteamAPPId: STEAMAPP_ID,
    },
  },
  modTypes: [...],
  discovery: { ids: DISCOVERY_IDS_ACTIVE, names: [] },
};

// --- applyGame (runtime, builds the live IGame object) ---
function applyGame(context, gameSpec) {
  const game = {
    ...gameSpec.game,                                          // spread static fields
    queryPath: makeFindGame(context.api, gameSpec),           // discovery function
    executable: getExecutable,                                 // exe resolver
    queryModPath: makeGetModPath(context.api, gameSpec),      // mod path resolver
    setup: async (discovery) => setup(discovery, context.api, gameSpec),
    requiresLauncher: requiresLauncher,
    supportedTools: [...],
  };
  context.registerGame(game);
  // mod types, installers registered after this
}

// --- main() ---
function main(context) {
  applyGame(context, spec);
  // ...
}
```

---

## Discovery

`queryPath` should use `util.GameStoreHelper.findByAppId()` first, falling back to `winapi.RegGetValue()` in a try/catch. Never hardcode absolute paths; use the `spec.discovery.ids` list.

```js
// typical makeFindGame pattern
function makeFindGame(api, gameSpec) {
    return async () => {
        try {
            const game = await util.GameStoreHelper.findByAppId(gameSpec.discovery.ids);
            return game.gamePath;
        } catch (err) {
            return winapi.RegGetValue("HKEY_LOCAL_MACHINE", REG_KEY, "InstallLocation");
        }
    };
}
```

### `queryArgs`

When a game sets `queryArgs`, discovery uses it and **ignores `queryPath`**. Each store key takes one of three forms (normalized by `util.normalizeStoreQuery`, Vortex 2.9.0+ for the string and single-object forms):

```js
queryArgs: {
  steam: "123456",                                       // app id shorthand
  gog: { id: "1234567890" },                             // single query
  xbox: [{ id: "Publisher.Game" }, { name: "Game" }],    // several queries, tried in order
  registry: [{ id: "HKEY_LOCAL_MACHINE:SOFTWARE\\Vendor\\Game:InstallPath" }],
}
```

- An entry needs `id` or `name` (`name` searches the store by display name). `registry` ids are `hive:key path:value name` and must resolve to a `REG_SZ`.
- Every matching entry from every store is collected, and entries whose path does not exist on disk are dropped.
- The winner is the lowest priority: `prefer` on the query if set, else the store's own priority, else 100, plus a tiny offset for later entries in an array. The store the game was discovered through last time always wins, so a rescan does not hop stores.
- Steam app id only: `GameModeManager.storeGame` takes the first `steam` entry to backfill `details.steamAppId` and `environment.SteamAPPId` (see "Which store keys Vortex actually reads" above).

Vortex itself uses `context.registerGameStub(game, extensionDownloadInfo)` for games that used to ship with Vortex and are now community-maintained: if no full extension registers the id, the user is told to install the named extension. Game extensions have no use for it.

---

## setup()

Runs every time the user activates this game in Vortex. Typical uses:

- Create mod subdirectories with `vfs.ensureDirWritableAsync()` — one for every mod type's target
  folder. A missing target makes hardlink deployment unavailable for the whole game; see
  [VORTEX_DEPLOYMENT.md](VORTEX_DEPLOYMENT.md) Gotchas.
- Copy default config files if missing
- Write `mods.txt` for UE4SS mods

```js
async function setup(discovery, api, gameSpec) {
    await vfs.ensureDirWritableAsync(path.join(discovery.path, MOD_PATH_DEFAULT));
}
```

---

## supportedTools

Tool entries in `supportedTools` appear in the Vortex toolbar for the game. Common pattern:

```js
supportedTools: [
    {
        id: `${GAME_ID}-customlaunch`,
        name: "Custom Launch",
        logo: "exec.png",
        executable: () => EXEC,
        requiredFiles: [EXEC],
        detach: true,
        relative: true, // path is relative to game dir
        exclusive: true,
        shell: true,
    },
];
```

A tool's `executable()` is called **once, with no arguments**, when the game is registered, and the
result is what Vortex stores. It cannot change per install afterwards. Tools with `relative: true`
are found by walking the game folder for their `requiredFiles`, which is a static array. A tool
whose location differs per build (for example `Binaries\Win64` vs `Binaries\WinGDK` on the Xbox
build) therefore needs one static entry per variant; only the entry whose file exists shows up.
The walk is recursive and matches by file name only (`discoverRelativeTools`), so a bare
`requiredFiles: ["Tool.exe"]` also finds `<game>\SubFolder\Tool.exe`. This only happens while the
tool has not been discovered yet: a tool already discovered keeps its stored path. Because a bare
name matches a file of that name anywhere in the game folder, a leftover copy in another folder
(for example an older install in the game root) can be picked instead. Use the full relative path
(`path.join("SubFolder", "Tool.exe")`) for `executable` and `requiredFiles` to pin the tool to one
folder.

`logo: "auto"` takes the tool's icon from its own executable, so the extension needs no image file.
When the tool is discovered (by `queryPath` or by the relative walk), `autoGenIcon` extracts the
exe's icon to the tool icon cache under Vortex's user data folder. The toolbar reads that cached
icon before it looks for `logo` in the extension folder, so the cached icon wins. Any other `logo`
value is a file name inside the extension folder.

`queryPath` on a tool is used when the tool lives outside the game dir (e.g. a separate ModKit install).
It returns the tool's **folder**, not the executable — Vortex joins `executable()` onto it.

A tool that is not installed must report that by returning an **empty string**, never `undefined`.
`quickDiscoveryTools` branches on `typeof toolPath === 'string'`: an empty string is handled as
"not found" and logged at debug level, while `undefined` falls through to the promise branch and
throws on `.then`. Resolve the folder from whatever the tool actually recorded — a registry key
written by its installer, for instance — and return `''` from the `catch` when that lookup fails.
Do not substitute a guessed default path: a stale folder left behind by an uninstall would then
be reported as a live install.

```js
function getToolFolder() {
    try {
        const winapi = require("winapi-bindings");
        const installPath = winapi.RegGetValue("HKEY_CURRENT_USER", "SOFTWARE\SomeTool", "");
        return installPath?.value ?? "";
    } catch {
        //RegGetValue throws when the key is missing, see WINAPI_BINDINGS.md
        return "";
    }
}
```

The registry path is **not** a filesystem path — write the backslashes literally, never build it
with `path.join()`, which emits forward slashes off Windows.

---

## Gotchas

- `getModPaths` and `getInstalledVersion` are populated BY Vortex — do NOT implement on the IGame object.
- `onGameModeActivated` does NOT exist on IGame. Use `setup` or `api.events.on('gamemode-activated', ...)`.
- `modTypes` on IGame is populated by Vortex after `registerModType` calls — do not set it yourself.
- A mod type's `targetPath` string in `spec` is computed once at module load. When the folder depends
  on the install (Win64 vs WinGDK), keep the folder in a `let`, reassign it from `executable(discoveryPath)`,
  and register that mod type explicitly with a getPath closure that reads the variable when called.
- The `registerModType` priority only orders the sequential `test()` pass Vortex runs to detect a mod's
  type (lowest first, first match wins). A type whose `test` always returns `false` (assigned by an
  installer's `setmodtype` instead) is not affected by its number. Keep explicit priorities within
  25-75. Spec-driven mod types use `modTypePriority()`, which maps `high` to 25 and `low` to 75 and
  adds the entry's array index, so `low` types land just above 75.
- `steamAppId` in `details` must be a **number** (`+STEAMAPP_ID`). The `environment` copy stays a string.
- `parameters` field: omit it entirely (or comment it out) when empty. `['']` passes a blank arg to the exe; `[]` passes nothing, same as omitting it. `parameters` only reach a direct launch; a store launch uses what `requiresLauncher` returns (`GAME_LAUNCHING.md`).
- `logo` must match the actual filename in the extension folder (conventionally `${GAME_ID}.jpg`).
- **`logo` aspect ratio is 2:3 portrait (400×600), not 3:4.** Vortex resizes preserving aspect
  ratio onto a 2:3 canvas, so anything else gets letterboxed. The same image is the offline
  fallback for the game tile on the Games page (which normally pulls Nexus's `tile.jpg`), so an
  off-ratio logo shows up as an awkward crop there too. Prefer a transparent background, and leave
  the game name out of the artwork — Vortex renders the localised name as text beside it.
- `queryPath` and `executable` are always functions even though IGameStored stores them as strings.
- `IDiscoveryResult` is the type for discovered game state — there is no `IDiscoveredGame`.
- From Vortex v2.10.0-beta.1 a game can be managed without any extension ("tier 0", see
  `VORTEX_GAME_LIFECYCLE.md`). Vortex decides that an extension owns a game when its `id` or its
  `details.nexusPageId` equals the game's Nexus domain. If the id differs from the domain, set
  `nexusPageId`, or a user who opted the game in before installing the extension sees it twice.

---

## Extension manifest (info.json)

`info.json` is the extension _package manifest_ read by Vortex's extension loader at startup. It is
separate from the runtime `IGame` object registered by `registerGame()` — the loader uses it to
list and version the extension before `main()` ever runs. Every game extension ships one at its
root alongside `index.js`.

```json
{
    "$schema": "https://unpkg.com/@nexusmods/vortex-api/schemas/info.schema.json",
    "id": "abioticfactor",
    "gameId": 6412,
    "modId": 1392,
    "name": "Game: Abiotic Factor",
    "author": "ChemBoy1",
    "version": "1.0.2",
    "description": "Vortex support for Abiotic Factor",
    "contributes": {
        "games": {
            "abioticfactor": {
                "nexusGameId": 6412,
                "name": "Abiotic Factor"
            }
        }
    }
}
```

| Field         | Type     | Notes                                                                                                                        |
| ------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `$schema`     | `string` | `https://unpkg.com/@nexusmods/vortex-api/schemas/info.schema.json`, the JSON Schema shipped in `@nexusmods/vortex-api`. Gives editor completion and field docs; Vortex ignores the key. Kept first. |
| `id`          | `string` | Stable extension identifier. Convention: the `GAME_ID` (a helper extension uses its folder id). Keep it right after `$schema`, and never change it after release. See [VORTEX_EXTENSION_LOADING.md](VORTEX_EXTENSION_LOADING.md) for what Vortex does with it. |
| `gameId`      | `number` | Numeric Nexus Mods game id of the game's Nexus domain (the slug in `nexusmods.com/<domain>`, e.g. `6412` for `abioticfactor`). A JSON number, not a string. Deprecated by Vortex in favour of `contributes.games` and not read by its loader, but the Nexus Mods data platform still reads it, so it stays. Kept right after `id`. A game with no Nexus domain of its own uses the id of the closest Nexus game page (`gzdoom` uses `doom1993`'s `1839`). Look it up with `GET https://api.nexusmods.com/v1/games/<domain>.json` (the `id` field). |
| `modId`       | `number` | Nexus Mods mod id of the extension's own page: the number at the end of the page URL (`1392` for `https://www.nexusmods.com/site/mods/1392`), the same value the extension's `EXTENSION_URL` constant ends in. A JSON number; the string `"XXX"` stands in until the page exists (templates and unreleased extensions). Kept right after `gameId` (after `id` in a helper, which has no `gameId`). Vortex 2.8.2 and later validate it as an optional positive integer: any other value, including the `"XXX"` placeholder, is ignored and never stops the extension loading. It is used to re-link an extension to its catalog entry when Vortex has no recorded link, and to build the "Report" link in an error dialog raised by this extension (`nexusmods.com/site/mods/<modId>?tab=bugs`; the host is fixed to `site`, so it assumes the extension's page lives there). The repo's release script rewrites it from `EXTENSION_URL` before packaging, so it is never edited by hand. |
| `name` | `string` | Display name in the Extensions list: `"Game: "` followed by the `contributes.games` names in order (`A`, `A and B`, `A, B and C`), the same list the `description` uses. Plain ASCII. |
| `author`      | `string` | Extension author — `"ChemBoy1"` for this repo.                                                                               |
| `version`     | `string` | Semver `MAJOR.MINOR.PATCH`. **Must match the latest `## [x.x.x]` entry in `CHANGELOG.md`.** New extensions start at `1.0.0`. |
| `description` | `string` | One-line summary: `"Vortex support for "` followed by the `contributes.games` names in order (`A`, `A and B`, `A, B and C`). Plain ASCII, like every name field.                                                       |
| `contributes` | `object` | What the extension contributes, readable without running it. Kept last. See [`contributes`](#contributes) below. |

Notes:

- This `version` is the **extension** version (the one bumped per release), distinct from the
  game's own version resolved at runtime. The optional `IGame.version` field, when set, mirrors it.
- Required sibling files in the extension root: `index.js`, `info.json`, `CHANGELOG.md`, and
  `${GAME_ID}.jpg` (the `logo`). The folder is conventionally named `game-<GAME_ID>`.
- Bump `info.json` `version` and add a matching `CHANGELOG.md` entry in the same change.
- What Vortex does with `modId` when it has no recorded link (the restore from `info.json`, and the
  by-game-domain offer for extensions without one) is described in `vortex-extensions-feed.md`.

### `contributes`

The static counterpart of `registerGame()`, added by Vortex alongside the published
`info.schema.json` (upstream reference: `packages/vortex-api/docs/INFO-JSON.md` in the Vortex
repository). Older Vortex versions ignore the key, so it is safe to ship before every user has
updated.

- **`contributes.games`** is an object keyed by every id the extension passes to
  `registerGame()`. Vortex treats registering an id that is not listed as an error, so an
  extension that registers several games (a base game plus a dedicated server, a collection
  split into its parts) lists every one. An id that is only a shared constant and never
  registered is not listed. Each entry may set:
  - `nexusGameId`: positive integer, the Nexus game whose page the game's mods are published
    on. Listing a game is the declaration, so an entry without it tells Vortex the game has no
    Nexus page and Vortex skips its legacy Nexus lookups for that game. Several entries may share
    one id (a dedicated server published on its base game's page).
  - `name`: non-empty listing name for places that cannot run the extension. Convention: the
    `GAME_NAME` passed to `registerGame()`, not the `"Game: ..."` extension name.
  - `gameUid`: the game's id in the Nexus Mods game catalogue (listed on
    `https://nexusdb.nexusmods.com`), non-empty, any case. Needed only when the game is not the
    one its `nexusGameId` belongs to (a game whose mods live on another game's page) or has no
    Nexus page at all. Without it such a game resolves to the page owner in the catalogue.
    NexusDB needs a Nexus Mods staff login. The scriptable source is the endpoint Vortex uses
    to detect installed games: `POST https://api.nexusmods.com/v3/vortex/detected-games` with
    an `apikey` header and body
    `{"instance_id": "<any uuid>", "vortex_version": "<x.y.z>", "steam": [...], "gog": [...], "epic": [...]}`
    (Steam/GOG app ids as strings; Epic as `<catalogNamespace>:<catalogItemId>`). It returns
    `data.games[]` with `game_uid`, the Nexus `game_id`, and the `store_ids` that matched, one row
    per catalogue game that has one of the listings. A store id with no row has no catalogue
    entry linked to it, so leave `gameUid` out rather than guessing.
- **`contributes.gameEnhancements`** is an array for an extension relevant to games it does not
  register (a helper, tool or mod type). Each entry sets exactly one of `gameUid` (one game) or
  `nexusGameId` (every game published on that page). Advisory only.
- Keys must be non-empty and must not start with `tier-0-` (reserved by Vortex). Unknown keys are
  allowed everywhere.
- The schema checks shape only. Value rules (positive id, non-empty strings, exactly one
  enhancement target, the reserved prefix) are checked by Vortex at load: one broken rule makes the
  whole of `contributes` invalid, and the extension then loads in legacy mode (as if it had no
  `contributes`) with a warning in the log naming the extension. It is never rejected outright.

```json
{
    "contributes": {
        "games": {
            "windrose": { "nexusGameId": 8851, "name": "Windrose" },
            "windrose-server": { "nexusGameId": 8851, "name": "Windrose Dedicated Server" }
        }
    }
}
```

How the loader parses the key (manifest vs legacy mode) is in
[VORTEX_EXTENSION_LOADING.md](VORTEX_EXTENSION_LOADING.md#the-infojson-contributes-field).

Repo tooling: `new_extension.py` fills the entry (key `GAME_ID`, `nexusGameId` = the looked-up
Nexus game id, `name` = `GAME_NAME`), and `release_extension.py` refuses to package a game whose
`contributes` breaks one of the rules above or lists a key that does not appear in `index.js`.

---

## See also

`VORTEX_GAME_LIFECYCLE.md` (discovery -> gamemode-activated runtime flow this spec feeds).
`MOD_TYPES.md` (`registerModType`, bundled types the `compatible` flags switch off, `mergeMods`
per type). `MOD_CONFLICTS.md` (how `ignoreConflicts` and `mergeMods` shape conflict detection).
`GAME_LAUNCHING.md` (how the launch fields here become a running game, directly or through a store).
`RUN_EXECUTABLE.md` (launching the game/tools defined here). `TEMPLATES_OVERVIEW.md`
(`spec`/`applyGame()` conventions shared by all templates; the per-template files under
`templates/` give each template's own mod types, constants, and discovery quirks).
`WINAPI_BINDINGS.md`
(`winapi.RegGetValue` fallback detection).
`NTFS_LINKS.md` (`details.supportsSymlinks` / `compatible.symlinks` and the same-volume
constraint they interact with). `ERROR_CLASSES.md` (`SetupError` thrown from `IGame.setup()`).
`REQUIRES_LAUNCHER.md` (full
reference for the `requiresLauncher` field above). `PCGAMINGWIKI_API.md` (looking up the Steam/GOG/
Epic/Microsoft Store IDs these fields need). `STEAM_FILE_DOWNLOADER.md` (`details.steamAppId`
and the `details.hideSteamKit` opt-out, both read by the Steam file-verification extension).
`STEAMCHARTS_API.md` (player-count history keyed by that same `steamAppId`).
`MICROSOFT_STORE_CATALOG_API.md` (resolving `XBOXAPP_ID`/`XBOXEXECNAME`/`XBOX_PUB_ID` from a Store
product ID without an installed Game Pass copy). `GAME_VERSION_RESOLUTION.md` (`details.steamAppId`/
`gogAppId`/`epicAppId`/`xboxAppId` reused for per-store version detection; the `hashFiles` inert note
above is explained in full there). `HELPER_EXTENSIONS.md` (a `helper-*` extension can read and mutate
another game's live `details` object at runtime via `util.getGame()`, independent of what that game's
own extension declares).
