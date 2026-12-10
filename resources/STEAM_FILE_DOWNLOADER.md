# Steam File Downloader (SteamKit) Extension

Reference for the third-party "Steamkit" extension (named "Vortex Steam File Downloader" up to
0.2.2) — the Steam file-integrity verification and Workshop-download service that game extensions
consume through `api.ext.steamkitVerifyFileIntegrity`.

> **Version scope.** Everything here describes 1.0.1, verified against its JS bundle and its
> decompiled .NET assemblies (`DepotDownloader.dll` 3.4.0, `DepotDownloaderNative.dll` and
> `Common.dll` 1.0.0). 1.0.1 is a rewrite: the `FileList`, `VerifyAll` and `ManifestOnly` semantics
> of 0.2.2 do **not** carry over (§4.5 lists what changed for extensions written against 0.2.2).

---

## 1. What it is

| Property                                | Value                                                                                               |
| --------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Nexus page                              | [nexusmods.com/site/mods/409](https://www.nexusmods.com/site/mods/409)                              |
| Extension name (for `requireExtension`) | `Steamkit` (0.2.2 and earlier: `Vortex Steam File Downloader`)                                      |
| Internal package name                   | `steamkit`                                                                                          |
| Author                                  | Nagev (IDCs)                                                                                        |
| Current version                         | 1.0.1 (previous release 0.2.2, 2023-03-23)                                                          |
| JS side                                 | [Nexus-Mods/extension-steamkit](https://github.com/Nexus-Mods/extension-steamkit)                   |
| Native side                             | SteamRE DepotDownloader 3.4.0 core + Steamkit's `DepotDownloaderNative` / `Common` (1.0.0)          |
| Install location                        | `<Vortex plugins dir>\Steamkit 409 1.0.1 <timestamp> <id>\`                                         |

It is **not bundled** with Vortex. The user must install it from the Extensions page (or from the
Nexus site page) before any extension that depends on it will work.

The extension provides:

1. A **"Steam" main page** (hotkey F1; global in the classic UI, per-game in the modern UI) holding
   the Steam Workshop browser (needs a user-supplied Steam Web API key), a **Verify Files** button
   and a **Game Versions** dialog. 0.2.2 put Verify Files on the Mods-page toolbar instead; 1.0.1
   registers no toolbar action.
2. A **game version installer**: a catalog of known Steam depot/manifest sets per game, plus
   user-added versions, which Steam downloads over the installed game (downgrade / pin a version).
3. A **Steam account keeper**: optional "Remember me on this PC", storing an encrypted login token
   in `state.confidential.account.steam`; forgotten from Settings > Interface.
4. A **developer API** of three `api.ext` methods (§3) so a game extension can run verification or
   version installs itself.

Most game extensions only need the developer API, and it is what the rest of this document covers.

---

## 2. Architecture

```text
game extension              steamkit extension (JS, Vortex process)      .NET, same process
--------------              ---------------------------------------      ------------------
api.ext.steamkit... --->    verifyFiles / installGameVersion
                              |- runSteamJob (progress + Cancel)
                              |- verifyIsSteamGame
                              |- purge-mods
                              `- runDownloader  --- node-api-dotnet --->  NativeApi.Run
                                                                            `- Exec.Run
                                                                                 |- sign in (anonymous first)
                                                                                 |- resolve depots
                                                                                 |- fetch manifests
                                                                                 |- hash (verify mode)
                            mismatched-files-dialog <-- ReportMismatch <----|
                            ticked file names -------------------------->   `- download ticked files
```

The assemblies in the extension's `dotnet\` folder are loaded into the Vortex process through
`node-api-dotnet` (`net9.0` target); there is no child process, pipe or socket. Host callbacks
(`HostCallbacks`: credentials, Steam Guard, 2FA, QR sign-in confirmation, mismatch report, progress,
sign-in record) are JS functions handed to the C# side. Dialog callbacks have no timeout — they wait
until the user answers or the run is cancelled. Only progress and sign-in bookkeeping calls give up
after 5 seconds.

`NativeApi` runs one job at a time (a `SemaphoreSlim(1, 1)`); a second call waits for the first to
finish. Each run signs in and **shuts the Steam session down at the end**, so nothing is shared
between runs except a remembered login token (§1). C# exceptions come back as a `RunResult` outcome
string, which the JS side turns into a `SteamkitError` kind (§3.5).

Sign-in order: with no username and no remembered token, the run first tries an **anonymous** login
(which only works for free / dedicated-server depots). An "account has no access" failure then opens
the sign-in dialog and the run starts over with real credentials. A rejected remembered token is
forgotten and the dialog opens the same way.

---

## 3. The developer API

```js
// in applyGame: third argument `true` = optional dependency (see §8)
context.requireExtension("Steamkit", undefined, true);
```

| Method                                                       | Since | Callback                     | Does                                                                                     |
| ------------------------------------------------------------ | ----- | ---------------------------- | ---------------------------------------------------------------------------------------- |
| `steamkitVerifyFileIntegrity(parameters, gameId, callback?)` | 0.2.x | `(err)`, optional            | With `ManifestOnly: true`: hashes game files, user picks files to restore. Without: re-downloads at once (§3.2, §4.1) |
| `steamkitGetGameVersions(gameId, callback)`                  | 1.0.1 | `(null, versions)`, required | Lists the Steam versions Steamkit can install for a game; synchronous (§3.3)             |
| `steamkitInstallGameVersion(gameId, versionId, callback)`    | 1.0.1 | `(err)`, required            | Downloads one listed version over the installed game, no confirmation dialog (§3.4)      |

With the optional dependency, a user without Steamkit simply has no such functions on `api.ext`.
Check `typeof api.ext.steamkitVerifyFileIntegrity === "function"` (and likewise for the other two)
before calling, or the call throws `TypeError: ... is not a function`.

"Required" callback means the registration calls it without optional chaining:
`steamkitGetGameVersions` throws a `TypeError` synchronously if it is omitted, and
`steamkitInstallGameVersion` raises an unhandled promise rejection once the run ends.

### 3.1 It is a callback API, not a promise API

This is the single most common integration mistake. Vortex's `registerAPI` stores the registered
function **raw** on `api.ext` (`ExtensionManager.ts`: `this.mApi.ext[key] = func`). There is no
promisification layer. The steamkit 1.0.1 registration is:

```ts
context.registerAPI(
    "steamkitVerifyFileIntegrity",
    (parameters, gameId, callback) => {
        verifyFiles(parameters, gameId).then(
            () => callback?.(null),
            (err) => {
                reportError(context.api, VERIFY_FAILED, err);
                callback?.(err);
            },
        );
    },
    { minArguments: 2 },
);
```

The registered arrow function has a block body and does not return the inner promise, so the call
**returns `undefined`**. The callback is optional (`callback?.`), so omitting it does not throw —
it just leaves the caller with no way to know when the run finished.
Consequently:

```js
// WRONG - resolves immediately, never throws, and the catch block is dead code.
try {
    await api.ext.steamkitVerifyFileIntegrity(parameters, GAME_ID);
    log("info", "verification complete"); // fires while verification is still starting up
} catch (err) {
    // unreachable
}
```

```js
// CORRECT - wrap the third-argument callback.
await new Promise((resolve, reject) =>
    api.ext.steamkitVerifyFileIntegrity(parameters, GAME_ID, (err) =>
        err ? reject(err) : resolve(),
    ),
);
```

The same applies to all three methods. Every one returns `undefined`; wrap the callback (§7 and
`snippets.js` carry wrappers for each).

`minArguments` is declared in the registration options but current Vortex ignores the field, so
it enforces nothing.

### 3.2 `steamkitVerifyFileIntegrity(parameters, gameId, callback?)`

Runs the flow in §5: Steam-install check, purge, Steam sign-in, then either a **verify** or a
**direct download** depending on `ManifestOnly` (§4.1), result notification. `gameId` is the Vortex
game id; it selects the discovery used for the Steam-install check and the profile whose deployment
is flagged afterwards.

1.0.1 copies only these fields from `parameters` onto the native `RunParameters`; any other field is
silently dropped:

```ts
interface SteamkitVerifyParameters {
    AppId: number; // required; converted to a string for the native side
    InstallDirectory: string; // required in practice: the game's discovery path
    FileList?: string; // newline-separated file names to include, absolute or relative (§4.2)
    VerifyAll?: boolean;
    ManifestOnly?: boolean;
    DepotIdList?: number[];
    ManifestIdList?: string[]; // decimal strings; ids exceed Number.MAX_SAFE_INTEGER
    Branch?: string;
    BetaBranchPassword?: string;
    Username?: string;
    Password?: string;
    RememberPassword?: boolean;
    MaxDownloads?: number;
    CellId?: number;
    LoginId?: number;
}
```

`AppId` is also what the Steam-install check uses (`verifyIsSteamGame(parameters.AppId, discovery)`),
so a wrong app id fails as "not a Steam game" before any Steam traffic.

The extension's own Verify Files button sends exactly this, with no `FileList`:

```js
{ AppId: steamAppId, VerifyAll: true, ManifestOnly: true, InstallDirectory: discovery.path }
```

| Field                   | Default    | What it does                                                                                                                                                                                         |
| ----------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AppId`                 | —          | **Required.** Missing → `failed` "No Steam app id was given". Also drives the JS Steam-install check.                                                                                                |
| `InstallDirectory`      | —          | **Required in practice.** Download target, base for relative `FileList` names, and where `.DepotDownloader\` is created (§4.4). Empty would make the downloader write to a `depots\` working folder. |
| `ManifestOnly`          | `false`    | **The verify switch.** `true` = hash the installed files and show the mismatch dialog. `false` = download straight away, no dialog (§4.1). The name is historical; no manifest text file is written. |
| `FileList`              | none (all) | Include filter of manifest file names, applied in both modes (§4.2).                                                                                                                                 |
| `VerifyAll`             | `false`    | Only affects the download step: re-checks chunks of files whose old and new manifest hashes match. Has no effect on which files are included. Harmless to set.                                      |
| `DepotIdList`           | see §4.3   | Depots to process.                                                                                                                                                                                   |
| `ManifestIdList`        | none       | Same length as `DepotIdList` (else `failed`). Pins exact manifests — this is how §3.4 installs a version. Without it each depot uses the branch's latest manifest.                                   |
| `Branch`                | `public`   | Steam branch, used when manifests are not pinned. Falls back to `public` per depot when the branch has no manifest. `BetaBranchPassword` goes with it.                                              |
| `Username` / `Password` | prompted   | Leave unset; §2 describes the sign-in order.                                                                                                                                                         |
| `RememberPassword`      | `false`    | Leave unset; the sign-in dialog's "Remember me on this PC" checkbox sets it.                                                                                                                         |
| `MaxDownloads`          | 8          | Parallel file and chunk downloads.                                                                                                                                                                   |
| `CellId`, `LoginId`     | 0 / none   | Leave unset.                                                                                                                                                                                         |

`MaxServers`, `PubFile` and `UgcId` from the 0.2.2 interface are not forwarded. `PubFile` is set
internally only for Workshop downloads from the Steam page.

### 3.3 `steamkitGetGameVersions(gameId, callback)`

Synchronous: the callback runs before the call returns, always with `err === null`.

```js
api.ext.steamkitGetGameVersions(gameId, (err, versions) => { ... });
// versions:
[
    {
        source: "builtIn", // or "user"
        version: {
            id: "1.6.640", // unique per game; the versionId for §3.4
            label: "1.6.640", // falls back to id when the catalog gives none
            depots: [{ depotId: 489831, manifestId: "4940892828028256588" }], // at least one
            branch: "beta", // optional
        },
    },
];
```

Where the list comes from:

- **Built-in catalog.** On startup (`context.once`) the extension fetches
  `https://raw.githubusercontent.com/Nexus-Mods/extension-steamkit/main/catalog.json` with a
  10-second timeout and falls back to the copy bundled in `index.js`. The catalog is keyed by Vortex
  game id, each entry `{ steamAppId, versions: [...] }`, `schemaVersion: 1`. Invalid entries are
  dropped with a `warn` log line. The 1.0.1 bundled copy covers 86 game ids, each with at least one
  version; a game in the catalog also gets its `steamAppId` from there (§6). The catalog lives in session state (`session.steamkit.builtInCatalog`), so a call made before the fetch
  settles returns built-in versions as empty.
- **User versions.** Added by the user in the Game Versions dialog, persisted in
  `persistent.steamkit.userVersions[gameId]`. The dialog accepts Steam console lines
  (`download_depot <appId> <depotId> <manifestId>`) or bare `<depotId> <manifestId>` pairs. A user
  version whose id matches a built-in one is hidden.

The method returns an empty array for a game with neither. It does not check `hideSteamKit`, the
store, or which version is installed — the extension compares installed manifests internally for
its own dialog but exposes no API for it.

### 3.4 `steamkitInstallGameVersion(gameId, versionId, callback)`

Installs one entry from §3.3 by id. The API path skips the confirmation dialog the extension's own
Game Versions dialog shows ("Vortex purges your mods, then Steam downloads this version into the game
folder. Steam may update the game again unless automatic updates are off for it."), so the caller
should confirm with the user first.

Run, in order:

1. Looks the id up in §3.3's list; an unknown id fails with kind `invalid-input`.
2. Progress notification "Installing &lt;label&gt;" with a Cancel button.
3. Resolves the app id (§6) and runs the same Steam-install check as verification.
4. Purges mods, then runs the native downloader in direct-download mode (§4.1) with `AppId`,
   `InstallDirectory` = discovery path, `DepotIdList` / `ManifestIdList` from the version's depots,
   `VerifyAll: true`, and `Branch` when the version has one. No `FileList`, so every file of those
   depots is brought to the pinned manifest. Files only in a previously recorded manifest are
   deleted; on the first Steamkit run for the game nothing is deleted (§4.4).
5. Always flags deployment as necessary (success, failure or cancel) — it never re-deploys.
6. On success: a "Game version installed" notification, then `callback(null)`.

### 3.5 Errors

Failures reach the callback as `SteamkitError` (`err.name === "SteamkitError"`) with an `err.kind`.
Before calling back, the extension has already handled the error itself:

| `err.kind`                                                                 | Extension's own handling                                                                  |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `cancelled`                                                                | Logged only. Cancelled after the purge adds "Cancelled - game files may be incomplete."   |
| `not-steam-game`                                                           | Warning notification "Must be a game installed by Steam" with a More dialog               |
| `access-denied`, `sign-in-failed`, `steam-unreachable`, `failed`, `invalid-input` | Error notification, not reportable                                                 |
| `unexpected`                                                               | Error notification, reportable                                                            |

Errors that are not `SteamkitError` are classified as `steam-unreachable` (network failures) or
`unexpected`. Because the user has already been told, a caller should log rather than show a second
notification, and should treat `cancelled` as a normal outcome.

---

## 4. Native run modes and `FileList`

Source anchors: `Exec.Run`, `Exec.DepotsToRun`, `Exec.ApplyFileList`, `Exec.FileListEntries`,
`Exec.SelectFilesToRestoreAsync`, `LocalVerification`, `ContentDownloader.TestIsFileIncluded`,
`ContentDownloader.ProcessDepotManifestAndFiles`, `InstalledVersion.ToVerify`.

### 4.1 `ManifestOnly` picks the mode

`Exec.Run` calls `BeginRun(host, parameters.ManifestOnly, ...)`, and that second argument is "verifying".
So `ManifestOnly` decides what the whole run is:

| `ManifestOnly` | Mode                | What happens                                                                                                                                                                                                                                    |
| -------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `true`         | **Verify**          | Pass 1 fetches the manifests and downloads nothing. Installed files are hashed against them. The mismatch dialog shows the result. Pass 2 downloads only the files the user ticked. Nothing differs → no dialog, no download.                     |
| `false`/unset  | **Direct download** | No hashing pass and no dialog. Every included file is brought to the target manifest at once: missing files are created, and existing ones are chunk-checked and patched. The JS side then still shows "Steam file integrity verification successful". |

For restoring files, verify mode is the safe one: it compares against the **installed** version
(§4.3) and asks before writing. Direct download with no pinned manifests moves the included files
to the branch's **latest** manifest. If Steam has an update the user has not taken, that can leave
the game with mixed versions.

### 4.2 `FileList` is an include filter, in both modes

`FileListEntries` splits the string on `\n` / `\r`. It converts every rooted (absolute) entry to a path
relative to `InstallDirectory` (`Path.GetRelativePath`) and keeps relative entries as they are. Entries
starting with `regex:` become case-insensitive regexes. `ApplyFileList` then normalises `\` to `/`
and stores the names in a case-insensitive set. `TestIsFileIncluded(name)` returns `true` when there
is no list, otherwise only for names in the set or matching a regex. `VerifyAll` plays no part in
the filter.

Consequences:

- **Absolute and relative entries both work**, case-insensitively. A listed file does **not** need to
  exist; nothing opens it up front.
- **Unlisted files are invisible.** In verify mode they are not hashed and not reported, even when
  missing. In direct-download mode they are not downloaded. To restore a file that was deleted,
  **list it**.
- An **empty string** (`FileList: ""`) is a list with no entries, not "no list". Nothing is
  included, and the run completes successfully having done nothing. Omit the field (or pass
  `undefined`) to mean "all files".
- Omitting `FileList` in verify mode hashes every file of every depot (SHA-1, 4 files in parallel,
  1 MiB reads). There is no timeout, but a large game takes as long as reading it from disk.

### 4.3 Which depots and manifests are used

`Exec.DepotsToRun`:

1. `DepotIdList` given → those depots, with `ManifestIdList` if given, otherwise each depot's latest
   manifest on `Branch`.
2. No `DepotIdList`, **verify mode** → `InstalledVersion.ToVerify`. This reads `InstalledDepots` from
   `<InstallDirectory>\..\..\appmanifest_<AppId>.acf` (the Steam library's `steamapps` folder, so
   it works only for a standard `steamapps\common\<game>` layout). If
   `<InstallDirectory>\.DepotDownloader\depot.config` is newer than the appmanifest's `LastUpdated`,
   the manifests Steamkit last installed override it.
3. Anything else → every depot of the app that matches Windows, the current architecture,
   **English** and non-low-violence, at the latest manifest of `Branch`. A non-English install
   therefore gets English language depots in this path.

In verify mode a depot is skipped entirely when **none** of its files exist on disk, so
uninstalled optional or language depots are not reported as missing. Within a depot that is present,
a listed file is a mismatch when it is missing, has the wrong size, or has the wrong SHA-1.
Extensionless files are checked like any other.

### 4.4 Files left in the game folder

Every run creates `<InstallDirectory>\.DepotDownloader\` with `depot.config` (the manifests Steamkit
installed, per depot), the downloaded manifest files, and a `staging\` subfolder. Steamkit never
removes it. It matters later in two ways:

- it can override the appmanifest in §4.3 step 2;
- on a later direct download (including a version install), files that were in the **previously
  recorded** manifest but are not in the new one, and pass the filter, are **deleted** from the game
  folder. The first Steamkit download for a game has no record, so it deletes nothing, and files
  from a newer version can be left behind after a downgrade.

Vortex sees `.DepotDownloader\` as an ordinary unmanaged folder in the game directory.

### 4.5 Changes from 0.2.2

| 0.2.2 rule                                                       | 1.0.1                                                                                       |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `FileList` = absolute paths of existing files, opened and hashed | Include filter of names; absolute or relative; may name missing files                      |
| Never list a deleted file; the missing-file branch restores it   | **List** the deleted file, or it is ignored                                                 |
| `VerifyAll: true` mandatory with `FileList`                      | `VerifyAll` has no effect on the filter                                                     |
| `ManifestOnly` only wrote a manifest text file                   | `ManifestOnly: true` **is** verify mode; without it the run downloads with no dialog        |
| Omitting `FileList` walked the folder with a 5 s timeout         | Omitting it hashes every depot file, no timeout                                             |
| Extensionless files only checked for absence                     | Hashed like any other                                                                       |
| Native exceptions swallowed → empty "success"                    | Exceptions map to `SteamkitError` kinds (§3.5); empty filter is the remaining silent no-op |
| Steam session kept until Vortex restarts                         | Session closed after every run; a remembered token avoids re-prompting                      |

---

## 5. What a verification run actually does

1. **Progress notification** "Verifying game files..." with a Cancel button. Cancel aborts the run
   and closes any open sign-in or mismatch dialog; the run then fails with kind `cancelled`.
2. **Steam-install check** (`verifyIsSteamGame`) — resolves `parameters.AppId` through
   `util.GameStoreHelper.findByAppId([AppId], 'steam')` and compares the resulting path against the
   game's discovery path after `util.getNormalizeFunc`. A mismatch (an Epic/GOG/Xbox copy, or a
   Steam copy discovered at a different path) fails with kind `not-steam-game`.
3. **Purge.** `api.events.emit('purge-mods', true, ...)` runs unconditionally, so deployed links do
   not get counted as tampered files. Purge failure aborts the run.
4. **Native run.** Loads the .NET bridge, applies the remembered Steam account if there is one,
   and calls `NativeApi.Run` with host callbacks for sign-in (password or QR code, with an optional
   "Remember me on this PC" checkbox when Windows data protection is available), Steam Guard, 2FA,
   mobile-app sign-in approval, progress, and the mismatch report.
5. **Verify mode only** (`ManifestOnly: true`, §4.1): hashing, then the mismatch dialog
   (`mismatched-files-dialog`) listing manifest-relative names. The user ticks which files to
   restore; only those are downloaded and written over the originals. In direct-download mode this
   step is skipped and the included files are downloaded straight away.
6. **`finally`:** dispatches `actions.setDeploymentNecessary(gameId, true)` — on success, failure
   and cancel alike — and dismisses the progress notification.
7. **Result notification:** no mismatches → "Steam file integrity verification successful";
   mismatches but nothing ticked → "verification finished ... Modified game files were left
   unchanged"; files restored → "Steam game files successfully restored" with a View button
   listing them.

Step 6 is worth noting — **the extension purges but never re-deploys.** After a run the user is
left with mods purged and a pending-deployment state. A game extension that calls the API should
either deploy afterwards or tell the user to. `steamkitInstallGameVersion` (§3.4) follows the same
steps 1-4 and 6.

---

## 6. Game-spec hooks

The Steam page (Workshop browser, Verify Files, Game Versions) shows for the active game when
`offersSteamFeatures` holds:

```js
// the game's Steam app id, as 1.0.1 resolves it
catalog[gameId]?.steamAppId ?? Number(game.details.steamAppId); // built-in catalog (§3.3) wins

// suppress the Steam page for a game that should not offer it
details: {
    hideSteamKit: true;
}
```

`hideSteamKit` is the only opt-out. There is no opt-in — every registered game carrying
`details.steamAppId`, or listed in the built-in catalog, gets the page once the user installs the
extension. 1.0.1 no longer reads `environment.SteamAppId`.

`hideSteamKit` only hides the page. The three `api.ext` methods ignore it, and
`steamkitVerifyFileIntegrity` takes its app id from `parameters.AppId`, not from the game spec.
`steamkitInstallGameVersion` does use the resolution above, so a game with neither a catalog entry
nor `details.steamAppId` fails it with `not-steam-game`.

---

## 7. Integration recipe

```js
const STEAMAPP_ID = "2651280";
const GAME_ID = "mygame";

function applyGame(context, gameSpec) {
    // Hard dependency: without `optional`, Vortex unloads THIS extension entirely when
    // Steamkit is not installed. Pass `true` as the third argument to make it a soft
    // dependency that only prompts the user.
    context.requireExtension("Steamkit", undefined, true);
    // ...
}

// With the soft dependency the methods are simply missing when Steamkit is not installed.
function steamkitHas(api, method) {
    if (typeof api.ext?.[method] === "function") return true;
    api.sendNotification({
        type: "warning",
        message: "Install the Steamkit extension to use this feature.",
        displayMS: 5000,
    });
    return false;
}

function deployMods(api) {
    // every Steamkit run purges and never re-deploys
    return new Promise((resolve, reject) =>
        api.events.emit("deploy-mods", (err) => (err ? reject(err) : resolve())),
    );
}

function logSteamkitError(err, what) {
    // Steamkit has already notified the user; a cancel is a normal outcome
    if (err?.kind !== "cancelled") log("warn", `${what} failed`, err?.message);
}

async function verifyGameFiles(api) {
    if (!steamkitHas(api, "steamkitVerifyFileIntegrity")) return;
    const GAME_PATH = getDiscoveryPath(api);
    const state = api.getState();

    // Steamkit refuses non-Steam copies anyway, but checking first gives a clearer message
    // than its generic "Must be a game installed by Steam" warning.
    if (state.settings.gameMode.discovered?.[GAME_ID]?.store !== "steam") {
        return api.showErrorNotification(
            "Steam verification unavailable",
            "This feature only works with the Steam version of the game.",
            { allowReport: false },
        );
    }

    const parameters = {
        AppId: +STEAMAPP_ID,
        InstallDirectory: GAME_PATH,
        // verify mode: hash against the INSTALLED version, ask the user before restoring (§4.1)
        ManifestOnly: true,
        // include filter (§4.2): only these files are checked. List them whether or not they still
        // exist - a missing listed file is reported and restored, an unlisted one is ignored.
        // Never pass "" (empty filter = nothing checked); omit FileList to check every file.
        FileList: [EXEC, "Data/example.bin"].join("\n"), // relative to InstallDirectory
        VerifyAll: true,
    };

    try {
        await new Promise((resolve, reject) =>
            api.ext.steamkitVerifyFileIntegrity(parameters, GAME_ID, (err) =>
                err ? reject(err) : resolve(),
            ),
        );
    } catch (err) {
        logSteamkitError(err, "Steam file verification");
        return;
    }
    return deployMods(api);
}

// Synchronous under the hood; the Promise wrapper keeps callers uniform.
function getSteamGameVersions(api) {
    if (typeof api.ext?.steamkitGetGameVersions !== "function") return Promise.resolve([]);
    return new Promise((resolve, reject) =>
        api.ext.steamkitGetGameVersions(GAME_ID, (err, versions) =>
            err ? reject(err) : resolve(versions ?? []),
        ),
    );
}

async function installSteamGameVersion(api, versionId) {
    if (!steamkitHas(api, "steamkitInstallGameVersion")) return;
    const listed = (await getSteamGameVersions(api)).find((entry) => entry.version.id === versionId);
    if (listed === undefined) {
        return api.showErrorNotification(
            "Game version not available",
            `Steamkit does not list version "${versionId}" for this game.`,
            { allowReport: false },
        );
    }

    // the API path has no confirmation dialog of its own
    const answer = await api.showDialog(
        "question",
        `Install ${listed.version.label}?`,
        {
            text:
                "Vortex purges your mods, then Steam downloads this version into the game folder. " +
                "Turn off automatic updates for the game in Steam, or Steam may update it again.",
        },
        [{ label: "Cancel" }, { label: "Install", default: true }],
    );
    if (answer.action !== "Install") return;

    try {
        await new Promise((resolve, reject) =>
            api.ext.steamkitInstallGameVersion(GAME_ID, versionId, (err) =>
                err ? reject(err) : resolve(),
            ),
        );
    } catch (err) {
        logSteamkitError(err, "Steam game version install");
        return;
    }
    return deployMods(api);
}
```

To restore a file the extension deliberately deleted, keep it **in** `FileList` — a listed file
that is missing shows up in the mismatch dialog. Leaving it out (the 0.2.2 advice) means it is never
checked (§4.5).

---

## 8. Constraints and gotchas

| Issue                                      | Checked on | Detail                                                                                                                                                                                                                                |
| ------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Callback, not promise                      | 1.0.1      | All three methods return `undefined`; `await` on them resolves instantly and never rejects. Wrap the callback. See §3.1.                                                                                                              |
| Methods absent without Steamkit            | 1.0.1      | With the optional dependency, `api.ext.steamkit*` is `undefined` for users who lack it. Check `typeof` first.                                                                                                                        |
| `requireExtension` is hard by default      | 1.0.1      | Omitting the third `optional` argument means the whole game extension is unloaded with a "dependency" load failure if the user has not installed Steamkit.                                                                           |
| Purge without deploy                       | 1.0.1      | Verify and version install both purge mods and only set `deploymentNecessary` (even on failure or cancel). Re-deploy yourself.                                                                                                        |
| Version install has no confirmation        | 1.0.1      | `steamkitInstallGameVersion` starts immediately. Ask the user first. See §3.4.                                                                                                                                                       |
| Steam-only, and path-matched               | 1.0.1      | The Steam library path must equal the discovery path after `util.getNormalizeFunc`. A mismatch fails with kind `not-steam-game`.                                                                                                     |
| Steam sign-in                              | 1.0.1      | Password or QR code, then Steam Guard / 2FA, in Vortex dialogs. "Remember me on this PC" keeps an encrypted login token in `state.confidential.account.steam`; otherwise the user signs in again.                                   |
| No `ManifestOnly` = no verification        | 1.0.1      | Without `ManifestOnly: true` the run downloads the included files at once (latest manifest unless pinned), shows no dialog, and still reports "verification successful". See §4.1.                                                   |
| `FileList` is a filter                     | 1.0.1      | Unlisted files are neither checked nor restored. List deleted files you want back. See §4.2.                                                                                                                                         |
| `FileList: ""` does nothing                | 1.0.1      | An empty string is an empty filter: the run completes "successfully" having checked nothing. Omit the field instead.                                                                                                                 |
| `.DepotDownloader\` in the game folder     | 1.0.1      | Created on every run and never removed. Its record overrides the appmanifest for later verifies and drives deletions on later downloads. See §4.4.                                                                                  |
| English depots without pinned depots       | 1.0.1      | With no `DepotIdList` and not in verify mode, depots are picked for English, Windows, current architecture. See §4.3.                                                                                                                |
| Non-standard library layout                | 1.0.1      | Verify-mode depot defaults read `appmanifest_<AppId>.acf` two folders above `InstallDirectory`. A game not in `steamapps\common\<folder>` falls back to all latest English depots.                                                   |
| One run at a time                          | 1.0.1      | A second call waits until the running one finishes.                                                                                                                                                                                  |

---

## 9. See also

`REGISTER_GAME.md` (`details.steamAppId` and the `hideSteamKit` flag read here).
`VORTEX_DEPLOYMENT.md` (the purge this triggers, and the `deploymentNecessary` flag it leaves set).
`NOTIFICATIONS_DIALOGS.md` (the sign-in / Steam Guard / mismatch dialogs the run raises).
`TOOLBAR_ACTIONS.md` (the `mod-icons` group 0.2.2's "Verify Files" button registered into; 1.0.1
moved the button to its Steam page).
`UNDERUSED_API_FUNCTIONS.md` (`registerAPI` / `api.ext` inter-extension calls in general).
`ERROR_CLASSES.md` (Vortex's own error classes; 1.0.1 reports failures as its own `SteamkitError`
kinds instead, §3.5).
`STEAMCHARTS_API.md` (concurrent-player history for the same appid this extension verifies files
for — an unauthenticated third-party source, no SteamKit session involved).
