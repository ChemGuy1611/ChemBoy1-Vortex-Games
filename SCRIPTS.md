# Scripts

Developer scripts for creating and documenting Vortex game extensions.

Script index: [scripts.txt](scripts.txt) — one filename per line; keep in sync when adding or removing scripts.

---

## resources/BOOTSTRAP.md

Setup guide for the script environment on a new PC. Update this file whenever any of the following change:

- Python package dependencies (`PySide6`, `Pillow`, `requests`, etc.)
- Node.js / npm dev dependencies (`package.json`)
- Windows environment variables (names, default values, or which scripts consume them)
- The location of `nexus_gamelist.json` or other external file paths
- Minimum Python or Node version requirements

File: [resources/BOOTSTRAP.md](resources/BOOTSTRAP.md)

---

## vortex_utils.py

Shared utility module imported by all other scripts. Centralizes common patterns to eliminate duplication across the script suite.

### vortex_utils.py -- Contents

| Export                                                                                              | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `REPO_ROOT`                                                                                         | Absolute path to the repository root directory                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `PCGW_API`                                                                                          | PCGamingWiki API base URL                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `PCGW_FETCH_INTERVAL`                                                                               | Seconds to sleep between PCGamingWiki page fetches (2.1, PCGW's 30 requests/minute limit). Shared by the audit PCGW cross-check and `verify_xbox_identity`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `PCGW_USER_AGENT`                                                                                   | Descriptive User-Agent sent on every PCGamingWiki request (the site returns HTTP 403 for generic library defaults)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `NEXUS_USER_AGENT`                                                                                  | Identifying User-Agent sent on every Nexus Mods v1/v3 request (repo name + URL + OS + Python version), which the Nexus API asks clients to supply. Applied via `_NEXUS_HEADERS` / `_NEXUS_V3_HEADERS`; also imported by `nexus_upload.py` and `check_nexus_api.py`. Non-Nexus hosts keep the generic browser-style agent — some of them bot-block anything else.                                                                                                                                                                                                                                                                                                                                                                      |
| `EGDATA_API`, `EGDATA_API_KEY_NAME`                                                                 | egdata.app versioned API base URL (`https://api.egdata.app/v1`) and the name of the env var holding its key (`EGDATA_API_KEY`, sent as `X-API-Key`; keys from devs.egdata.app). Every request needs the key: missing raises `RuntimeError` naming the variable, rejected = HTTP 401. Replies wrap the payload as `{"data": ..., "meta": ...}`. Limits 120 requests/minute and 100,000/month. The keyless unversioned routes (`/search/v2/search`, `/offers/{id}/items`) were marked deprecated in December 2026.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `EGDATA_SEARCH_PATH`                                                                                | egdata search path under `EGDATA_API`, `/search`. A GET with `title`, `offerType`, `limit` as a query string; hits under `data`, timeout flag at `meta.result.timedOut`. `EGDATA_SEARCH_COUNTRY` (`US`) is sent as `country`.                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `EGDATA_REQUEST_INTERVAL`, `EGDATA_TARPIT_WAIT`, `EGDATA_TARPIT_RETRIES`, `EgdataTarpitError`       | egdata pacing and bot-mitigation handling, applied to every egdata request. Each request waits `EGDATA_REQUEST_INTERVAL` (1 s). Past roughly 90 requests in a few minutes egdata tarpits the client (HTTP 204, empty body, `x-egdata-mitigation: tarpit`), and under load can answer 200 with a JSON object that is not the requested data. Its search also throttles with HTTP 429 after a few dozen requests, with no `Retry-After`. Any of these replies, a 429 that outlasts the shared short retry, or a search whose `meta.result.timedOut` is true, waits `EGDATA_TARPIT_WAIT` (30 s) and retries up to `EGDATA_TARPIT_RETRIES` (3) times, then raises `EgdataTarpitError` quoting the last body. |
| `GOGDB_BASE`                                                                                        | gogdb.org base URL (product search pages and `product.json` data files)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `GOG_PRODUCT_API`                                                                                   | api.gog.com product endpoint base URL; `/{id}?locale=en_US` returns `title` and `game_type`. Used by `verify_gog_app_id`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `MS_STORE_CATALOG_API`                                                                              | Microsoft Store display catalog base URL (`/v7.0/products/{productId}`); source of the Xbox package identity and the PC package formats                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `MS_STORE_EDGE_API`                                                                                 | Microsoft Store edge API base URL (`/v9.0/products/{productId}`); resolves a listing-page product ID to the real product ID when the display catalog carries no usable package identity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `TITLE_IMAGES_DIR`                                                                                  | Absolute path to `resources/title-images/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `BANNER_IMAGES_DIR`                                                                                 | Absolute path to `resources/banner-images/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `LISTS_DIR`                                                                                         | Absolute path to `resources/lists/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `GAME_PREFIX`                                                                                       | `"game-"` string constant                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `TEMPLATE_PREFIX`                                                                                   | `"template-"` string constant                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `HELPER_PREFIX`                                                                                     | `"helper-"` string constant                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `VORTEX_PLUGINS_DIR`                                                                                | Resolved Vortex plugins directory path (`VORTEX_PLUGINS_DIR` env var, default `C:\ProgramData\vortex\plugins`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `VORTEX_DEV_PLUGINS_DIR`                                                                            | Plugins directory of a Vortex dev build run from source (`VORTEX_DEV_PLUGINS_DIR` env var, default `%APPDATA%\@vortex\main\plugins`). Target of `deploy_to_vortex.py --dev`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `NEVER_UPLOAD_GAMES`                                                                                | `frozenset` of the game ids that are versioned and changelogged like published ones but never uploaded to Nexus (permanent test beds and personal-use builds), loaded at import from `NEVER_UPLOAD_LIST` (`resources/lists/games-never-upload.txt`, hand-maintained, the single source). A missing file raises on import. Read by `categorize_games.py` (`UNRELEASED_LIST_EXCLUDED_GAMES`), `releasable_game_ids()` and the `release_extension.py --upload` refusal |
| `DEPRECATED_GAMES`                                                                                  | `frozenset` of retired extensions that are frozen in the repo and never updated or released again, loaded at import from `DEPRECATED_LIST` (`resources/lists/games-deprecated.txt`, hand-maintained, the single source). A missing file raises on import. Read by `releasable_game_ids()`, `release_scope.py`, the `release_extension.py --upload` refusal and `audit_mod_pages.py` |
| `NEW_EXTENSION_VERSION`                                                                             | Starting version for every newly created extension and template scaffold (`"1.0.0"`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `INFO_JSON_SCHEMA_URL` | URL of the `info.json` JSON Schema published in `@nexusmods/vortex-api` (`https://unpkg.com/@nexusmods/vortex-api/schemas/info.schema.json`), written as the `$schema` key of every `info.json` |
| `read_index_js(folder)`                                                                             | Read `index.js` from a game extension folder, returns source string or `None`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `write_index_js(folder, src)`                                                                       | Write `src` to `index.js` in a game extension folder. Writes LF (`newline="\n"`) per `.editorconfig`; endings already in `src` pass through untouched                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `extract_game_id(src)`                                                                              | Extract `GAME_ID` value from `index.js` source                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `extract_steamapp_id(src)`                                                                          | Extract `STEAMAPP_ID` value from `index.js` source                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `has_real_steamapp_id(src)`                                                                         | Return `True` if `STEAMAPP_ID` is a real numeric value (not null or placeholder)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `has_any_steamapp_id(src)`                                                                          | True if any `STEAMAPP_ID`-family const (bare or suffixed, e.g. `STEAMAPP_ID1`, `STEAMAPP_ID_BFG`) has a real numeric value. Use instead of `has_real_steamapp_id` for multi-game extensions, which carry no bare id                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `extract_game_name(src)`                                                                            | Extract `GAME_NAME` value from `index.js` source                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `extract_extension_name(src)`                                                                       | Extract `EXTENSION_NAME` value from `index.js` source, or `None` if absent. The right display-name source for a `helper-*` extension -- its `GAME_NAME`, when present, names its companion game, not itself                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `roman_to_arabic(name)`                                                                             | Convert Roman numeral words to Arabic digits in a game title                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `arabic_to_roman(name)`                                                                             | Convert Arabic digit words to Roman numerals in a game title                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `name_lookup_variants(name)`                                                                        | Generate name variants for PCGamingWiki, Nexus Mods and store title lookups (title-case, numeral alternates, edition suffix stripping, franchise prefix stripping — `Tom Clancy's Ghost Recon Wildlands` also yields `Ghost Recon Wildlands` — and parenthetical-disambiguator stripping, so `God of War (2018)` also yields `God of War`; extensions add those to tell re-releases apart but no store listing carries them). Ordered original-first, loosest-last, so callers taking the first hit prefer an exact match. `_TITLE_PREFIXES` currently holds `Tom Clancy's` only; further prefixes (`Sid Meier's`, `Disney's`, `Marvel's`, …) sit commented out in the list, to be enabled once confirmed against the Nexus game list |
| `lookup_pcgamingwiki(name, debug)`                                                                  | Search PCGamingWiki for a game, returns `(page_url, page_title)` with session caching                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `pcgw_get_json(url)`                                                                                | Fetch a PCGamingWiki `api.php` URL as parsed JSON, sending `PCGW_USER_AGENT`. Use for every PCGW request instead of `http_get_json`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `classify_pcgw_path(path_str)`                                                                      | Classify one PCGamingWiki `{{Game data/config\|saves}}` Windows path string into a known Vortex base folder (`DOCUMENTS`/`LOCALAPPDATA`/`ROAMINGAPPDATA`/`LOCALLOW`/`SAVED_GAMES`/`USER_HOME`/`GAME_FOLDER`) + remaining path segments, by resolving the leading `{{p\|userprofile\|localappdata\|appdata\|game}}` token. Returns base `UNSUPPORTED` (with the raw path) for `{{p\|steam}}`/`{{p\|hkcu}}` or any path with no recognized token — those need a Steam library scan or registry read, not string parsing. Returns `None` for an empty path.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `format_pcgw_path(info)`                                                                            | Render a `classify_pcgw_path()`/`parse_pcgw_data_paths()` result as a human-readable Windows path string (e.g. `%LOCALAPPDATA%\AppData\LocalLow\Dev\Game\Config`) for review comments. `UNSUPPORTED` renders the raw wikitext path with a "set manually" note. Returns `None` for a falsy/missing info dict.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `parse_pcgw_data_paths(wikitext)`                                                                   | Parse `{{Game data/config}}` and `{{Game data/saves}}` rows out of PCGamingWiki wikitext (brace-depth scan, handles multiple OS/store rows per page), keeping only the row labeled exactly `Windows` — skips Mac/Linux rows and store-specific cloud-sync rows. Returns `{'config': classify_pcgw_path(...) result or None, 'save': same}`. Used by `new_extension.py` to comment (never auto-set) config/save placeholder lines with what PCGamingWiki found — see its "PCGW config/save path comments" section.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `parse_ue_engine_version(wikitext)`                                                                 | Parse the Unreal Engine `build=` version out of already-fetched PCGamingWiki wikitext (brace-depth scan over every `{{Infobox game/row/engine\|...}}` row, so a `\|ref=<ref>{{Refcheck\|...}}</ref>` citation between the engine name and `\|build=` doesn't get mis-split). Returns `{'engine_version': '5.4.4.0' or None, 'engine_name': 'Unreal Engine 5' or None, 'verified': bool, 'raw_build': '5.4.4' or None}` — `engine_version` is `raw_build` right-padded to 4 segments. ADVISORY ONLY like `parse_pcgw_data_paths` — PCGamingWiki's `build=` can be stale (confirmed: `game-finalfantasy7rebirth` ships `4.27.2.0`, the wiki says `4.26.0`). Used by `new_extension.py`'s `fetch_pcgw_availability` on wikitext it already has in hand.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `get_ue_engine_version(game_name, debug=False)`                                                     | Standalone entry point wrapping `lookup_pcgamingwiki` + a fresh wikitext fetch + `parse_ue_engine_version` in one call — for verifying/filling in a UE4-5 template port's `ENGINE_VERSION` constant outside `new_extension.py`'s own scaffolding flow (e.g. `python -c "from vortex_utils import get_ue_engine_version; print(get_ue_engine_version('Black Myth: Wukong', debug=True))"`). Returns the same shape as `parse_ue_engine_version()` plus `'page_url'`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `get_api_key(key_name)`                                                                             | Load an API key from env var with Windows registry fallback (HKCU, then HKLM); warns on stderr (key name only) when env and HKCU differ                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `http_get(url, headers)`                                                                            | Fetch a URL and return UTF-8 string. Retries up to 2 times on 429/5xx/network errors (2 s, 4 s delays).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `http_get_bytes(url, headers)`                                                                      | Fetch a URL and return raw bytes. Same retry behaviour as `http_get`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `http_get_json(url, headers)`                                                                       | Fetch a URL and return the parsed JSON body. Same retry behaviour as `http_get`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `zip_listing(url)`                                                                                  | Entry names of a remote zip, read from its central directory with two range requests. `None` when the URL does not serve a plain zip (zip64, or another format). |
| `SEVENZIP`                                                                                          | Path of `7z.exe`: `SEVENZIP_PATH`, else the default install folder. |
| `http_post_json(url, data, headers)`                                                                | POST a JSON-serializable dict to a URL and return parsed JSON response. Same retry behaviour as `http_get`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `egdata_search_queries(game_name)`                                                                  | Ordered title strings to try against egdata's search: every `name_lookup_variants()` alternate, exact form first, each also offered as bare words with every run of punctuation replaced by a space. The bare-word forms were needed by the retired v1 search, which returned zero results for any apostrophe, hyphen, comma or underscore; v2 matches punctuated titles and misses some bare-word forms, so they are only a fallback now.                                                                                                                                                                                                                                                                                         |
| `normalize_title_for_match(title)`                                                                  | Fold a title to bare lowercase words — drops `®`/`™`, apostrophes and all other punctuation — so store and game spellings compare equal.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `strip_edition_suffix(normalized_title)`                                                            | Drop a trailing `... Edition` phrase from an already-normalized title, so `Far Cry 5 Standard Edition` compares equal to `Far Cry 5`. Only a suffix ending in the word `edition` is removed, keeping a distinct product like `Assassin's Creed III Remastered` distinguishable from the base game.                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `store_title_matches(game_name, offer_title)`                                                       | True if a store listing title names the same game. Match is **exact after normalization** against every `name_lookup_variants()` alternate, edition suffix stripped, spaces ignored on the final compare. Substring and fuzzy-ratio matching are deliberately not used — neither can separate a game from its own sequel (`Europa Universalis V` vs `IV`) or from an unrelated title containing its name (`Borderlands` vs `Tales from the Borderlands`). Needed because every store search is fuzzy: egdata `Gate 3` -> `Realpolitiks 3`, gogdb `Hades` -> `Grimshade Soundtrack`.                                                                                                                                                   |
| `is_edition_variant_title(game_name, offer_title)`                                                  | True if a store title is the game name plus a pure edition qualifier (`Painkiller` -> `Painkiller Black Edition`). Trailing words must all come from a fixed edition vocabulary and include an anchor word (`edition`, `goty`, `remastered`, …) — a prefix test alone matches `RAGE` to `Rage of Mages II`, and a free-text `.*edition$` tail matches it to `Rage in Peace Collector's Edition`. Weaker than `store_title_matches()`; treat a hit as needing human confirmation, not a resolved ID.                                                                                                                                                                                                                                   |
| `fetch_epic_app_id(game_name)`                                                                      | Resolve `EPICAPP_ID` for a game via egdata.app (GET `/v1` search -> GET offer items -> EXECUTABLE item's `releaseInfo.appId`; needs `EGDATA_API_KEY`). Tries each `egdata_search_queries()` title in turn and takes the first result that passes `store_title_matches()`. Returns `(None, None)` only when the game is not found; network and HTTP errors (and `EgdataTarpitError`) raise, so a dead endpoint is reported instead of looking like "no Epic version".                                                                                                                                                                                                                                                                                                                  |
| `verify_epic_app_id(game_name, app_id, base_game=True)`                                             | Check an `EPICAPP_ID` that already holds a value against egdata.app; returns `(status, detail)`. `ok`: the id is on a `BASE_GAME` offer whose title passes `store_title_matches()`. `mismatch`: such an offer exists and lacks the id (detail lists its executable appIds) - a hard failure with no loose fallback, since a plain title search returns sibling games' offers and would accept a copied id. `ok-loose`: no title-matched offer, but a looser search (`BASE_GAME` first, then any type, capped at `EGDATA_LOOSE_OFFER_CAP`) found one carrying the id (detail is its title). `unverified`: none carries it. `error`: network failure. `base_game=False` (`_DEMO`, `_MCE`, `_SPACERS`) skips the strict tier.            |
| `gogdb_search(query, max_pages=4)`                                                                  | Search gogdb.org and return `[(product_id, title, type)]` across all result pages. HTML scrape, not an API: titles arrive HTML-escaped and are unescaped, results paginate (`1 of 2` — the real match can sit on page 2), and the listing's own type column (`Game`/`Package`/`DLC`) avoids a `product.json` request per candidate. Returns `[]` on any error.                                                                                                                                                                                                                                                                                                                                                                        |
| `fetch_gog_app_id(game_name, accept_edition_variant=False)`                                         | Resolve `GOGAPP_ID` from gogdb.org, returning `(product_id, title)`. Walks `name_lookup_variants()` as queries, keeps the first row passing `store_title_matches()`, prefers a `Game` row over the `Package` bundling it, and resolves a Package-only hit through `includes_games` — Vortex's `gamestore-gog` matches the registry `gameID` of the **installable game**, so a Package ID must never be written. Set `accept_edition_variant` to also take an `is_edition_variant_title()` hit. gogdb's search matches plain substrings, so `(None, None)` reliably means the game is absent from GOG.                                                                                                                                 |
| `verify_gog_app_id(game_name, product_id, base_game=True)`                                          | Check a `GOGAPP_ID` that already holds a value against `api.gog.com/products/{id}`, one request; returns `(status, detail)`. `ok`: it exists, `game_type` is `game`, and the title names the game (`store_title_matches` or `is_edition_variant_title`). `title`: a game, but the title differs (a wrong-game id, or just GOG naming; detail is the title). `not-game`: a pack or DLC - Vortex matches the installable game's id, never a package's. `not-found`: HTTP 404. `error`: network failure. `base_game=False` (`GOGAPP_ID_CLASSIC`, `_BFG`, `_MCE`...) skips the title test.                                                                                                                                                |
| `fetch_xbox_identity(xbox_url_or_id)`                                                               | Resolve `(XBOXAPP_ID, XBOXEXECNAME, XBOX_PUB_ID)` from a Microsoft Store product ID or `apps.microsoft.com/detail/<id>` URL via Microsoft's public product catalog API — no installed Game Pass copy needed. `XBOXAPP_ID` = `PackageIdentityName`; `XBOXEXECNAME` = the `ApplicationId` of the first package with a non-empty `Applications` array (an earlier package entry is often a framework dependency with none); `XBOX_PUB_ID` = the publisher-hash suffix on `PackageFamilyName`. Returns `(None, None, None)` on any failure. Store-metadata resolution, not a live read — When the listing-page ID carries no package identity, or an identity with no packages on any SKU, it follows the `storeedgefd` redirect to the real product (one cached fetch shared with `fetch_xbox_package_formats`). treat as static-verified-only until a real install confirms it.                                                                                                                                                                                                                        |
| `STEAMCMD_INFO_API`, `fetch_steam_appinfo(appid)`                                                   | Fetch Steam's appinfo record for one App ID from steamcmd.net (no key; steamdb.info shows the same data but answers scripted requests with 403). Returns the app dict (`common`, `config`, `ufs`, `depots`, `extended`) or `{}` on failure or an unknown ID. Fetch errors and token-restricted records (`_missing_token` with only `common`) are reported on stderr. See `resources/STEAMCMD_API.md`. |
| `steam_launch_exes(appinfo)`                                                                        | Windows launch executables from an appinfo record as forward-slash relative paths, best first: public-branch entries before beta-branch ones (`config.betakey`), then entries not gated on DLC ownership (`ownsdlc`), then `type: "default"`. Branch entries are ranked last, not dropped; non-Windows entries skipped. |
| `steam_cloud_saves(appinfo)`                                                                        | Windows Steam Cloud save entries as `{"root", "path"}` dicts with the Windows `ufs.rootoverrides` applied (`useinstead`, `pathtransforms`, `addpath`). Roots keep Steam's names (`gameinstall`, `WinAppDataLocal`, `WinMyDocuments`, ...). |
| `steam_game_exe(launch_exes)`, `STEAM_LAUNCHER_EXE_RE`                                              | First launch exe that is not a launcher or anti-cheat wrapper (`start_protected_game.exe`, `*_Launcher.exe`, `GameBootstrapper.exe`, ...); returns `(exec_filename, dir_parts)` or `(None, [])`. |
| `steam_cloud_folder(entry)`, `STEAM_CLOUD_STORE_FOLDERS`                                            | Folder chain before `Saved/` in a cloud save entry with store folders (`Steam`, `Epic`, ...) removed (`11bitstudios/Frostpunk2`); `None` for a non-Unreal path. |
| `steam_ue_code_name(launch_exes, cloud_saves)`, `STEAM_CODE_NAME_SURE_SOURCES`                      | Infer the Unreal project folder, returning `(name, source)`: `Binaries/` launch path, then a game-folder cloud path, then any cloud path, then the exe name; `installdir` deliberately unused. The sure-sources tuple names the two that never missed. Used by `new_extension.py` and `audit_steam_appinfo.py`. |
| `describe_steam_cloud_saves(cloud_saves)`                                                           | One-line `root/path; root/path` summary of cloud save entries, for comments and reports. |
| `fetch_xbox_package_formats(xbox_url_or_id)`                                                        | `PackageFormat` values (set of strings) of the PC-launchable packages (non-empty `Applications`) of a Microsoft Store product; same input and redirect fallback as `fetch_xbox_identity`. A console-only XVC package beside the PC one is excluded. Empty set on failure or when no PC package exists. Format predicts moddability: `MSIXVC`/`XVC` install under writable XboxGames, `EAppx`/`EAppxBundle`/`Appx` under the protected WindowsApps folder. |
| `xbox_formats_protected(formats)`                                                                   | True if every format in a `fetch_xbox_package_formats` result is in `XBOX_PROTECTED_FORMATS` (`EAppx`, `EAppxBundle`, `Appx`, `AppxBundle`): the game installs into protected WindowsApps and is unmoddable. False for an empty set, so an unknown is surfaced rather than ignored. |
| `verify_xbox_identity(game_name, app_id, exec_name, pub_id, pcgw_title, base_game=True)`            | Check an `XBOXAPP_ID` (plus its `XBOXEXECNAME` / `XBOX_PUB_ID`) against the Microsoft Store catalog; returns `(status, detail)`. With a `pub_id` it looks up the package family `<id>_<hash>` directly and compares the product title with the game name; with none, or no family hit, the game's PCGamingWiki Microsoft Store row names the product. `fetch_xbox_identity` of that product is then compared: `ok`, `title`, `mismatch` (identity name differs), `pub` (hash differs), `exec` (ApplicationId differs, separators and case folded), `not-found` (hash given, family absent), `unverifiable` (nothing to check against), `error`. `base_game=False` skips the PCGW route and the title test.                            |
| `pcgw_title_from_url(url_value)`                                                                    | PCGamingWiki page title (spaces, unquoted) from a raw `PCGAMINGWIKI_URL` const value, or `None` for `"XXX"`/absent. |
| `pcgw_page_wikitext(page_title)`                                                                    | Wikitext of a PCGW page via `action=parse`, following one `#REDIRECT`. Raises on network/parse failure. |
| `parse_pcgw_availability(wikitext)`                                                                 | `{'gog', 'epic', 'xbox'}` -> the id each `{{Availability/row}}` lists (GOG/Epic slug, Microsoft Store product id), `None` when the page has no row for that store. Accepts the aliases in use (`GOG.com`/`GOG`, `Epic Games Store`/`EGS`/`Epic`, `Microsoft Store`/`MS Store`). Shared by `new_extension.py` and the `patch_extensions.py --audit --resolve` PCGW cross-check. |
| `pcgw_epic_is_ubisoft_key(wikitext)`                                                                | True when the Epic Games Store row's DRM column names Ubisoft (`Uplay` / `Ubisoft Connect`) and not Epic: the Epic copy is only a Ubisoft Connect key, so an `EPICAPP_ID` never applies. A Ubisoft game that also runs through Epic (Anno 117 Pax Romana: `Epic Games Store, Uplay`) returns False and keeps its Epic id. False when there is no Epic row. |
| `is_ubisoft_extension(src)`                                                                         | True if an extension's `index.js` declares `UPLAYAPP_ID` with any value but `null`. Only Ubisoft games and the anvilengine / farcry / snowdropengine templates carry the const, so it is the extension-side Ubisoft signal where no PCGW page is at hand. |
| `add_to_discovery_ids(src)`                                                                         | Append `GOGAPP_ID`, `EPICAPP_ID`, `XBOXAPP_ID`, `STEAMAPP_ID_DEMO`, `UPLAYAPP_ID`, `EAAPP_ID` to `DISCOVERY_IDS_ACTIVE` (in that `DISCOVERY_ID_APPEND_ORDER`) when each has a real resolved value in src (not null, `''`, or `'XXX'`) and is not already present (a commented-out entry counts as present, so a parked store stays parked), and a constant parked by a `store-id` audit-skip marker (`is_store_id_parked`) is never added, so a release cannot bring back a store whose commented entry was dropped. The name is spliced in after the last real element on a comment-masked copy, so a trailing comma or a trailing `// note` stays where it is, and an empty array takes the name alone. Applied to a fresh `[STEAMAPP_ID]` scaffold this yields the canonical order Steam, GOG, Epic, Xbox, Demo/other. Pre-existing out-of-order arrays are left as-is.                                     |
| `log_info(game_id, msg)`                                                                            | Print `[game_id] msg`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `log_error(game_id, msg)`                                                                           | Print `[game_id] ERROR - msg`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `log_warn(game_id, msg)`                                                                            | Print `[game_id] WARNING - msg`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `log_dry(msg)`                                                                                      | Print a dry-run message (`[DRY RUN] msg`) without a game_id prefix.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `find_fn_end(src, fn_match_end)`                                                                    | Return index past the closing `}` of the JS function whose `{` is at `fn_match_end - 1`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `find_fn_body(src, func_start)`                                                                     | Public wrapper for brace-counting; returns `(body_start, body_end)` indices or `(None, None)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `run_generate_explained(game_id)`                                                                   | Run `generate_explained.js` for a game; returns `(ok: bool, detail: str)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `run_generate_explained_batch(game_ids)`                                                            | Run `generate_explained.js` for multiple game IDs in a single `node` invocation. Returns `(ok: bool, detail: str)` - `detail` is the generator's stderr, or its own `ERR`/`SKIP` lines when stderr is empty.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `run_generate_notes(game_id)`                                                                       | Run `generate_notes.js` for a game; returns `(ok: bool, detail: str)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `run_generate_notes_batch(game_ids)`                                                                | Run `generate_notes.js` for multiple game IDs in a single `node` invocation. Returns `(ok: bool, detail: str)` - `detail` is the generator's stderr, or its own `ERR`/`SKIP` lines when stderr is empty.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `run_generate_description_batch(game_ids)`                                                          | Run `generate_notes.js --description` for multiple game IDs in a single `node` invocation, refreshing each `DESCRIPTION.bbcode` install and store list. Returns `(ok: bool, detail: str)` - `detail` is the generator's stderr, or its own `ERR`/`SKIP` lines when stderr is empty.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `node_check(path)`                                                                                  | Run `node --check` on a JS file path; returns `(ok: bool, stderr: str)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `node_check_source(src)`                                                                            | Run `node --check` on an in-memory JS string (writes a temp file internally); returns `(ok, error_msg)` — `ok` is `None` if node is not on PATH                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `lint_check(path)`                                                                              | Run `npx oxlint` on a JS file (`.oxlintrc.json` auto-discovered from `REPO_ROOT`); returns `(ok: bool, output: str)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `build_arg_parser(desc, *, with_force, with_dry_run, ids_required)`                                 | Return an `ArgumentParser` with standard `GAME_ID` positional arg and `--dry-run`/`--force` flags.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `assert_is_game_id(game_id)`                                                                        | Raise `ValueError` if `game_id` starts with `template-`. Use to reject template names passed to game-only commands.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `report_node_check(game_id, ok, err)`                                                               | Print `node --check` result in standard format. No-op when `ok` and no error.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `get_discovery_ids(src)`                                                                            | Parse variable names from the spec's `discovery.ids` (quoted or unquoted keys). `ids:` is either an inline array or a bare const name such as `DISCOVERY_IDS_ACTIVE` (the form most extensions use), which is resolved to that const's array; returns list of names (e.g. `["STEAMAPP_ID", "EAAPP_ID"]`); falls back to `["STEAMAPP_ID"]`                                                                                                                                                                                                                                                                                                                                                                                             |
| `iter_game_folders(target_game_ids)`                                                                | Yield `(folder, game_id, src)` for every `game-*` folder; filtered by `target_game_ids` if given                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `releasable_game_ids(exclude=())`                                                                   | Sorted ids of the `game-*` extensions that can be uploaded to Nexus: a real Nexus page in `EXTENSION_URL`, minus `NEVER_UPLOAD_GAMES`, `DEPRECATED_GAMES` and `exclude`. The URL const is a hand-kept signal that is weak in both directions (see `is_unreleased_extension`), so confirm the list before a bulk upload. Behind `release_scope.py --ids` |
| `iter_helper_folders(target_ids)`                                                                   | Yield `(folder, helper_id, src)` for every `helper-*` folder; `helper_id` is the folder suffix, filtered by `target_ids` if given                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `REGISTER_ACTIONS`                                                                                  | List of `(label, commented_out, code[, detect_key])` tuples for standard `context.registerAction` calls; `detect_key` overrides the presence check (a plain substring; used by Config/Save entries to match any `'Open Config ...'`/`'Open Save ...'` variant and by the Nexus Mods entry to match gzdoom's per-domain labels). Without one, the label is matched in single, double or backtick quotes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `inject_register_actions(src)`                                                                      | Inject any missing `context.registerAction` entries into `applyGame()`; returns `(new_src, missing_labels)`. A live entry whose code reads a `*_URL` constant the source never declares (`STEAMDB_URL` in a game not on Steam) is left out; a commented-out declaration does not count                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `update_index_header(src, *, name, version, date)`                                                  | Replace `Name`, `Version`, and/or `Date` fields in the `index.js` header comment; returns updated source string                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `extract_index_header(src)`                                                                         | Read `Name`, `Version`, and `Date` fields from the `index.js` header comment; returns a dict with only the fields found (never sets a field to `None`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `const_value(src, var_name)`                                                                        | Extract the RHS of a `const`/`let` declaration from JS source; returns string or `None`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `is_unset(value_str)`                                                                               | Return `True` if a const RHS string is `"XXX"` or `'XXX'` (placeholder not yet filled)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `is_missing(src, var_name)`                                                                         | Return `True` if a `const`/`let` declaration for `var_name` is absent from src                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `replace_const_rhs(src, name, new_rhs, *, count=1)`                                                 | Replace the literal RHS of a `const`/`let` declaration — a quoted string or a bare literal (`null`/`undefined`/`true`/`false`/number). Store ID consts sit at `= null` until resolved, so a quoted-only pattern no-ops on exactly the case a store sweep needs. A trailing lookahead keeps the bare-literal branch from eating the first operand of an expression like `= 2 + OFFSET`. The quoted branch closes on the same quote it opened with and steps over backslash escapes (`"Assassin's Creed"` is one literal), and the new RHS is spliced in through a callable so backslashes in a Windows-path value survive. Anchored to the start of a line with MULTILINE, so only top-level declarations match                        |
| `js_string_literal(value)`                                                                          | Return `value` as a double-quoted JS string literal, escaping backslashes then double quotes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `set_or_insert(src, var_name, value, comment)`                                                      | Set `var_name` to a string: replace the literal on an existing `const`/`let` declaration (an `XXX` placeholder, `null` or a real value — never adds a second declaration), or insert the const before the `spec` block when no declaration line exists. Whether a real value may be overwritten is the caller's gate (`patch_extensions.py` checks `--force` / `--force-pcgw` first)                                                                                                                                                                                                                                                                                                                                                  |
| `XXX_PATTERN`                                                                                       | Compiled regex matching any quoted `XXX` placeholder value (e.g. `"XXX"`, `"XXX.exe"`, `"XXX_Demo"`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `is_placeholder_value(rhs)`                                                                         | Return `True` if `rhs` is a placeholder value: `"XXX"`, `"XXX.exe"`, `"XXX_Demo"`, etc. Uses `XXX_PATTERN`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `find_placeholder_vars(src)`                                                                        | Return the list of `const`/`let` variable names whose RHS is still a placeholder value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `is_real_value(v)`                                                                                  | Return `True` if `v` is a filled-in, non-empty, non-placeholder value. Returns `False` for `None`, empty string, `null`, `N/A`, `XXX*`, and `${...}` template refs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `const_decl_match(src, name)`                                                                       | Return the `re.Match` for the `const`/`let` declaration line of `name`. Useful for line-position edits.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `const_array_value(src, name)`                                                                      | Return the raw array content (between `[` and `]`) for `const NAME = [...]` via bracket-depth scanning. Returns `None` if not found.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `find_js_function(src, name)`                                                                       | Return `(fn_start, body_start, body_end)` for the named JS function. Returns `(None, None, None)` if not found.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `ensure_vortex_api_name(src, name)`                                                                 | Ensure `name` is destructure-imported from `require('vortex-api')`. Returns `(new_src, added, reason)`; a non-None `reason` means src was returned unchanged and the caller should skip the file (namespace-style import, or more than one destructure)                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `extract_extension_url(src)`                                                                        | Extract the `EXTENSION_URL` value from JS source; returns `None` if unset or not an HTTP URL                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `extract_file_group_id(src)`                                                                        | Extract the optional `FILE_GROUP_ID` integer from JS source; returns `None` if unset. Escape hatch for mods whose v3 file-update-groups list 404s                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `sanitize_game_name(name)` | Return a game name as plain ASCII with collapsed whitespace: drop `®`, `™`, `©`, fold typographic quotes, dashes and ellipsis to ASCII, strip accents (`Pokemon`), drop anything else non-ASCII (emoji). Extension names must never carry non-ASCII characters |
| `expected_info_description(names)` | The `info.json` `description` a game extension must carry: `Vortex support for <names>`, the `contributes.games` names in order, joined `A`, `A and B`, `A, B and C`. Checked by `validate_info_contributes` |
| `expected_info_name(names)` | The `info.json` `name` a game extension must carry: `Game: <names>`, joined like `expected_info_description`. Checked by `validate_info_contributes` |
| `non_ascii_names(info, index_src=None)` | One message per extension name with non-ASCII characters: `info.json` `name`, `description`, each `contributes.games` `name`, and (with `index_src`) every `GAME_NAME*` string constant in `index.js`. Values shown via `ascii()`. Used by `release_extension.py`, which aborts on any hit |
| `normalize_game_name(s)`                                                                            | Lowercase + strip right-quotes, colons, `-` separators, and extra whitespace. For fuzzy title comparison.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `list_game_ids()`                                                                                   | Return a sorted list of all `GAME_ID` values found across `game-*` extension folders                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `list_helper_ids()`                                                                                 | Return a sorted list of folder-suffix IDs for all `helper-*` folders                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `resolve_extension_folder(ext_id)`                                                                  | Resolve `ext_id` to `(folder, kind)` by trying `game-<id>` first, then `helper-<id>`; `kind` is `"game"`/`"helper"`, or `(None, None)` if neither exists. Shared by `deploy_to_vortex.py`/`release_extension.py`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `extension_prefix(kind)`                                                                            | Return `GAME_PREFIX`/`HELPER_PREFIX` for a `resolve_extension_folder()` kind                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `extension_display_name(folder, kind, src=None)`                                                    | Best-effort display name for an extension folder: `GAME_NAME` for a game; `EXTENSION_NAME` (falling back to `info.json` `"name"`) for a helper                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `iter_steam_image_targets(target_game_ids=None, force=False, target_path_fn=None)`                  | Yield `(folder, game_id, steamapp_id, game_name)` for extensions needing a Steam-sourced image                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `iter_repo_scripts()`                                                                               | Yield absolute paths of every script listed in `scripts.txt` (skips blank lines and `#` comments)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `git_show_text(ref, rel_path)` | Text of repo-relative `rel_path` at git `ref` (UTF-8, CRLF folded to LF), or `None` when it does not exist there. Reads git's object store, never the working tree. Used by `verify_propagation.py` and `check_port_equality.py --git-head`; `compare_to_head.py` keeps its own copy on purpose (it must not import the `vortex_utils` it compares). |
| `read_info_json(folder)`                                                                            | Read and parse `info.json` from an extension folder; returns the dict, or `None` if missing/invalid                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `make_info_json()` | Return an `info.json` template string for a new extension: `$schema` (`INFO_JSON_SCHEMA_URL`), id, gameId and modId `XXX`, name `Game: XXX`, version `NEW_EXTENSION_VERSION`, and a `contributes.games` entry with key, `nexusGameId` and `name` all `XXX`, laid out exactly as `json.dump(indent=2)` writes it so `bump_version.py` leaves it byte-identical |
| `validate_info_contributes(info, index_src=None, require_games=True)` | Check `info.json` `contributes` against Vortex's value rules (see `resources/REGISTER_GAME.md`). Returns `(errors, warnings)`. Errors: no `contributes` / empty `contributes.games` when `require_games` (game folders), a key that is empty or starts with `tier-0-`, a `nexusGameId` that is not a positive integer (a leftover `"XXX"`), an empty `name` or `gameUid`, a key with no matching string literal in `index_src`, a `gameEnhancements` entry that does not set exactly one of `gameUid` / `nexusGameId`, and (game folders) a `name` other than `expected_info_name(names)` or a `description` other than `expected_info_description(names)`. Warnings: an entry with no `nexusGameId` or `name`, a `registerGame` call count different from the key count, an `info.json` `gameId` that matches no entry. Used by `release_extension.py`. |
| `make_changelog()`                                                                                  | Return a `CHANGELOG.md` template string with a `NEW_EXTENSION_VERSION - 2026-XX-XX` initial entry                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `ignore_doc_glob_calls(name, quote='"')`                                                            | The two JS `path.join()` expressions that ignore one document name in an `IGNORE_CONFLICTS`/`IGNORE_DEPLOY` array: `name!(*.*)` (no extension) and `name*.{txt,md,rtf,pdf,html,htm}`. Unlike a bare `name*`, these leave mod files that only begin with the name alone. `changelog` and `readme` are written through `IGNORE_DOC_STEMS` (`change?([-_ ])log`, `read?([-_ ])me`) so a hyphen, underscore or space between the words also matches. Shared by `patch_extensions.py` and `new_template.py` |
| `add_planned_improvement(folder, bullet)`                                                           | Append a bullet under `CHANGELOG.md`'s `## Planned Improvements (Not Yet Released)` section, creating the section after the `# Changelog` header if missing and dropping a `- None Planned` or bare `- None` placeholder line. Returns `True` if written, `False` if `CHANGELOG.md` is missing or the exact bullet line is already in that section (a longer bullet containing the text, or the same text under a released version, does not count). Written atomically                                                                                                                                                                                                                                                                                     |
| `parse_changelog_latest(folder)`                                                                    | Parse `CHANGELOG.md` in a folder; returns `(version, date)` of the most recent entry (either may be `None`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `bump_semver(version, kind)`                                                                        | Bump a version string by standard semver rules — `major` `1.2.3 -> 2.0.0`, `minor` `1.2.3 -> 1.3.0`, `patch` `1.2.3 -> 1.2.4`. Raises `ValueError` on a malformed version or unknown kind                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `is_valid_semver(version)`                                                                          | Return `True` if `version` is strict `X.Y.Z` (no pre-release suffix)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `SEMVER_PATTERN`                                                                                    | Compiled regex behind `is_valid_semver()`; use the function for a boolean check                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `changelog_has_version_section(folder, version)`                                                    | Return `True` if `CHANGELOG.md` in `folder` already has a `## [version]` section; `False` if the file is missing too. Single source for this check — used by both `prepend_changelog_entry` and `bump_version.py`'s dry-run preview so the two never drift apart                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `prepend_changelog_entry(folder, version, date)`                                                    | Prepend a `## [version] - date` section to `CHANGELOG.md`, before the first existing entry. No-op if the file is missing, or if a `## [version]` section for this exact version is already present (prints a warning instead of stacking an empty stub over hand-written notes)                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `open_planned_improvements(folder)`                                                                 | Real bullet lines under `CHANGELOG.md`'s `## Planned Improvements (Not Yet Released)` (the `- None Planned` placeholder excluded), or `[]` when the file or section is missing. Read-only: `bump_version.py` prints them as a hint after a bump. This function never moves a bullet, because only items actually done this round belong in the new section (`bump_version.py --move-planned` does the moving, through `move_planned_to_version`)                                                                                                                                                                                                                                                                                                                                                                                   |
| `split_planned_bullets(folder, move_all=False)`                                                     | `(shipped, left)` bullets of `CHANGELOG.md`'s Planned Improvements, in file order. `shipped` = bullets that read as done (start `Fixed:` / `Added:` / `Changed:` / `Removed:` / `Improved:`, or `Added <thing>`), or every bullet except the `None` / `None Planned` placeholder when `move_all`. A wrapped (indented-continuation) bullet counts as one. Read-only; `([], [])` when the file or section is missing |
| `move_planned_to_version(folder, version, move_all=False)`                                          | Move the shipped Planned bullets (per `split_planned_bullets`) into the bare `## [version]` stub. Returns `(moved, left)`, or `None` when nothing could be done: no `CHANGELOG.md`, no Planned section, no such version section, or that section already has note text (never overwritten, warns). Deletes the Planned section when nothing is left in it. Written atomically. Used by `bump_version.py --move-planned` |
| `add_changelog_note(folder, version, note)`                                                         | Add one bullet to `CHANGELOG.md`'s `## [version]` section: a bare dash-only stub bullet is replaced by it, a section that already has note text gets it appended after the last bullet. A leading dash on `note` is stripped. Returns `True` if written, `False` when the file or section is missing or the bullet is already there. The last section of a file keeps a single final newline. Written atomically. Used by `bump_version.py --note` |
| `changelog_entry_is_empty(entry)`                                                                   | `True` when a changelog entry (from `nexus_upload.extract_changelog_entry`) holds only a date line and bare `-` / `*` bullets, i.e. the unfilled stub `bump_version.py` prepends. `release_extension.py` refuses such a version because it would publish blank release notes                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `unreleased_intermediate_sections(changelog_src, marker_version, version)`                          | Dated `## [X.Y.Z]` sections strictly between the `<version>.txt` marker and the version being released, newest first, as `[(ver, body_text)]`. `release_extension.py` warns with their text, because it uploads only the current version's section. The marker is not a reliable "last uploaded" signal (a packaging-only run moves it, a manual upload leaves it stale), so callers warn instead of auto-folding                                                                                                                                                                                                                                                                                                                     |
| `mutate_index_js(folder, game_id, mutator_fn, *, dry_run, changed_msg, unchanged_msg, dry_run_msg)` | Read `index.js`, apply `mutator_fn(src) -> new_src`, write back if changed. Handles all error printing. Returns `True` if changed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `mutate_text_file(path, fn, *, dry_run, atomic)`                                                    | Like `mutate_index_js` but for non-`index.js` files. Reads, applies `fn(src)->new_src`, writes atomically if changed. Returns `True` if changed. Reads in universal-newline mode, so a CRLF file comes back as LF and is rewritten as LF — use `patch_text_file` when the file's endings must survive.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `detect_eol(src)`                                                                                   | Return the line ending a text blob actually uses: `"\r\n"` if any CRLF is present, else `"\n"`. Worktree endings are not uniform — sniff, never assume.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `patch_text_file(path, replacements, *, count, dry_run)`                                            | Apply literal `(old, new)` replacements, line-ending aware. Write anchors with plain `\n`; both sides are translated to the file's own ending before matching, so one anchor fits an LF and a CRLF file alike. `count` is the required hit count per anchor (`None` = one or more); a mismatch raises `AssertionError` naming the anchor and the file's ending, so a scripted pass fails loudly instead of reporting success over a no-op. Preserves endings on the round trip.                                                                                                                                                                                                                                                       |
| `read_json(path, default)`                                                                          | Read and parse a JSON file; returns `default` (empty dict) on missing/corrupt file                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `read_gui_stats()`                                                                                  | Read the shared GUI nexus-stats JSON (`{game_id: stats_dict}`); returns `{}` on error                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `write_gui_stats(data)`                                                                             | Write the stats dict to `GUI_STATS_PATH` atomically, with `sort_keys=True`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `write_json_atomic(path, data, *, indent, sort_keys)`                                               | Write JSON atomically via tmp file + `os.replace`. Emits LF and a trailing newline, matching `.editorconfig` (`end_of_line = lf`, `insert_final_newline = true`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `dry_prefix(dry_run)`                                                                               | Return `"[DRY RUN] "` if `dry_run` is `True`, else `""`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `print_run_summary(saved, failed, skipped, *, skip_label)`                                          | Print a standardized saved / failed / skipped run summary block (separator line + counts + per-item lists)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `print_count_summary(label_counts)`                                                                 | Print a compact summary of named counters (used where saved/failed/skipped does not fit)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `run_concurrent_batch(items, worker_fn, max_workers=8)`                                             | Run `worker_fn` over `items` in a thread pool; returns `{key: result_tuple}` keyed by the first element of each result. Worker must catch its own exceptions. KeyboardInterrupt cancels every queued item (only downloads already running finish) and returns the partial batch.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `report_download_results(targets, results, label_fn, saved, failed, skipped)`                       | Classify and print results from `run_concurrent_batch` for download workers. Worker results must be `(game_id, status, source_or_none, msg_or_none)`; status one of `"ok"`, `"fail"`, `"error"`, `"skip"`. Updates `saved`/`failed`/`skipped` in-place.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `retry_failed_downloads(targets, failed, worker_fn, concurrency, saved, skipped)`                   | Retry failed downloads once via `run_concurrent_batch`; clears and rebuilds `failed` in-place; updates `saved`/`skipped`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `resize_images_to(paths_and_labels, target_wh, *, fmt, quality, dry_run)`                           | Resize images in a `(path, label)` list to `target_wh`. Returns `(resized, already_correct, missing)`. Raises `ImportError` if Pillow absent.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `find_vortex_exe()`                                                                                 | Return path to `Vortex.exe` (default install dir then PATH), or `None`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `safe_windows_dirname(name)`                                                                        | Strip characters invalid in Windows directory names (`<>:"/\|?*`) and strip whitespace                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `safe_rmtree(path, hint)`                                                                           | Remove a directory tree, retrying once on `PermissionError` after 1 second (read-only bits cleared on the retry). `hint` shown in the warning (e.g. `"close Vortex first"`). The retry swallows per-file errors, so the folder is re-checked afterwards and `PermissionError` is raised if anything is still there — a locked folder never reports success.                                                                                                                                                                                                                                                                                                                                                                           |
| `PACKAGE_EXCLUDES`                                                                                  | File-name patterns kept out of a shipped extension: the generated docs, `DESCRIPTION.bbcode`, `*.bak` and `*.zip`. `release_extension.py` leaves them out of the zip, `deploy_to_vortex.py` out of the plugins folder                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `touch_empty(path, force)`                                                                          | Create an empty file at `path` atomically. No-op if file exists and `force=False`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `find_vortex_plugin_folder(game_id, game_name, plugins_dir=None)`                                   | Return the deployed plugin folder path for `game_id` in Vortex's plugins dir. Searches `plugins_dir` when given (e.g. `VORTEX_DEV_PLUGINS_DIR`), else `VORTEX_PLUGINS_DIR` (env, default `C:\ProgramData\vortex\plugins`). Matches on the game-id folder name first, then an exact cleaned-name match against the `Vortex Extension Update - <name> v*` form, then an exact cleaned-name match against any folder, and only then substring hits (update form first, then any folder). Every exact form outranks every substring form across the whole listing, so a game id contained in another's (`reddeadredemption` in `reddeadredemption2support`, `theouterworlds` in `theouterworlds2`) cannot resolve to the longer-named extension. `_FOLDER_NAME_ALIASES` (module-level dict) contributes a hardcoded alt name per game_id as a third candidate at every tier, for the handful of extensions whose deployed folder name is an acronym/abbreviation/reorder the cleaning rules can't bridge. Returns `None` if not found.                                |
| `normalize_target_ids(arg)`                                                                         | Convert an argparse game-ID list to a set, or `None` meaning "all games"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `read_id_list(filepath)` | Read a text file; return the list of IDs: lines stripped, `#` starts a comment (whole line or after the id), empty results dropped |
| `write_id_list(filepath, game_ids)`                                                                 | Write a sorted list of IDs to a file, one per line                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `is_load_order_game(src)`                                                                           | Return `True` if `src` calls `registerLoadOrder` and is not a UE4/5 extension                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `is_merge_game(src)`                                                                                | Return `True` if `src` calls `registerMerge` (comments stripped) and is not an Unreal extension                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `has_mergemods_callback(src)`                                                                       | Return `True` if `src` gives `mergeMods` a function value rather than a boolean, and is not an Unreal extension                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `is_multi_game_extension(src)`                                                                      | Return `True` if `src` calls `context.registerGame` or `applyGame(context, ...)` more than once (comments stripped), i.e. bundles 2+ distinct games/variants behind one Nexus page                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `has_downloader_js(folder)`                                                                         | Return `True` if the extension `folder` contains a bundled `downloader.js` module                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `has_bepinexbe_downloader_js(folder)`                                                               | Return `True` if the extension `folder` contains a bundled `bepinexbe_downloader.js` module                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `has_codeberg_downloader_js(folder)`                                                                | Return `True` if the extension `folder` contains a bundled `codeberg_downloader.js` module                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `has_dropbox_downloader_js(folder)` | Return `True` if the extension `folder` contains a bundled `dropbox_downloader.js` module |
| `has_fcmodding_downloader_js(folder)`                                                               | Return `True` if the extension `folder` contains a bundled `fcmodding_downloader.js` module                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `has_gamebanana_downloader_js(folder)`                                                              | Return `True` if the extension `folder` contains a bundled `gamebanana_downloader.js` module                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `has_moddb_downloader_js(folder)`                                                                   | Return `True` if the extension `folder` contains a bundled `moddb_downloader.js` module                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `has_modworkshop_downloader_js(folder)`                                                             | Return `True` if the extension `folder` contains a bundled `modworkshop_downloader.js` module                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `has_razedmods_downloader_js(folder)` | Return `True` if the extension `folder` contains a bundled `razedmods_downloader.js` module |
| `has_thunderstore_downloader_js(folder)`                                                            | Return `True` if the extension `folder` contains a bundled `thunderstore_downloader.js` module                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `strip_js_comments(src)`                                                                            | Return `src` with `//` and `/* */` comments blanked to spaces, preserving string/template/regex literals and character offsets. Tracks `[...]` classes, so a `/` inside one does not end a regex literal                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `mask_comments_and_strings(src)`                                                                    | Fork of `strip_js_comments`: also blanks string/template/regex literal BODIES (not just comments), same length so offsets still line up 1:1. Used only to LOCATE call sites via regex — real extraction always reads the original `src` at the matched offsets. Tracks `[...]` character-class state inside a regex literal so an unescaped `/` there doesn't end the regex early (a real bug this caught in `resources/downloader/downloader.js`).                                                                                                                                                                                                                                                                             |
| `find_matching_bracket(masked, open_pos)`                                                           | Return the offset in `masked` of the `([{` at `open_pos`'s matching `)]}`, or `None` if unbalanced. `masked` should come from `mask_comments_and_strings` so a bracket inside a string/comment is never mistaken for a structural one. No current callers; kept for future codemods.                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `split_top_level_masked(masked, start, end)`                                                        | Return `[(piece_start, piece_end), ...]` offsets for `masked[start:end]` split on depth-0 commas, each trimmed of whitespace, empty pieces (a trailing comma) dropped. Offsets are meant to be sliced out of the ORIGINAL source. No current callers; kept for future codemods.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `js_files_in(folder, paths)`                                                                        | Append every top-level `*.js` file in `folder` to `paths` (sorted, non-recursive); no-op if `folder` does not exist. No current callers; kept for future codemods.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `batch_slice(items, batch)`                                                                         | Return the N-th of TOTAL contiguous alphabetical chunks of `items` (`batch='N/TOTAL'`). Used to split a big scope (e.g. all `game-*` folders) into reproducible, human-checkable codemod wave boundaries.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `audit_skip_rules(line)`                                                                            | Parse an `//!audit-skip: <rule>[,<rule>] - <reason>` marker on one source line into `{rule: reason}`. Empty when there is no marker, or the marker states no reason                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `audit_skip_lines(src, rule, *, wrapped=True)`                                                      | Return `{line number: reason}` for every line in `src` that suppresses `rule`. With `wrapped=True` a marker on a comment-only line also covers the contiguous `//` lines directly under it, so a reason wrapped over several lines still reaches the code below; `wrapped=False` returns the marker lines only (the store-id audit, which reads neighbouring text for constant names)                                                                                                                                                                                                                                                                                                                                                 |
| `store_id_skip_reason(src_lines, skip_lines, const)` | Return the `store-id` audit-skip reason covering `const`, or `None`. A marker covers a constant when it sits on a line naming it (the const declaration or the commented-out wiring line), or on a comment-only line directly above one; a marker trailing code covers only its own line |
| `is_store_id_parked(src, const)` | `True` when a `store-id` audit-skip marker covers `const` in `src`. Used by the `patch_extensions.py` store-ID resolve passes (skip re-offering a rejected candidate) and by `add_to_discovery_ids` (never re-add a parked store) |
| `AUDIT_SKIP_STORE_ID`                                                                               | Rule name (`store-id`) suppressing a store ID wiring finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `AUDIT_SKIP_FOMOD`                                                                                  | Rule name (`fomod-check`) suppressing a missing-FOMOD-guard finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `AUDIT_SKIP_PRIORITY`                                                                               | Rule name (`installer-priority`) suppressing an out-of-range installer priority finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `AUDIT_SKIP_MODPAGE`                                                                                | Rule name (`modpage-tags`) suppressing a mod-page tag-policy finding, marked on the `EXTENSION_URL` line                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `AUDIT_SKIP_STEAM_APPINFO`                                                                          | Rule name (`steam-appinfo`) parking an `audit_steam_appinfo.py` finding for one extension (marker anywhere in its `index.js`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `requires_extensions(src)`                                                                          | Return the `context.requireExtension` dependencies declared in `src` as `(name, optional)` tuples. `optional` is `True` when the call passes a third argument of `true`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `has_extension_dependency(src)`                                                                     | Return `True` if `src` declares any `context.requireExtension` dependency, hard or optional                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `has_ue4ss_load_order_parity(src)`                                                                  | Return `True` if `src` is a UE4-5 extension carrying the full `template-ue4-5` load order (detected via the `Ue4ssContextMenu` component)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `top_level_functions(src)`                                                                          | Return the set of top-level function names declared in a template/game `index.js` (`function name(...)` and `const name = (...) =>` forms, column 0)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `top_level_function_text(src, name, with_comments=False)`                                           | Source text of one top-level `function name(...)` / `async function` declaration to its closing `}` at column 0, or `None`; `with_comments=True` also takes the `//` lines directly above. A name defined twice resolves to the first definition outside a `/* */` block comment (`template-frostbite` keeps a disabled SIMPLE `installFbmod` above the live async one); a commented-only function still resolves to its commented text. Used by `splice_template_functions.py` and `audit_parity.py --bodies` |
| `bool_toggles(src)`                                                                                 | Return the set of boolean toggle `const`/`let` names declared at column 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `template_shape_diff(src, template_folder_name, toggle_exceptions)`                                 | Return `(missing_functions, extra_functions, missing_toggles, extra_toggles)` for a game's `index.js` against the named template's HEAD. Names in `toggle_exceptions` are dropped from the toggle diff in both directions                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `has_template_shape_parity(src, folder, template_folder_name, known_exceptions, toggle_exceptions)` | Return `True` if a game declares every top-level function and boolean toggle the named template's HEAD declares, and its folder is not in `known_exceptions`. Extra functions/toggles beyond the template do not fail parity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `has_family_parity(family, src, folder)`                                                            | Return `True` if an extension is at its `ShapeParityFamily`'s template shape parity: `detect_engine` reports the family's engine, the folder is not carved out, and every top-level function and boolean toggle the template's HEAD declares is present                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `ShapeParityFamily`                                                                                 | `NamedTuple` for one engine family measured against its template: `key`, `label`, `engine`, `template`, `source_list`, `parity_list`, `exceptions`, `toggle_exceptions`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `SHAPE_PARITY_FAMILIES`                                                                             | Registry of the 13 shape-based families (Unity hybrid, Anvil, Far Cry, Reloaded-II, Cobra/ACSE, Frostbite, Godot, RE Engine, RPG Maker, Snowdrop, SRMM, UE2-3, Unity UMM). `categorize_games.py` builds one parity flag list per row and `audit_parity.py` one report per row, so bringing a family under the audit is one row here. Only the Unity row exempts a toggle; only the Unity, RE Engine and Frostbite rows carry exceptions                                                                                                                                                                                                                                                                                               |
| `UNITY_PARITY_TOGGLE_EXCEPTIONS`                                                                    | Set of toggle names exempted from the Unity parity diff in both directions (`isXna`, which selects an engine variant rather than an optional subsystem)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `UNITY_PARITY_KNOWN_EXCEPTIONS`                                                                     | Dict of extension folder name -> reason, for Unity games permanently excluded from template parity by explicit user decision (e.g. `game-menace`, `game-mywintercar`, `game-hollowknightsilksong`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `REENGINE_PARITY_KNOWN_EXCEPTIONS`                                                                  | Same, for RE Engine (Fluffy) games: `game-unchartedlegacyofthievescollection`, a Naughty Dog game installed through Fluffy that is not an RE Engine title                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `FROSTBITE_PARITY_KNOWN_EXCEPTIONS`                                                                 | Same, for Frostbite games: `game-battlefield1` (frozen) and `game-dragonagetheveilguard` (own Frosty download + SDK patch family)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `GODOT_PARITY_KNOWN_EXCEPTIONS`                                                                     | Same, for Godot games: `game-roadtovostok`, a Metro Mod Loader (ModWorkshop, `.vmz`) game the template's Godot Mod Loader half does not apply to                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `is_unreleased_extension(src)`                                                                      | Return `True` if `EXTENSION_URL` holds no real Nexus page URL (missing, empty, `"XXX"`, or non-Nexus), i.e. the extension has never been published                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `parse_nexus_mod_url(url)`                                                                          | Parse a Nexus Mods URL into `(domain, mod_id)` or `None`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `nexus_v3_get(path, api_key)`                                                                       | GET a Nexus Mods v3 endpoint, with retry and `Retry-After` handling                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `fetch_vortex_extensions_feed()`                                                                    | GET the public v3 `/vortex/extensions` feed (no API key) and return the parsed response, `{"data": {"extensions": [...], "themes": [...], "translations": [...]}}`. One call lists every extension on Nexus with its published `version`, `mod_id` and (for a game extension) numeric `game_id`. Raises on a network error or an unexpected shape. Used by `load_vortex_manifest`, `refresh_extensions_feed.py` and `release_scope.py` |
| `nexus_v3_post_json(path, body, api_key)`                                                           | POST JSON to a Nexus Mods v3 endpoint, with retry and `Retry-After` handling                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `nexus_v3_patch_json(path, body, api_key)`                                                          | PATCH JSON to a Nexus Mods v3 endpoint (e.g. `/mods/{uid}`, `editMod`). Returns the parsed response body, or `{}` when it is empty: the edit routes answer `204 No Content`, which `nexus_v3_post_json` cannot parse. Not retried; raises `RuntimeError` on HTTP errors.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `nexus_list_games(api_key)`                                                                         | Fetch all approved Nexus Mods games; caches result for the process lifetime. Returns `[]` on error.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `nexus_game_id_for_domain(domain, api_key=None)`                                                    | Numeric Nexus game id (int) for a domain slug, or `None`. Tries `nexus_list_games`, then `GET /v1/games/{domain}.json` for a game the list leaves out, then Vortex's cached `nexus_gamelist.json` (`load_nexus_gamelist`). Without `api_key` only the cache is tried. Used by `new_extension.py` to stamp `info.json` `gameId`. |
| `is_valid_nexus_game_id(value)` | `True` for a numeric Nexus game id: a positive `int` (`bool` excluded). The `info.json` `gameId` rule, shared by `release_extension.py`, `release_scope.py` and `nexus_game_id_for_domain`. |
| `set_info_mod_id(folder, mod_id, dry_run=False)` | Set `info.json` `modId` to `mod_id` (the number at the end of the extension's Nexus page URL, or the string `"XXX"` for an extension with no page yet). Edits the file text in place, so key order, indentation and line endings are kept: an existing `modId` line is replaced, otherwise a line goes in after `gameId` (after `id` when there is no `gameId`). Returns `"added"`, `"updated"` or `"unchanged"`, or `None` (nothing written) when `info.json` is missing or cannot take the key. `dry_run` reports without writing. Used by `release_extension.py`. |
| `nexus_get_mod(domain, mod_id, api_key)`                                                            | Fetch Nexus v1 mod details with retry. Returns `(data_dict, rate_remaining_or_None)`. Raises on 404 / non-retryable errors.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `nexus_get_mod_files(domain, mod_id, api_key)`                                                      | Fetch a mod page's file list from Nexus v1 (`files.json`). Returns the `files` array (file_id, name, category_name, uploaded_time, size_in_bytes, etc.).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `nexus_get_file_download_link(domain, mod_id, file_id, api_key)`                                    | Get CDN mirror links for one mod file (`download_link.json`). Premium-only; raises `RuntimeError` on HTTP error (e.g. 403 for non-Premium).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `nexus_download_file(domain, mod_id, file_id, api_key, dest_path)`                                  | Download one mod file to `dest_path` via the first CDN mirror, streamed to disk. Premium-only (see above).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `nexus_graphql(query, api_key, variables)` | POST a query/mutation to the Nexus Mods v2 GraphQL API. Returns the parsed `{'data':..., 'errors':...}` body -- errors ride in the top-level `errors` array with HTTP 200, so check that too, not just exceptions. Not retried (mirrors `nexus_v3_post_json`'s POST-is-not-idempotent stance). |
| `nexus_archive_paths(entry, game_num, api_key)` | One mod file's archive contents without downloading it: `(paths, note)` from the file entry's content preview (`nexus_get_mod_files` row), else the GraphQL file index. `paths` is `None` when Nexus has no listing; `note` says which source answered or why there is none. Used by `nexus_mod_preview.py` and `mod_listings.py nexus`. |
| `nexus_file_contents(game_num, file_id, api_key)` | The GraphQL file index alone (`modFileContents`, paged 80 at a time). An empty list means the index has no entries for the file (common for recent uploads), not an empty archive. |
| `nexus_get_current_user(api_key)` | Fetch the authenticated account's identity via v1 `GET /v1/users/validate.json` (`user_id`, `key_id`, `name`, `is_premium`, ...). Retries on 429/5xx. |
| `write_text_atomic(path, entries, encoding)`                                                        | Write list-of-strings (or a single string) to `path` atomically via `.tmp` + `os.replace`. Writes LF per `.editorconfig`; endings already in `entries` pass through untouched.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `open_in_default_app(path)`                                                                         | Open `path` in the system default application (`os.startfile` on Windows).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `run_script(script_name, *args, capture=True)`                                                      | Run a Python script from `REPO_ROOT` via `sys.executable`. Returns `CompletedProcess`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `load_vortex_manifest(entries=None)`                                                                   | Return `{game_id: mod_id}` for ChemBoy1's game extensions from the public Nexus v3 `/vortex/extensions` feed (no API key), mapping the feed's numeric game ids to domains via Vortex's cached `%APPDATA%\Vortex\temp\nexus_gamelist.json`. The feed holds one extension per game, so a game whose slot belongs to another author is absent. Returns `{}` and prints a warning on any error. `CB1_NEXUS_USER_ID` is the author filter. `entries` takes an already-fetched `data.extensions` list so a caller that holds the response (`refresh_extensions_feed.py`) avoids a second fetch.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `load_nexus_gamelist()`                                                                                | Return `{domain_name: numeric game id}` from Vortex's cached `%APPDATA%\Vortex\temp\nexus_gamelist.json`. Raises when the file is missing or malformed, so the caller decides how to report it. `load_vortex_manifest()` and `refresh_extensions_feed.py` read the file through this.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `resize_pngs_in_dirs(folders, dry_run=False)`                                                       | Resize all non-64x64 PNGs in the given folders to 64x64 using Pillow.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `build_js_symbol_table(src)`                                                                        | Resolve `const`/`let` strings, template literals, `path.join()`, and variable refs in index.js source. Returns `{name: value}` dict.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `list_template_names()`                                                                             | Return sorted list of template name suffixes (e.g. `['basic', 'ue4-5', ...]`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `resolve_template_folder(name)` | On-disk template folder name for a short (`ue4-5`) or full (`template-ue4-5`) name, matched case-insensitively and returned in the folder's real spelling (`cobraengineacse` -> `template-cobraengineACSE`), or `None`. Used by `verify_propagation.py` and `splice_template_functions.py`. |
| `iter_extension_folders(*, include_templates=False)`                                                | Like `iter_game_folders()` but optionally yields `template-*` folders too.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `detect_engine(src)`                                                                                | Return a short engine/framework label (e.g. `'Unreal Engine 4/5'`, `'RE Engine'`) based on index.js source. Same detection logic as `categorize_games.py`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `detect_stores(src)`                                                                                | Return space-separated store badges from `DISCOVERY_IDS_ACTIVE` in index.js: `S` Steam, `G` GOG, `E` Epic, `X` Xbox, `U` Ubisoft, `EA` EA.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `validate_index_js(src, is_helper=False)`                                                           | Return list of issue strings: leftover `XXX`, missing `applyGame()`, missing `context.registerGame()`, missing `main()`. The `applyGame`/`registerGame` checks are skipped when `is_helper=True` -- a helper registers no game of its own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `find_registerinstaller_calls(src)`                                                                 | Return `(lineno, installer_id, priority)` for every LIVE `context.registerInstaller` call in `src`. Scans a `strip_js_comments` copy (so a disabled/example installer never collides with a live one, and the `/* ... //*/` toggle is honoured) with a multi-line pattern, so a call split over several lines or sitting behind an inline `if (...)` is found; a non-literal priority is not reported. Shared by `release_extension.py`'s duplicate-priority check and `patch_extensions.py`'s installer-priority audit.                                                                                                                                                                                                              |
| `GUI_FLAGS_PATH`                                                                                    | Absolute path to `vortex_gui_flags.json` at repo root                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `GUI_STATS_PATH`                                                                                    | Absolute path to `vortex_gui_nexus_stats.json` at repo root                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `download_exec_icon(appid, game_name, out_path)`                                                    | Download and save a 64x64 `exec.png`. Steam CDN first, SteamGridDB icon fallback.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `download_cover_art(appid, game_name, out_path, sgdb_key)`                                          | Download and save a 640x360 cover art JPEG with no title text. SteamGridDB grid/hero or Steam `library_hero.jpg`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `download_title_image(appid, game_name, out_path, sgdb_key, hero_id=None, logo_id=None)`            | Download and save a 1920x1080 title image (with logo text). SteamGridDB hero+logo composite, grid, or Steam capsule. `hero_id`/`logo_id` force a specific SteamGridDB asset instead of auto-picking by appid; a pinned asset never falls back to the grid/capsule art - if the composite cannot be built the call returns `(False, None)` and `out_path` is left untouched. Composite logo is scaled to `TITLE_LOGO_WIDTH_FRAC` (0.50) of image width, capped at `TITLE_LOGO_HEIGHT_FRAC` (0.40) of height; small native logos are upscaled.                                                                                                                                                                                                                                                                                                                                                        |
| `download_banner_image(appid, game_id, out_path, sgdb_key)`                                         | Download official SteamGridDB hero at full size. No crop or resize.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `SVG_PATH_COMMAND_RE`, `SVG_PATH_NUMBER_RE`                                                         | Tokenizers for SVG path data: `(command, raw args)` pairs, and the numbers inside the args (compact `.5.5` and exponent forms included; arc flags written without separators are not split). Shared by `render_svg.py` and `svg_to_mdi.py`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

### vortex_utils.py -- Requirements

No additional packages required (Python stdlib only).

---

## nexus_upload.py

Reusable Nexus Mods v3 upload module. Extracted from `release_extension.py`; provides the full multipart upload flow and changelog extraction with no game/extension-specific assumptions. Imported by `release_extension.py` and external scripts in other repos.

### nexus_upload.py -- Contents

| Export                                                                                                                                                                | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NEXUS_V3`                                                                                                                                                            | Base URL for the Nexus Mods v3 API                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `v3_get(path, api_key)`                                                                                                                                               | GET a Nexus v3 endpoint; returns parsed `data` field                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `v3_post_json(path, body, api_key)`                                                                                                                                   | POST JSON to a Nexus v3 endpoint; returns parsed `data` field                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `extract_changelog_entry(changelog_src, version)`                                                                                                                     | Extract the changelog entry body for `version` (date-only header + bullet list)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `FILE_DESCRIPTION_MAX` | `255`: Nexus's limit on a file version's `description` (enforced from 2026-11-23, HTTP 422 above it) |
| `fit_file_description(entry, max_len=FILE_DESCRIPTION_MAX)` | Return a changelog entry trimmed to `max_len`: unchanged when it fits, else the date line plus as many whole lines as fit and a `(+N more - see the Changelogs tab)` line (a first bullet too long on its own is cut with `...`). Never longer than `max_len`. `upload_zip` applies it to the description |
| `changelog_body(entry)` | The bullet text of a changelog entry without its leading date line |
| `mod_changelog_has_version(mod_uid, version, api_key)` | `True` when the mod's Changelogs tab already has text for `version`, `False` when not, `None` when that cannot be told (`GET /v3/mods/{uid}/changelogs`, 100 versions per page, follows `meta.total_count`). Never raises |
| `post_mod_changelog(mod_id, domain, version, entry, api_key, mod_key)` | Post the whole entry (date line + bullets) to the mod's Changelogs tab (`POST /v3/mods/{uid}/changelogs`). Skips when that version already has text, and also when the check fails: the endpoint only appends, so a duplicate could only be removed on the site, while a skipped post is fixed by re-running. Never raises; returns `posted`, `exists`, `unverified` or `failed`. `upload_zip` calls it after publishing |
| `pick_file_group(mod_id, domain, api_key, mod_key, name_hint=None, group_id_override=None)`                                                                           | Resolve mod UID via v1 API, fetch file groups via `GET /v3/mods/{uid}/files` (`mod_files[]`; the old `/file-update-groups` path is defunct), auto-select by exact-normalized name match (then substring fallback) when `name_hint` provided; raises `RuntimeError` on no match, ambiguous match, **or when `name_hint` is absent and more than one group is active** (no interactive fallback — this function's only caller, `release_extension.py`, always runs unattended, so blocking on `input()` mid-batch is a hang, not a prompt; the error names every candidate group and tells the caller to set `FILE_GROUP_ID`). Words in `_NAME_STRIP_WORDS` (default: `['addon']`) are stripped from group names before comparison. When `group_id_override` is set (from index.js `FILE_GROUP_ID`), the v1->v3 list is skipped and the group is targeted directly, with the publish name derived from the latest primary v1 file. The resolved group list is cached per `(domain, mod_id)` for the life of the process, so a mod released as several files does one uid + one group lookup rather than one pair per file. |
| `find_exact_file_group(mod_id, domain, api_key, mod_key, name_hint)` | Return the file group whose normalized name equals `name_hint`, or `None`. No substring fallback, so a file with no group of its own is never matched to a sibling whose name it contains; raises `RuntimeError` when two groups share the name. |
| `upload_parts(zip_path, presigned_urls, part_size, mod_key)`                                                                                                          | Upload zip in parts to presigned S3 URLs; returns list of ETags                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `complete_multipart(complete_url, etags)`                                                                                                                             | POST CompleteMultipartUpload XML to finalize S3 assembly                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `poll_upload_state(upload_id, api_key, mod_key)`                                                                                                                      | Poll v3 upload until state is `available`; raises on timeout                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `upload_zip(zip_path, mod_id, domain, version, description, api_key, mod_key, name_hint=None, file_category="main", group_id_override=None, update_mod_version=True, create_missing_group=False)` | Full Nexus v3 multipart upload flow: session create → part upload → complete → finalise → poll → publish version. Pass `update_mod_version=False` for secondary/addon files so only the main file sets the version shown on the mod page. `primary_mod_manager_download` is sent as `true` only for `file_category="main"` (Nexus answers HTTP 422 for any other category). With `create_missing_group=True` (needs `name_hint`) the group is resolved by `find_exact_file_group` instead of `pick_file_group`, and when no group has that name a new file group named after `name_hint` (underscores as spaces) is created from the upload via `POST /v3/mod-files`; use it for mods that ship several sibling files, so a new file is never published into another file's group.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

### nexus_upload.py -- Requirements

No additional packages required (Python stdlib only). Requires `vortex_utils.py` on `sys.path`.

---

## check_nexus_api.py

Verifies Nexus Mods v1 and v3 API response shapes against documentation. Tests read-only endpoints only — does not create or modify any data. Checks v1 mod field types, rate limit headers (presence _and_ whether the limit values still match a documented tier), v3 mod-files shape (`GET /v3/mods/{uid}/files`, including undocumented `archived_count`/`removed_count` fields), the mod-by-uid read (`GET /v3/mods/{uid}`, `getModById`: `data.id` matches and `data.description` is present), and expected error codes for dead endpoints. Defaults to `site/1960` (Fatekeeper) as the test target; pass `--domain` and `--mod-id` to test another mod. Step 8 field-validation checks (`--test-upload`) target `POST /v3/mod-files/{id}/versions`, the current endpoint since the 2026-07-24 migration off the deprecated `/mod-file-update-groups/{id}/versions` path (removed on/after 2026-09-09).

`--check-spec` adds a drift check against the live OpenAPI document at `https://api.nexusmods.com/openapi.yaml`: it diffs the path list against the catalog baked into `SPEC_KNOWN_PATHS` (which mirrors the endpoint catalog in `resources/NEXUS_MODS_API.md`), then, for every path both sides know, diffs the HTTP methods the spec lists on it against the method set recorded for that path (a new method on an already-known path, like `GET /mods/{id}` arriving beside `PATCH`, is invisible to a path diff), fails for any live `operationId` that `resources/NEXUS_MODS_API.md` does not name in backticks, compares the request-body fields of the write operations this repo sends (`createMultipartUpload`, `finaliseUpload`, `createModFileVersion`, `editMod`, plus `createUpload` for its scheduled `md5` change) against `SPEC_REQUEST_BODIES` — a new or removed field, or a field that became or stopped being required, is a `[FAIL]`, because a path diff cannot see either (`crc64nvme` arrived on `/uploads/multipart` that way) — confirms every endpoint the upload flow depends on is still present and not deprecated, and flags any deprecation that is not already documented. This is what catches endpoints being _added_ or _removed_ — the per-endpoint probes can only see the paths they already know about. When it reports drift, update both `SPEC_KNOWN_PATHS` and `resources/NEXUS_MODS_API.md` in the same pass. A path listed in `SPEC_RETIRING_PATHS` (with its scheduled removal date) is treated as an expected, not a failing, removal once that date has passed — its disappearance prints as `[INFO]` telling you to retire the `SPEC_KNOWN_PATHS` entry, instead of a permanent `[FAIL]`. The tier tally only counts `Beta`/`Experimental`/`Deprecated` badges as stability tiers; any other `x-badges` entry (e.g. a scheduled-change warning like `md5 required from 2026-12-01`) falls through to `Stable` instead of being counted as a bogus fourth tier.

`--check-spec` also compares every operation against `resources/nexus-v3-spec-baseline.json`, a generated file that is never hand-edited. Each operation is reduced to flat rows: auth schemes (`none` when a credential is optional), `x-badges`, the deprecated flag, parameters, response status codes, and every nested request and success-response field with its type, required state, nullability, enum values and `minLength` / `maxLength` / `pattern` limits (the 255-character cap on a file version `description` reached the spec unannounced, and a new limit on a field this repo sends now fails the check). A difference is one `[FAIL]` per operation, followed by `+`, `-` and `~` lines naming each changed row. This is what catches a nested field, a response field, a new status code or a change in auth, none of which the path, method and `SPEC_REQUEST_BODIES` checks can see. It does not compare descriptions, so prose such as a removal date in an operation's text is still not caught. After reviewing a change, update `resources/NEXUS_MODS_API.md` and any caller, then run `--update-spec-baseline`.

### check_nexus_api.py — Environment Variables

| Variable        | Required                                         | Description                                                                                                                                                   |
| --------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXUS_API_KEY` | Required, except with `--check-spec --spec-only` or `--update-spec-baseline` | Nexus Mods API key. Read from env var, with HKCU/HKLM registry fallback. The OpenAPI document is served unauthenticated, so the spec diff alone needs no key. |

### check_nexus_api.py — Usage

```sh
python check_nexus_api.py
python check_nexus_api.py --domain site --mod-id 1960
python check_nexus_api.py --test-upload
python check_nexus_api.py --check-spec
python check_nexus_api.py --check-spec --spec-only
python check_nexus_api.py --update-spec-baseline
```

- No arguments — runs read-only checks only.
- `--domain` / `--mod-id` — override the default test target (site/1960 Fatekeeper).
- `--test-upload` — also POSTs a 1-byte upload session to verify step 3 + step 7 shapes. Creates a dangling session that expires automatically; does not upload data or publish files.
- `--check-spec` — also diff the live OpenAPI document against the documented endpoint catalog.
- `--spec-only` — with `--check-spec`, skip the live endpoint probes and run only the spec diff. Needs no API key.
- `--update-spec-baseline` — print how the live spec differs from the recorded baseline, rewrite `resources/nexus-v3-spec-baseline.json`, and exit. Runs no other check. Needs no API key.

### check_nexus_api.py — Requirements

`PyYAML` for `--check-spec` (`pip install pyyaml`); if it is missing the check prints a `[FAIL]` and the run exits `1` (it used to print a `[WARN]` and end at `Passed: 0/0`, which looked like a clean spec check although nothing had been compared). Everything else is Python stdlib.

### check_nexus_api.py — Output

Per-check `[PASS]` / `[FAIL]` / `[WARN]` lines for: v1 mod shape (13 required fields), rate limit headers (daily + hourly limit and remaining, plus a documented-tier match), v3 mod-files shape (5 required fields + known extras), v3 mod-by-uid read (`data.id` + `data.description`), 3 dead-endpoint status codes, and (with `--test-upload`) upload session shape (step 3) + upload state shape (step 7) + step 8 field-validation against `POST /v3/mod-files/{id}/versions`. With `--check-spec`, adds spec version, path-count diff (naming any added or removed path, `[INFO]` instead of `[FAIL]` for an expected `SPEC_RETIRING_PATHS` removal), per-path method diff (naming any added or removed operation), an every-operationId-is-documented check, a request-body field + required-set check per `SPEC_REQUEST_BODIES` entry, the every-operation baseline comparison (one `[PASS]` with the operation and row counts, or one `[FAIL]` per changed operation with its changed rows), per-endpoint presence and stability tier for the upload flow, new-deprecation detection, and an operations-by-tier tally. Summary: `Passed: N/total`. Exits `0` if all pass, `1` if any fail.

---

## nexus_mod_preview.py

Prints a Nexus Mods mod's description and its file list, with each file's archive contents read from Nexus's content preview. Shows which file ships which manifest or folder layout without downloading anything — what an extension installer needs to know about a mod format — and works where the mod page refuses scripted fetches (nexusmods.com answers those with HTTP 403). When a file's content preview is missing or cannot be fetched, the listing comes from the v2 GraphQL file index instead. `--listing` writes the listings as the JSON input `replay_installers.js` reads, so a mod's archives can be replayed through an extension's installers in two commands. Read-only apart from that output file.

### nexus_mod_preview.py — Environment Variables

| Variable        | Required | Description                                                           |
| --------------- | -------- | --------------------------------------------------------------------- |
| `NEXUS_API_KEY` | Required | Nexus Mods API key. Read from env var, with HKCU/HKLM registry fallback. |

### nexus_mod_preview.py — Usage

```sh
python nexus_mod_preview.py URL [options]
python nexus_mod_preview.py DOMAIN MOD_ID [options]
python nexus_mod_preview.py DOMAIN MOD_ID --archived
python nexus_mod_preview.py DOMAIN MOD_ID --no-preview --desc-chars 0
python nexus_mod_preview.py https://www.nexusmods.com/railroader/mods/1809
python nexus_mod_preview.py railroader 1809 --no-desc --file 7723 --file 7618
python nexus_mod_preview.py stellarblade 1662 --no-desc --archived --listing atool.json
node replay_installers.js stellarblade atool.json
```

`URL` is a mod page URL; anything after the mod id (`?tab=files`, etc.) is ignored. `DOMAIN` is the Nexus game domain (the URL slug).

| Option           | Effect                                                                 |
| ---------------- | ---------------------------------------------------------------------- |
| `--archived`     | Include files in the ARCHIVED category (hidden by default).            |
| `--file ID`      | Only show this file id. Repeat for several. Shows it even if archived. |
| `--no-desc`      | Skip the mod description.                                              |
| `--no-preview`   | Skip the archive contents, list files only.                            |
| `--desc-chars N` | Truncate the description to N characters (default 5000, 0 = all).      |
| `--listing FILE` | Also write the shown files' archive listings to FILE as JSON, a list of `{name, filename, files}` (the `replay_installers.js` input). A file with no listing gets `"files": null`, which the replay skips. Not with `--no-preview`. |

### nexus_mod_preview.py — Notes

Mod and file data come from `vortex_utils.nexus_get_mod` and `nexus_get_mod_files` (v1 API, with retries). Each file's `content_preview_link` is an unauthenticated JSON manifest; the script reads its flat `files` list of `file_path` entries and falls back to the older nested `children` tree (both shapes: `resources/NEXUS_FILE_PROPERTIES.md`). The preview lists paths only — reading a manifest's contents still needs the file itself. Output is ASCII-only so it prints on any console.

Nexus builds the preview link from the archive name without escaping it, so the script percent-encodes the link before fetching (archive names with spaces used to fail with "URL can't contain control characters"). When a file has no preview link, or the fetch fails (Nexus answers 404 for many files, including most older stellarblade uploads), the listing is read from GraphQL `modFileContents` filtered by game id and file id, 80 entries per page with later pages batched as aliases, and the file's line says where the listing came from. Some recent uploads are missing from that index too; those print "no listing", which does not mean the archive is empty.

---

## nexus_mod_census.py

Counts how many mods for one Nexus game ship a given file extension, file name or folder inside their archives, or mention a term anywhere in their page text. Answers questions like "how many mods still need tool X" or "how many mods ship an `install.xml`" from the v2 GraphQL indexes without downloading anything. Read-only apart from the optional `--json` file.

### nexus_mod_census.py — Environment Variables

| Variable        | Required | Description                                                                          |
| --------------- | -------- | ------------------------------------------------------------------------------------ |
| `NEXUS_API_KEY` | Optional | Sent when found (env var, then HKCU/HKLM registry). Every query used works without it. |

### nexus_mod_census.py — Usage

```sh
python nexus_mod_census.py DOMAIN --ext .rpf [--ext .oiv]
python nexus_mod_census.py DOMAIN --file install.xml --folder lml
python nexus_mod_census.py DOMAIN --text "open\s*-?\s*iv" --list
python nexus_mod_census.py DOMAIN --ext .rpf --list --paths 3 --by-year
python nexus_mod_census.py DOMAIN --text openiv --json OUT.json
```

`DOMAIN` is the Nexus game domain (the URL slug). Give at least one term; every term flag repeats.

| Option          | Effect                                                                                                   |
| --------------- | -------------------------------------------------------------------------------------------------------- |
| `--ext EXT`     | Archive entries with this extension. Leading dot optional; matched lowercase.                            |
| `--file NAME`   | Archive entries with this exact file name, case-insensitive. `*` wildcards are not honoured by the index. |
| `--folder NAME` | Archive entries with a folder of this exact name anywhere in their path.                                 |
| `--text REGEX`  | Mods whose name, summary or full description matches REGEX, case-insensitive.                            |
| `--list`        | List every matching mod (id, upload date, downloads, name) with sample paths or text snippets.          |
| `--paths N`     | Sample archive paths per mod in `--list` / `--json` (default 2).                                         |
| `--snippets N`  | Text snippets per mod in `--list` / `--json` (default 2).                                                |
| `--by-year`     | Break each term's matching mods down by upload year.                                                     |
| `--json FILE`   | Write every term's matching mods to FILE as JSON.                                                        |
| `--allow-large` | Allow the `--text` pull for a game with more than 20,000 mods.                                           |

### nexus_mod_census.py — Notes

Archive terms query `modFileContents`, which serves at most 10,000 results per query (offset + count past that is an Elasticsearch error). A term with more entries is split into mod id ranges (`modId` GTE/LT) until each range fits, so entry and mod totals are exact; a single mod holding more than 10,000 matches is counted from its first page. The file index also covers hidden and removed mods, which the mod list omits: those count toward archive totals, are reported as "not public", and have no name or date.

Text terms pull every published mod (name, summary, full description; adult mods included) and match locally, because the server-side `description` MATCHES search is token-based and misses spelling variants. On reddeadredemption2 (6,683 mods) the pull takes about 3 minutes. Mod details for `--list`, `--by-year` and `--json` come from an OR filter of per-mod `{gameId, modId}` subfilters, 50 per request; an aliased `mod()` batch would fail entirely on the first hidden mod. Output is ASCII-only; progress goes to stderr.

---

## refresh_extensions_feed.py

Refreshes the reference snapshot of Nexus's public `GET /v3/vortex/extensions` feed in `resources/`. It overwrites `vortex-extensions-feed.json` with the live response (pretty-printed, in the form `oxfmt --check` accepts) and rewrites the generated tables in `resources/vortex-extensions-feed.md`, the block between its `feed-snapshot` markers: fetch time, extension, theme and translation counts, upload range, ChemBoy1 rows, largest authors, and how many `game-*` folders have a ChemBoy1 game row. The rest of that markdown file is hand-written and must be re-checked after a refresh. API audits read the fetch time in that file to decide when to re-run this script. The folder-coverage row and the list of folders without a ChemBoy1 row come from `load_vortex_manifest()`, so they need Vortex's cached `nexus_gamelist.json`; without it the row reads "unavailable". Each uncovered folder is listed with what the feed holds for its game (another author's row, a ChemBoy1 row of type `other`, or nothing) and the state of its `EXTENSION_URL`, which separates an extension that is not published yet (no row, URL `XXX`) from a published one the feed lacks (no row, URL set).

### refresh_extensions_feed.py — Requirements

Python standard library only. The endpoint needs no API key.

### refresh_extensions_feed.py — Usage

```sh
python refresh_extensions_feed.py
python refresh_extensions_feed.py --dry-run
```

- No arguments — fetch the feed, write the JSON, rewrite the generated tables.
- `--dry-run` — fetch and print the generated tables, write nothing.

### refresh_extensions_feed.py — Output

Prints the files it wrote, the `game-*` folders that have no ChemBoy1 game row (one line each: feed note, then `EXTENSION_URL: <state>`), and a reminder to re-check the hand-written Observations section. Exits `0` on success, `1` if the feed cannot be fetched, has an unexpected shape, or the markdown file has lost its markers; nothing is written in those cases.

---

## diff_vortex_api_typings.py

Compares published `@nexusmods/vortex-api` typings (`lib/api.d.ts`) between versions as symbol sets. The bundler reorders declarations between builds, so a line diff of two `api.d.ts` files is mostly noise; a diff of the top-level declaration names shows what was really added or removed. Per version it reports the line count, the number of top-level declarations, the number of `@deprecated` tags and the number of unresolved `@/...` alias imports. Per consecutive pair it reports whether the files are byte-identical, the added and removed declarations, and whether the set of declarations carrying `@deprecated` changed. With no arguments it compares the installed copy (`node_modules/vortex-api`) with npm `latest` and `beta`, and says whether `resources/api.d.ts` still matches the installed copy. Used by the Vortex API audit.

The typings of a given npm version and the Vortex app tag of the same number can come from different code lines (npm 2.9.0-beta.2 was built from `master`, the v2.9.0-beta.2 app tag was not), so this dates the typings only; check the app with git in the Vortex repo.

### diff_vortex_api_typings.py — Requirements

Python standard library only. Network access to `registry.npmjs.org` for any version other than `installed`. Each tarball is read in memory and only `lib/api.d.ts` is taken out of it; nothing is written unless `--save` is given.

### diff_vortex_api_typings.py — Usage

```sh
python diff_vortex_api_typings.py
python diff_vortex_api_typings.py 2.8.2 2.9.0
python diff_vortex_api_typings.py installed 2.10.0-beta.2
python diff_vortex_api_typings.py 2.9.0 beta --save DIR
python diff_vortex_api_typings.py --json 2.9.0 beta
```

- No arguments — compare `installed`, `latest` and `beta`, plus the `resources/api.d.ts` check.
- `VERSION ...` — npm versions, npm dist-tags (`latest`, `beta`) or `installed`; compared in the order given, repeats dropped.
- `--save DIR` — also write each version's `api.d.ts` to `DIR/<version>/api.d.ts`, for a line-level diff of two versions whose symbol sets match.
- `--json` — print the figures and diffs as JSON instead of the text report.

### diff_vortex_api_typings.py — Output

A table of versions (lines, symbols, `@deprecated`, `@/` imports), then one block per consecutive pair: `byte-identical`, or the added and removed symbol names and any `@deprecated` declarations that appeared or disappeared. Exits `0` on success, `1` when the registry cannot be read or a version does not exist.

---

## fetch_exec_icon.py

Scans all `game-*` extension folders and downloads a 64x64 PNG icon for any extension missing its `exec.png` file. Reads `STEAMAPP_ID` and `GAME_NAME` directly from each `index.js`. Uses `download_exec_icon` from `vortex_utils`.

### fetch_exec_icon.py — Environment Variables

| Variable              | Required | Description                                                                                                                              |
| --------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `STEAMGRIDDB_API_KEY` | Optional | SteamGridDB API key. Consumed by `vortex_utils.download_exec_icon`; used as fallback icon source when Steam CDN has no icon for the app. |

### fetch_exec_icon.py — Requirements

```sh
pip install Pillow
```

### fetch_exec_icon.py — Usage

```sh
python fetch_exec_icon.py
python fetch_exec_icon.py GAME_ID [GAME_ID ...]
python fetch_exec_icon.py --dry-run
python fetch_exec_icon.py --force
python fetch_exec_icon.py --concurrency 4
python fetch_exec_icon.py --retry-failed
```

- No arguments — scans all `game-*` folders and downloads missing icons.
- `GAME_ID [GAME_ID ...]` — only processes the listed game IDs.
- `--dry-run` — lists missing files without downloading anything.
- `--force` — re-downloads `exec.png` even if it already exists.
- `--concurrency N` — max parallel download workers (default: 8).
- `--retry-failed` — automatically retries failed downloads once after the main pass.

### fetch_exec_icon.py — Output

- Saved files are written as `exec.png` (64x64 PNG) into each extension folder.
- Extensions without a `STEAMAPP_ID` in `index.js` are skipped with a note.
- A summary of saved / failed / skipped counts is printed at the end.

---

## fetch_cover_art.py

Scans all `game-*` extension folders and downloads missing cover art, title images, or banner images. Reads `STEAMAPP_ID` directly from each `index.js` to look up art. Uses `download_cover_art`, `download_title_image`, and `download_banner_image` from `vortex_utils`.

- Default mode: downloads `{GAME_ID}.jpg` (640x360, no title text) into each extension folder.
- `--title` mode: downloads `{GAME_ID}_title.jpg` (1920x1080, with title text) to `resources/title-images/`.
- `--banner` mode: downloads `{GAME_ID}_banner.jpg` (full-size official SteamGridDB hero) to `resources/banner-images/`.

### fetch_cover_art.py — Requirements

```sh
pip install Pillow
```

### fetch_cover_art.py — Environment Variables

| Variable              | Required | Description                                                                                                                                                                                                                                                                                                                                                      |
| --------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `STEAMGRIDDB_API_KEY` | Optional | SteamGridDB API key. Consumed by `vortex_utils` download helpers. Used for higher-quality hero art in default mode. Required for `--banner` mode (no fallback available). Falls back to Steam `library_hero.jpg` in default mode if not set. In `--title` mode, used for hero+logo composite and grid art; falls back to Steam `capsule_616x353.jpg` if not set. |

### fetch_cover_art.py — Usage

```sh
python fetch_cover_art.py
python fetch_cover_art.py GAME_ID [GAME_ID ...]
python fetch_cover_art.py --dry-run
python fetch_cover_art.py --force
python fetch_cover_art.py --title
python fetch_cover_art.py --title GAME_ID [GAME_ID ...]
python fetch_cover_art.py --banner
python fetch_cover_art.py --banner GAME_ID [GAME_ID ...]
python fetch_cover_art.py --concurrency 4
python fetch_cover_art.py --retry-failed
```

- No arguments — scans all `game-*` folders and downloads missing cover art.
- `GAME_ID [GAME_ID ...]` — only processes the listed game IDs.
- `--dry-run` — lists missing files without downloading anything.
- `--force` — re-downloads even if the target file already exists.
- `--title` — fetches title images (1920x1080) to `resources/title-images/` instead of cover art.
- `--banner` — fetches full-size official hero images to `resources/banner-images/`. Requires `STEAMGRIDDB_API_KEY`.
- `--concurrency N` — max parallel download workers (default: 8).
- `--retry-failed` — automatically retries failed downloads once after the main pass.

### fetch_cover_art.py — Output

- Cover art saved as `{GAME_ID}.jpg` (640x360 JPEG) in each extension folder.
- Title images saved as `{GAME_ID}_title.jpg` (1920x1080 JPEG) in `resources/title-images/`.
- Banner images saved as `{GAME_ID}_banner.jpg` (full-size JPEG) in `resources/banner-images/`.
- Extensions without a `STEAMAPP_ID` in `index.js` are skipped with a note.
- A summary of saved / failed / skipped counts is printed at the end.
- Exit code `1` if any download failed, or if `--banner` is used without `STEAMGRIDDB_API_KEY`; `0` otherwise.

---

## make_title_image.py

Builds a single `{GAME_ID}_title.jpg` from a specific SteamGridDB hero asset (the number in a `https://www.steamgriddb.com/hero/<id>` URL), composited with the game's logo (Steam library convention: logo centered in the lower portion). Unlike `fetch_cover_art.py --title`, which auto-picks the best hero for the game's Steam appid, this lets you pin the exact hero. Reads `STEAMAPP_ID` from the game's `index.js` for the logo lookup and calls `download_title_image` from `vortex_utils` with `hero_id`/`logo_id`.

### make_title_image.py — Requirements

```sh
pip install Pillow
```

### make_title_image.py — Environment Variables

| Variable              | Required | Description                                                                                                        |
| --------------------- | -------- | ------------------------------------------------------------------------------------------------------------------ |
| `STEAMGRIDDB_API_KEY` | Required | SteamGridDB API key (env var or HKCU registry fallback via `get_api_key`). No fallback art source for this script. |

### make_title_image.py — Usage

```sh
python make_title_image.py GAME_ID --hero HERO_ID
python make_title_image.py GAME_ID --hero HERO_ID --logo LOGO_ID
python make_title_image.py GAME_ID --hero HERO_ID --dry-run
```

- `GAME_ID` — the game extension id (folder `game-<id>`; matched by the `GAME_ID` const in `index.js`).
- `--hero ID` — SteamGridDB hero asset id to use as the background (required).
- `--logo ID` — SteamGridDB logo asset id to composite (optional; default is the best official colored logo for the game's Steam appid).
- `--dry-run` — resolves appid/paths and reports without downloading or writing.

### make_title_image.py — Output

- Title image saved as `{GAME_ID}_title.jpg` (1920x1080 JPEG) in `resources/title-images/`.
- Exit code `0` on success, `1` on failure. A pinned `--hero` / `--logo` that cannot be fetched or composited is a failure: the script does not fall back to grid or capsule art, and an existing `{GAME_ID}_title.jpg` is left untouched.

---

## render_svg.py

Rasterizes an SVG file, or a single SVG path string, to PNG. Written for extension icons: the `mdi:` option on `registerMainPage` takes raw path data in a 24x24 viewBox, and this is the only way to see what a hand-scaled or vendor-traced path actually looks like before it ships. `--js-const NAME` reads the path straight out of a `const NAME = '...'` declaration in an `index.js` or a bundled module, which is how these extensions store icon paths.

### render_svg.py — Requirements

```sh
pip install svglib reportlab pycairo rlPyCairo pillow
```

Two backends, split by mode. `--path` / `--js-const` are drawn with **pycairo** through the script's own SVG path parser (`M L H V C S Q T A Z`, absolute and relative, arcs converted to beziers); `FILE.svg` goes through **svglib + reportlab renderPM**, which handles whole documents — groups, gradients, text — that the parser deliberately does not.

The split exists because svglib's path parser drops paths it cannot handle and reports nothing, so the icon renders as an empty image; `UE4SS_ICON` in `game-subnautica2/index.js` is a live example. Drawing icon paths here means a malformed path raises instead of silently vanishing, and cairo gives a real alpha channel.

reportlab 5.x also dropped its bundled `_renderPM` C backend, so `rlPyCairo` + `pycairo` are what actually draw the file-mode pixels. The pycairo wheel is self-contained on Windows — no GTK or Cairo install needed.

The path tokenizer (`SVG_PATH_COMMAND_RE` / `SVG_PATH_NUMBER_RE`) comes from `vortex_utils.py`, shared with `svg_to_mdi.py`.

### render_svg.py — Usage

```sh
python render_svg.py FILE.svg
python render_svg.py FILE.svg -o out.png --size 256
python render_svg.py FILE.svg --out out.png
python render_svg.py --path "M11 15H6L13 1V9H18L11 23V15Z" --bg none
python render_svg.py --js-const UE4SS_ICON game-subnautica2/index.js
python render_svg.py --js-const DEFAULT_MDI resources/browsers/thunderstore_browser.js --fill "#23FFB1"
```

- `FILE.svg` — SVG file to rasterize (omit when using `--path` or `--js-const`).
- `-o, --out PATH` — output PNG (default: alongside the input, or `./<name>.png`).
- `--size N` — output size in pixels (default 256). Square in the path modes; for a file it is the bounding box and the aspect ratio is preserved (a wide wordmark comes out short).
- `--path DATA` — raw SVG path data instead of a file.
- `--js-const NAME` — read the path out of `const NAME = '...'` in the given `.js` file (passed as the positional argument).
- `--viewbox "0 0 24 24"` — viewBox for `--path` / `--js-const` (default shown).
- `--fill`, `--bg` — path and background colours, **path modes only**; an SVG file keeps its own colours on a white canvas (a white-filled logo therefore looks blank — pass it through `--path` with a `--bg` instead). `--bg none` writes a transparent PNG, again path modes only, since that mode draws on a cairo ARGB surface while renderPM always paints an opaque canvas. Colours must be `#rgb` or `#rrggbb`; a name (`red`) or `#rrggbbaa` exits with an error before any file is written, rather than rendering white while the kept `.svg` carries the string as given.
- Fill rule is nonzero, matching the SVG default: a hole needs its inner subpath wound the opposite way, exactly as it would in a browser.

### render_svg.py — Output

- PNG at the requested size, plus the intermediate `.svg` next to it when rendering from a path string.
- Exit code `0` on success, `1` on a missing file, unparseable SVG, or a const the regex cannot find.

---

## svg_to_mdi.py

Rescales a vendor SVG logo's path data into the 24x24 viewBox an `mdi:` page icon takes. Browser modules trace each site's own mark for their sidebar icon (`defaults.mdi`), and a vendor file uses its own viewBox (mod.io's cog is 3478 x 3638 units, offset from the origin), so the path has to be moved and scaled first. The script reads the viewBox and path(s), fits the artwork into the target size minus padding, centres it and prints the new path data: absolute coordinates are scaled and shifted, relative ones only scaled, arc radii scaled with their flags kept. It reproduces the `DEFAULT_MDI` shipped in `modio_browser.js` exactly.

`transform=` attributes are not applied - the script warns when it sees one, and `--translate X Y` covers the plain-translate case (ModWorkshop's logo carries `translate(-23.375834,-34.820791)`).

### svg_to_mdi.py — Requirements

Python standard library plus `vortex_utils.py` (`SVG_PATH_COMMAND_RE`, `SVG_PATH_NUMBER_RE`). `--render` additionally needs `render_svg.py`'s packages.

### svg_to_mdi.py — Usage

```sh
python svg_to_mdi.py FILE.svg [--path-index N ...] [--translate X Y] [--pad P] [--size S] [--decimals D] [--js-const NAME] [--render PNG]
python svg_to_mdi.py modio-cog-white.svg
python svg_to_mdi.py mws_logo_white.svg --path-index 0 --translate -23.375834 -34.820791
python svg_to_mdi.py logo.svg --js-const DEFAULT_MDI --render icon.png
```

- `FILE.svg` — vendor SVG with a `viewBox` and one or more `<path d="...">` elements.
- `--path-index N` — use only path N (0-based, repeatable); default is every path, joined. A multi-colour logo usually has one monochrome outline path worth keeping.
- `--translate X Y` — translate applied to the source coordinates before scaling.
- `--pad P` — margin left inside the target box (default 0.5).
- `--size S` — target viewBox size (default 24).
- `--decimals D` — decimal places (default 2).
- `--js-const NAME` — print `const NAME = "...";` instead of bare path data.
- `--render PNG` — also render the result at 256 px through `render_svg.py`. An icon is always looked at before it ships.

### svg_to_mdi.py — Output

- The rescaled path data (or const declaration) on stdout; the transform warning on stderr.
- Exit code `1` when the file has no viewBox, no paths, or a malformed path.

---

## modio_listings.py

Lists what is inside a mod.io game's most popular mod archives without downloading them. For each mod it takes the live file for one platform (mod.io keeps one per platform, and a mod's default file can be another platform's build: Abiotic Factor's is the PS5 one), then reads only the zip's central directory with two HTTP range requests, so even 2 GB archives list in about a second. Uses mod.io's keyless website endpoint (`https://mod.io/v1` with `X-Modio-Origin: web`); see `resources/MODIO_API.md`.

Its JSON output is the input of `replay_installers.js`, which shows which of an extension's installers would claim each archive.

### modio_listings.py — Requirements

Python standard library plus `vortex_utils.py` (`http_get_json`, `zip_listing`). No API key.

### modio_listings.py — Usage

```sh
python modio_listings.py GAME [--count N] [--platform P] [--out FILE]
python modio_listings.py stalker2 --count 40
python modio_listings.py abiotic-factor --out abiotic.json
python modio_listings.py 12104
```

- `GAME` — the game's mod.io `name_id` (the slug in `https://mod.io/g/<slug>`) or its numeric id.
- `--count N` — mods to list, most popular first (default 20).
- `--platform P` — mod.io platform whose live file is listed (default `windows`).
- `--out FILE` — output JSON (default `modio_listings_<name_id>.json` in the current folder).

### modio_listings.py — Output

- One line per mod: entry count, `not a plain zip` (7z, rar, zip64), the HTTP error, or `unreachable` (a timed-out CDN read is recorded and the run continues).
- JSON list of `{ modId, name, filename, size, files }`, where `files` is the archive's entry paths (`/`-separated, directories included) or `null` when it could not be read.
- Exit code `1` when the game is not found on mod.io.
- A run stopped part-way (Ctrl-C, or the mod list request failing) still writes the JSON with the mods listed so far, then exits `1`. A mod whose archive or API reply cannot be parsed is recorded as `unreadable` with `"files": null`.
- The default output name is gitignored at the repo root.

---

## mod_listings.py

Lists what is inside a GameBanana, ModWorkshop or Nexus Mods game's most downloaded mod archives, so an extension's installers can be judged against real mods: a browser page before it is built, or a coverage check of a game's Nexus mods. Its JSON has the same shape as `modio_listings.py` and is the input of `replay_installers.js`.

GameBanana and ModWorkshop: a zip is read through its central directory with two range requests, whatever its size. Neither site has a listing endpoint and GameBanana mods are often rar or 7z, which range requests cannot read, so those are downloaded up to the size limits into a new empty temp folder, listed with 7-Zip's list command, and deleted. Nothing is extracted or run, and the mod's own file name is never used on disk.

Nexus Mods: nothing is downloaded. The top mods by downloads come from the v2 GraphQL API, and each mod's current files (MAIN, OPTIONAL and MISCELLANEOUS; old versions and archived files are skipped) are listed from Nexus's content preview, or from the GraphQL file index when the preview is missing or 404s (`vortex_utils.nexus_archive_paths`, the same lookup `nexus_mod_preview.py` uses). A mod gets one row per current file, named `<modId> [<fileId>] <file name> <version>`, with the Nexus file name as `filename`. `--max-mb` and `--budget-mb` do not apply.

### mod_listings.py — Requirements

Python standard library, `vortex_utils.py` (`http_get_json`, `zip_listing`, `SEVENZIP`, plus the Nexus helpers for `nexus`) and 7-Zip for `gamebanana` / `modworkshop`. `nexus` needs `NEXUS_API_KEY` (env var or registry) and no 7-Zip; the other two need no key.

### mod_listings.py — Usage

```sh
python mod_listings.py gamebanana 21179 --count 20
python mod_listings.py modworkshop mewgenics --out mewgenics.json
python mod_listings.py gamebanana 23494 --max-mb 100 --budget-mb 500
python mod_listings.py nexus reddeadredemption2 --count 100
```

- `SITE` — `gamebanana`, `modworkshop` or `nexus`.
- `GAME` — GameBanana game id, ModWorkshop `short_name` or numeric id (`audit_modules.py --sites` prints both), or the Nexus domain (URL slug, `nexusmods.com/reddeadredemption2` -> `reddeadredemption2`).
- `--count N` — how many mods to list, most downloaded first. Default 20.
- `--max-mb N` — largest rar/7z to download. Default 50.
- `--budget-mb N` — total rar/7z download for the run. Default 300.
- `--out FILE` — output path. Default `mod_listings_<SITE>_<GAME>.json` in the current folder.

GameBanana's newest archive is the one listed: authors using Reloaded-II's updater also upload a release metadata `.json` beside each archive, sometimes newer than it.

### mod_listings.py — Output

- The game's name, so a wrong id shows, then one line per mod: entry count, or why it could not be listed (over a limit, not an archive, the HTTP error, unreachable).
- A summary of mods listed and megabytes downloaded.
- JSON list of `{ modId, name, filename, size, files }`, where `files` is the archive's entry paths (`/`-separated, directories ending in `/`) or `null` when it could not be read.
- Exit code `1` when the game is not found or 7-Zip is missing.
- A run stopped part-way (Ctrl-C, or the site's mod list failing) still writes the JSON with the mods listed so far, then exits `1`. A mod whose archive or API reply cannot be parsed is recorded as `unreadable` with `"files": null`.
- The default output name is gitignored at the repo root.

Set `SEVENZIP_PATH` when 7-Zip is not in its default folder.

---

## fetch_nexus_stats.py

Fetches endorsement count, unique download count, active file-update-group IDs, and the newest MAIN file's version and upload time (`main_file_version`, `main_file_uploaded`: when each extension was last released) from the Nexus Mods v1/v3 APIs for every `game-*` and `helper-*` extension with a valid `EXTENSION_URL` (i.e., a `nexusmods.com` URL). Results are cached to `vortex_gui_nexus_stats.json` at the repo root (gitignored). The GUI dashboard reads this file and displays the stats in the `End` and `DL` columns.

Extensions with placeholder `EXTENSION_URL = "XXX"` are silently skipped.

### fetch_nexus_stats.py — Requirements

No additional packages required (Python stdlib only). Requires `nexus_upload.py` on `sys.path` (included in this repo).

### fetch_nexus_stats.py — Environment Variables

| Variable        | Required | Description                                                          |
| --------------- | -------- | -------------------------------------------------------------------- |
| `NEXUS_API_KEY` | Required | Nexus Mods API key. Not needed for `--dry-run` or `--report-groups`. |

### fetch_nexus_stats.py — Usage

```sh
python fetch_nexus_stats.py
python fetch_nexus_stats.py EXT_ID [EXT_ID ...]
python fetch_nexus_stats.py --dry-run
python fetch_nexus_stats.py --force
python fetch_nexus_stats.py --max-age 7
python fetch_nexus_stats.py --prune [--dry-run]
python fetch_nexus_stats.py --report-groups
```

- No arguments — fetches stats for all extensions missing from the cache (including those missing `file_groups`).
- `EXT_ID [EXT_ID ...]` — only processes the listed game or helper IDs.
- `--dry-run` — lists extensions that would be fetched (or entries to prune) without making changes. Works without `NEXUS_API_KEY`.
- `--force` — re-fetches stats even if already cached.
- `--max-age DAYS` — re-fetches entries older than `DAYS` days (ignored when `--force` is set).
- `--prune` — removes cache entries for game/helper IDs no longer present in the repo, then exits. Combine with `--dry-run` to preview.
- `--report-groups` — prints all extensions with more than one active file-update group from the cache, then exits. No API calls; works without `NEXUS_API_KEY`.

### fetch_nexus_stats.py — Output

- Results written to `vortex_gui_nexus_stats.json` (single atomic write at the end of the run).
- Each entry includes `endorsements`, `unique_downloads`, `total_downloads`, `mod_name`, `mod_version`, `fetched_at` (epoch seconds), `uid` (Nexus internal UID), `file_groups` (list of `{id, name}` for active file-update groups), and `error` (null on success, "404" if not found).
- Prints `endorsements`, `unique_downloads`, and `groups=N` (when groups > 0) per game while running, with the daily API rate limit remaining.
- Rate limit is checked after each call; stops early if fewer than 6 requests remain.
- Summary block at the end: `Updated: N`, then `Failed : N` with the failed ids when any failed, then `Daily remaining: N` when known - separate lines.
- Multi-group report printed after every fetch run: lists all extensions with more than one active file-update group.

---

## new_template.py

Creates a new Vortex extension template from one or more existing game extensions. The primary game's `index.js` is copied and all game-specific constants are replaced with `"XXX"` placeholders. Tool icon PNGs (excluding `exec.png`) are copied. Adds the new template to the `TEMPLATES` list in `new_extension.py` automatically.

### new_template.py — Requirements

No additional packages required (Python stdlib only).

### new_template.py — Usage

```sh
python new_template.py TEMPLATE_NAME GAME_ID [GAME_ID ...]
python new_template.py TEMPLATE_NAME GAME_ID [GAME_ID ...] --dry-run
python new_template.py TEMPLATE_NAME GAME_ID [GAME_ID ...] --force
python new_template.py TEMPLATE_NAME GAME_ID [GAME_ID ...] --diff
```

The first `GAME_ID` is the primary source — its `index.js` is copied and stripped. Additional `GAME_ID`s are listed in the output as reference sources but not processed.

### new_template.py — Options

| Flag        | Effect                                                                             |
| ----------- | ---------------------------------------------------------------------------------- |
| `--dry-run` | Print actions without writing files or updating `new_extension.py`.                |
| `--force`   | Overwrite existing template folder.                                                |
| `--diff`    | Show unified diff vs. existing template (or full output if new). No files written. |

`--diff` and `--force` are mutually exclusive; passing both is an error.

### new_template.py — Examples

```sh
python new_template.py anvilengine ghostreconbreakpoint
python new_template.py anvilengine ghostreconbreakpoint assassinscreedorigins
python new_template.py myengine mygame --dry-run
```

### new_template.py — What It Creates

```text
template-{TEMPLATE_NAME}/
    index.js          primary game's index.js with XXX substitutions
    info.json         fresh standard template format ($schema, id, gameId, modId and contributes placeholders XXX)
    CHANGELOG.md      fresh standard format
    1.0.0.txt         empty version marker file
    *.png             tool icon PNGs from primary game (exec.png excluded)
```

### new_template.py — XXX Substitutions Applied

| Constant                                                           | Rule                                                                                       |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `GAME_ID`, `GAME_NAME`, `GAME_NAME_SHORT`                          | Always -> `"XXX"`                                                                          |
| `EXEC`, `EXEC_NAME`                                                | Always -> `"XXX"`                                                                          |
| `STEAMAPP_ID`, `PCGAMINGWIKI_URL`, `EXTENSION_URL`                 | Always -> `"XXX"`                                                                          |
| `EAAPP_ID`, `UPLAYAPP_ID`, `GOGAPP_ID`, `EPICAPP_ID`, `XBOXAPP_ID` | Non-empty string -> `"XXX"`; empty string `""` -> `null`; already `null` -> left as `null` |
| Header comment `Name`, `Version`, `Date`                           | Reset to `XXX`, `1.0.0`, `2026-XX-XX`                                                      |

After substitution the script prints two review sections:

- **Contains original GAME_ID** — string constants whose value embeds the original GAME_ID (e.g. `"gameid-binaries"`). These should be converted to a JS template literal using `${GAME_ID}` or replaced with `"XXX"`.
- **Manual review** — other string constants with values over 10 characters that aren't path fragments, globs, or executable names. Confirm each is intentional (framework-generic) or replace with `"XXX"`.

Inline strings inside `path.join()` calls and `winapi.RegGetValue()` arguments are not auto-detected — check those manually.

### new_template.py — Fixup Passes

After substitutions, the processed `index.js` is augmented with standard structure and utility code that may be missing from older game extensions. Each pass is idempotent — it checks whether the item already exists before injecting. Applied fixups are listed in the output; already-present items are silently skipped.

| Fixup                                                                                                                                                                                                                                                                          | Injection point                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Feature toggles block (`hasLoader`, `hasXbox`, `multiExe`, `multiModPath`, `allowSymlinks`, `needsModInstaller`, `rootInstaller`, `fallbackInstaller`, `setupNotification`, `hasUserIdFolder`, `debug`)                                                                        | After `EXTENSION_URL` constant                                                                           |
| Missing store ID constants: `GOGAPP_ID = null`, `XBOXAPP_ID = null`, `XBOXEXECNAME = "XXX"`                                                                                                                                                                                    | After `EPICAPP_ID` or `STEAMAPP_ID`                                                                      |
| `DISCOVERY_IDS_ACTIVE = [STEAMAPP_ID]`                                                                                                                                                                                                                                         | After store ID constants                                                                                 |
| `PARAMETERS_STRING = ''` and `PARAMETERS = [PARAMETERS_STRING]`                                                                                                                                                                                                                | After `REQ_FILE` or `MOD_PATH_DEFAULT`                                                                   |
| `MODTYPE_FOLDERS = [MOD_PATH]`                                                                                                                                                                                                                                                 | After `PARAMETERS`                                                                                       |
| `IGNORE_CONFLICTS` and `IGNORE_DEPLOY` arrays                                                                                                                                                                                                                                  | After `MODTYPE_FOLDERS`                                                                                  |
| Spec completeness: `"compatible"` in game object; `"gogAppId"`, `"epicAppId"`, `"xboxAppId"`, `"supportsSymlinks"`, `"ignoreConflicts"`, `"ignoreDeploy"` in `details`; `"GogAPPId"`, `"EpicAPPId"`, `"XboxAPPId"` in `environment`; `DISCOVERY_IDS_ACTIVE` in `discovery.ids` | Inside `spec` object                                                                                     |
| `modFoldersEnsureWritable` function                                                                                                                                                                                                                                            | Before `setup()`                                                                                         |
| `return modFoldersEnsureWritable(GAME_PATH, MODTYPE_FOLDERS);` call in `setup()`                                                                                                                                                                                               | Before `setup()`'s closing `}`                                                                           |
| `pathPattern` try/catch wrapper (replaces body if absent; injects full function if missing)                                                                                                                                                                                    | Before `modTypePriority` or `makeFindGame`                                                               |
| `requiresLauncher` with full `DISCOVERY_IDS_ACTIVE.includes` Xbox/Epic/Steam logic                                                                                                                                                                                             | Replaces existing body, or injected before `getExecutable`                                               |
| `testFallback`, `installFallback`, `fallbackInstallerNotify` functions + gated `registerInstaller` at priority 49. Injects `ROOT_ID` if missing.                                                                                                                               | Functions before `applyGame`; registration before `//register actions` or first `context.registerAction` |
| Standard `context.registerAction` calls: Open PCGamingWiki Page, View Changelog, Submit Bug Report, Open Downloads Folder, plus commented-out Open Config/Save Folder. Each action checked individually by label.                                                              | Before closing `}` of `applyGame()`                                                                      |

After writing `index.js`, the script automatically runs `node --check` on it and prints a WARNING if a syntax error is detected. The file is left on disk regardless so it can be inspected and fixed.

### new_template.py — After Running

After the script completes, do these steps manually:

1. Update `SCRIPTS.md` — add the new template to the Available Templates table in the `new_extension.py` section (the script auto-inserts into `new_extension.py`'s `TEMPLATES` list, but the Markdown table in SCRIPTS.md is separate)
2. Update `CLAUDE.md` — add `template-{name}` to the available templates list
3. Update memory — `reference_templates_overview.md` and `reference_templates_detail.md`

---

## new_extension.py

Bootstraps a new Vortex game extension folder from a template. Looks up game information automatically from Steam (Store search and appdetails, plus the appinfo mirror at steamcmd.net for launch executables and Steam Cloud save paths — see `resources/STEAMCMD_API.md`), GOG, Epic Games Store, and PCGamingWiki, then fills in as many fields as possible in `index.js`, `info.json`, and `CHANGELOG.md`. Downloads `exec.png`, cover art, and a title image. Runs `generate_explained.js` at the end.

New extensions always start at `1.0.0` (`vortex_utils.NEW_EXTENSION_VERSION`), stamped into `info.json`, the `CHANGELOG.md` entry, the `index.js` header, and the version `.txt` filename regardless of the version the template scaffold carries. The version `.txt` is created if the template has none. The `info.json` `id` placeholder (`XXX`) is replaced with the `GAME_ID`, and the `gameId` placeholder (`"XXX"`) with the numeric Nexus game id of the game's Nexus domain (an integer, not a string). The `contributes.games` entry is keyed by `GAME_ID`, gets the same id as `nexusGameId`, and `GAME_NAME` as `name`. If no id is found, `gameId` and `nexusGameId` stay `"XXX"` and the run summary says so.

### new_extension.py — Requirements

```sh
pip install Pillow
```

### new_extension.py — Environment Variables

| Variable              | Required | Description                                                                                                                                                                                                            |
| --------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXUS_API_KEY`       | Optional | Nexus Mods API key. Used to look up the correct `GAME_ID` domain name and the numeric `gameId` for `info.json`. Falls back to a derived name (and Vortex's cached game list for the id) if not set.                      |
| `STEAMGRIDDB_API_KEY` | Optional | SteamGridDB API key. Used for higher-quality cover art (heroes) and required for title images. Falls back to Steam `library_hero.jpg` for cover art if not set; title image step is skipped entirely without this key. |
| `EGDATA_API_KEY`      | Optional | egdata.app API key (from devs.egdata.app). Used to resolve `EPICAPP_ID`. Without it the Epic lookup fails with a printed error and `EPICAPP_ID` is written as `"XXX"` when PCGW lists Epic. |

### new_extension.py — Usage

```sh
python new_extension.py TEMPLATE "Game Name"
python new_extension.py TEMPLATE STEAM_APP_ID
python new_extension.py TEMPLATE "Game Name" --force
python new_extension.py TEMPLATE "Game Name" --dry-run
python new_extension.py TEMPLATE "Game Name" --no-images
python new_extension.py TEMPLATE "Game Name" --no-browser --no-startfile
python new_extension.py GAME_ID --refresh-images
python new_extension.py TEMPLATE "Game Name" --skip-explained
python new_extension.py TEMPLATE "Game Name" --skip-lint   # alias: --skip-eslint
python new_extension.py TEMPLATE "Game Name" --nexus-game-id 1303
```

`TEMPLATE` is the short template name — omit the `template-` prefix (e.g. `basic`, `ue4-5`).
The game input can be a quoted game name (searched on Steam) or a numeric Steam App ID.
Use `--force` to overwrite an existing folder.
Use `--dry-run` to run all lookups and print what would be created without writing any files.
Use `--no-images` to skip downloading `exec.png`, cover art, and title image (useful when re-running on an existing extension).
Use `--no-browser` to suppress all `webbrowser.open` calls (PCGamingWiki, SteamDB, SteamDB demo page, GOGDB, egdata, and a Google Images search for the game name). Useful in headless / CI environments.
Use `--no-startfile` to suppress opening downloaded images and `index.js` in the default editor.
Use `--refresh-images GAME_ID` to re-download all 4 images for an existing extension without redoing any lookups or rewriting `index.js`. Reads `STEAMAPP_ID` and `GAME_NAME` directly from the existing `game-{GAME_ID}/index.js`. Always overwrites existing image files.
Use `--dry-run` to run all lookups and print what would be created without writing any files. After all lookups, prints the list of XXX placeholders that would still need manual entry.
Use `--skip-explained` to skip running `generate_explained.js` and `generate_notes.js` after writing `index.js`.
Use `--skip-lint` to skip running oxlint after writing `index.js` (`--skip-eslint` is still accepted as an alias).
Use `--nexus-game-id N` to set the `info.json` `gameId` by hand when the lookup finds nothing (a game whose Nexus domain differs from the derived `GAME_ID`) or the wrong game.

### new_extension.py — Examples

```sh
python new_extension.py basic "Death Stranding 2"
python new_extension.py ue4-5 3552140
python new_extension.py unitymelonloaderbepinex-hybrid "The Long Dark" --force
```

### Available Templates

| Template                                  | Engine / Framework                                  |
| ----------------------------------------- | --------------------------------------------------- |
| `template-basic`                          | Proprietary engines and older games                 |
| `template-ue4-5`                          | Unreal Engine 4/5                                   |
| `template-unitymelonloaderbepinex-hybrid` | Unity + MelonLoader / BepInEx hybrid                |
| `template-unity-umm`                      | Unity + UMM                                         |
| `template-reframework-fluffy`             | RE Engine                                           |
| `template-reloaded2`                      | Reloaded-II                                         |
| `template-rpgmaker`                       | RPG Maker                                           |
| `template-godot`                          | Godot                                               |
| `template-snowdropengine`                 | Snowdrop Engine                                     |
| `template-farcry`                         | Far Cry / Dunia Engine                              |
| `template-cobraengineACSE`                | Cobra Engine / ACSE                                 |
| `template-tfcinstaller-ue2-3`             | Unreal Engine 2/3                                   |
| `template-anvilengine`                    | Ubisoft Anvil Engine (AC series, Ghost Recon, etc.) |
| `template-frostbite`                      | Frostbite Engine (EA games, Frosty Mod Manager)     |
| `template-shinryu`                        | Shin Ryu Mod Manager (SRMM)                         |

### What It Automates

| Field                                                                     | Source                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GAME_ID`                                                                 | Nexus Mods domain name (`NEXUS_API_KEY` required); falls back to a name derived from the game name. Never contains hyphens or spaces — lowercase letters and digits only (`FIFA 24` -> `fifa24`). If the Nexus domain itself contains a hyphen, it is stripped and the script warns to add a `nexusPageId` entry to `spec.game.details` |
| `info.json` `gameId`                                                      | Numeric Nexus game id for the Nexus domain: the v1 games list, then `GET /v1/games/{domain}.json`, then Vortex's cached `nexus_gamelist.json` (`vortex_utils.nexus_game_id_for_domain`). Looked up by the real domain (hyphens kept), not the stripped `GAME_ID`. Left `"XXX"` when not found; `--nexus-game-id N` overrides |
| `info.json` `modId`                                                       | Left `"XXX"`: the extension's Nexus page does not exist yet. `release_extension.py` replaces it with the mod id at the end of `EXTENSION_URL` when the extension is first released |
| `info.json` `contributes.games` | One entry keyed by `GAME_ID`: `nexusGameId` = the same id as `gameId` (or `"XXX"` with it), `name` = `GAME_NAME`. A second `registerGame` added later needs its own entry by hand |
| `GAME_NAME`                                                               | Steam Store canonical name                                                                                                                                                                                                                                                                                                              |
| `GAME_NAME_SHORT`                                                         | Steam name with subtitle stripped at `:`                                                                                                                                                                                                                                                                                                |
| `STEAMAPP_ID`                                                             | Steam search or direct App ID input                                                                                                                                                                                                                                                                                                     |
| `STEAMAPP_ID_DEMO`                                                        | Steam `demos` array in appdetails                                                                                                                                                                                                                                                                                                       |
| `GOGAPP_ID`                                                               | GOG catalog API (genuine title match only)                                                                                                                                                                                                                                                                                              |
| `EPICAPP_ID`                                                              | Resolved via egdata.app (GET `/v1` search → EXECUTABLE item's `releaseInfo.appId`; needs `EGDATA_API_KEY`). Set to the resolved ID if found; `"XXX"` if found on Epic but ID unresolvable or the egdata lookup fails (printed); `null` if no Epic listing, or if PCGW's Epic row shows a Ubisoft Connect key only (`pcgw_epic_is_ubisoft_key`, printed as skipped). Store URL added as line comment.  |
| `XBOXAPP_ID`                                                              | Resolved from the Microsoft Store catalog (`PackageIdentityName`) if the Xbox listing is found; `"XXX"` if found but unresolvable; `null` if no Xbox listing. Store URL added as line comment.                                                                                                                                          |
| `XBOX_PUB_ID`                                                              | Publisher hash from the Microsoft Store catalog; `"XXX"` if the Xbox listing is found but the hash is unresolvable; `null` if no Xbox listing                                                                                                                                                                                          |
| `XBOXEXECNAME`                                                             | Package executable from the Microsoft Store catalog. Overwritten only when the catalog resolves it; otherwise the template default stays                                                                                                                                                                                               |
| `EXEC` / `EXEC_NAME`                                                      | Steam appinfo launch entries from steamcmd.net (`vortex_utils.fetch_steam_appinfo`): first Windows executable, public branch preferred over beta-branch dev builds, that is not a launcher or anti-cheat wrapper (`start_protected_game.exe`, `*_Launcher.exe`, `GameBootstrapper.exe`). GOG build manifest as fallback. On `template-ue4-5` the default `` `${EPIC_CODE_NAME}.exe` `` is replaced only when Steam launches a different name or a subfolder exe (`path.join("steam", "PBZ.exe")`). On the two Unity templates `EXEC` derives from `GAME_STRING` (the exe name without `.exe`), and those templates assume the exe sits in the game root; a subfolder exe prints a `WARNING` line and adds a review comment on `GAME_STRING` (fix `EXEC` + `DATA_FOLDER_DEFAULT` by hand) |
| `BINARIES_PATH`                                                           | Steam appinfo launch entries (directory parts of exe path)                                                                                                                                                                                                                                                                              |
| `EPIC_CODE_NAME`                                                          | Steam appinfo, most precise first: `<X>/Binaries/` in a launch path, the folder before `Saved/` in a Steam Cloud save path inside the game folder, then in any Steam Cloud save path, then the launch exe name. The source lands as a trailing comment (`- verify` unless it was a launch path or game-folder save path). `installdir` is not used |
| Steam Cloud review comments                                              | `SAVEMOD_LOCATION` (any template that has it) gets the Steam Cloud save entries as a trailing comment, with a note when saves live in the game folder. On `template-ue4-5`, `DATA_FOLDER` gets a comment when the Local AppData cloud folder differs from `EPIC_CODE_NAME`. **Never changes the value** — cloud folder names can be stale |
| `GAME_STRING` and variants                                                | Exe base name (without `.exe`)                                                                                                                                                                                                                                                                                                          |
| `PCGAMINGWIKI_URL`                                                        | PCGamingWiki search API                                                                                                                                                                                                                                                                                                                 |
| `hasXbox` toggle                                                          | Set to `true` if Xbox version found via PCGamingWiki                                                                                                                                                                                                                                                                                    |
| `DISCOVERY_IDS_ACTIVE`                                                    | Populated with all resolved store ID variables, in canonical order (Steam, GOG, Epic, Xbox, then Demo/other)                                                                                                                                                                                                                            |
| `exec.png`                                                                | Steam CDN icon, resized to 64×64                                                                                                                                                                                                                                                                                                        |
| `{game_id}.jpg`                                                           | SteamGridDB hero or Steam `library_hero.jpg`, cropped to 640×360                                                                                                                                                                                                                                                                        |
| `{game_id}_title.jpg`                                                     | SteamGridDB hero+logo composite (or 920x430 grid, or Steam capsule fallback), saved to `resources/title-images/`                                                                                                                                                                                                                        |
| `{game_id}_banner.jpg`                                                    | SteamGridDB official hero at full size, saved to `resources/banner-images/`. Requires `STEAMGRIDDB_API_KEY`.                                                                                                                                                                                                                            |
| `DEV_REGSTRING`, `GAME_REGSTRING`, `SAVE_FOLDERNAME`, `CONFIG_FOLDERNAME` | PCGamingWiki Unity save/config paths (Unity templates only)                                                                                                                                                                                                                                                                             |
| `ENGINE_VERSION`                                                          | PCGamingWiki build version string (UE4/5 template only)                                                                                                                                                                                                                                                                                 |
| Config/save path review comments                                         | For `basic`, `godot`, `rpgmaker`, `frostbite`, `snowdropengine` (not the Unity templates, which auto-set instead): PCGamingWiki's resolved config/save path is added as a `// PCGW ...` trailing comment on the relevant placeholder line(s) — `CONFIG_FOLDERNAME`/`SAVE_FOLDERNAME`/`CONFIGMOD_LOCATION`/`SAVEMOD_LOCATION` or `CONFIG_FOLDER`, whichever the template has. **Never changes the value** — path CONSTRUCTION varies too much per template to auto-set safely (see "PCGW config/save path comments" below). |
| `EXTENSION_EXPLAINED.md`                                                  | Generated by `generate_explained.js`                                                                                                                                                                                                                                                                                                    |
| `NOTES_FOR_MOD_AUTHORS.md` + `.bbcode`                                    | Generated by `generate_notes.js`                                                                                                                                                                                                                                                                                                        |

Line-end URL comments are added to `STEAMAPP_ID` (SteamDB), `STEAMAPP_ID_DEMO` (SteamDB), `GOGAPP_ID` (gogdb.org), `XBOXAPP_ID`, and `EPICAPP_ID` where values are found.

### Fields Always Left for Manual Entry

- `EXTENSION_URL` — can only be set after creating the Nexus Mods page
- Game-specific paths (`DATA_FOLDER`, etc.) — `CONFIG_FOLDERNAME` and `SAVE_FOLDERNAME` are auto-populated from PCGamingWiki for Unity templates only; five other templates get a review comment instead (see "What It Automates" table above and "PCGW config/save path comments" below); every other template's paths are Steam-userid-driven or have no PCGamingWiki-fillable placeholder at all

### new_extension.py — PCGW config/save path comments

For `template-basic`, `template-godot`, `template-rpgmaker`, `template-frostbite`, and `template-snowdropengine` (`PCGW_COMMENT_TEMPLATES` dict), `vortex_utils.parse_pcgw_data_paths()` resolves the game's `{{Game data/config}}`/`{{Game data/saves}}` Windows rows and the result is added as a trailing `// PCGW ...` comment on the template's placeholder const(s) — never a value change. Reasons this stays comment-only:

- Path CONSTRUCTION (which base folder, how many subfolder segments, whether config/save share one folder) differs structurally across the 15 templates — `template-basic`'s `CONFIGMOD_LOCATION`/`APPDATA_FOLDER`/`CONFIG_FOLDERNAME` split doesn't exist on most other templates, and a few (`rpgmaker`) link `SAVE_FOLDERNAME = CONFIG_FOLDERNAME`.
- A wrong auto-filled path looks identical to a correct one until someone actually tests deployment — a review comment can't be silently wrong.
- Steam Cloud (`{{p|steam}}`) and registry (`{{p|hkcu}}`) paths resolve to `UNSUPPORTED` — those need a Steam library scan or registry read, not string parsing, and the comment says so instead of guessing.

An existing hand-written trailing comment on the same line (e.g. `template-frostbite`'s `CONFIG_FOLDER` guidance) is preserved and appended to (`add_or_append_comment`), never overwritten.

### new_extension.py — Null vs XXX

Only store ID fields are set to `null` when not found (`EPICAPP_ID`, `GOGAPP_ID`, `XBOXAPP_ID`, `XBOX_PUB_ID`, `STEAMAPP_ID_DEMO`). A store id found on Epic or Xbox but not resolvable stays `"XXX"`; `XBOXEXECNAME` ships with a template default and is overwritten only when the Microsoft Store catalog resolves it. All other fields that could not be resolved (`PCGAMINGWIKI_URL`, `EPIC_CODE_NAME`, `GAME_STRING` variants) are left as `"XXX"` so they remain obvious manual-entry placeholders.

### new_extension.py — Auto-Run Steps

After writing `index.js`, the script automatically runs:

1. `python categorize_games.py {GAME_ID}` — adds the game to the correct engine category file in `resources/lists/`. Runs first because `generate_notes.js` picks the game's engine from those lists; a game not yet listed would get all-stub NOTES.
2. `node generate_explained.js {GAME_ID}` — generates `EXTENSION_EXPLAINED.md`
3. `node generate_notes.js {GAME_ID}` — generates `NOTES_FOR_MOD_AUTHORS.md` and `NOTES_FOR_MOD_AUTHORS.bbcode`
4. `npx oxlint game-{GAME_ID}/index.js` — lints the generated extension (warns on issues)
5. `python setup_test_folder.py {GAME_ID}` — creates a minimal test game folder

If a generator fails, the `FAILED` line carries its stderr, or its own `ERR` / `SKIP` lines when stderr is empty.

It also opens browser tabs for the PCGamingWiki page, SteamDB info page, SteamDB demo page (if a demo exists), GOGDB product page (if a GOG ID resolved), egdata offer page (if an Epic offer resolved), and a Google Images search for the game name, and opens each saved image and `index.js` with `os.startfile`.

---

## extension_parser.js

Shared static-analysis helpers for reading an extension's `index.js` without executing it. Builds a symbol table from `const`/`let` declarations, resolves value expressions (string and template literals, variable references, `path.join`), and extracts registration blocks (mod types, installers, header fields, feature flags).

Not a runnable script — it is required by `generate_explained.js` and `generate_notes.js`. Any change here affects both generators; re-run `node generate_explained.js --check` afterwards and confirm the output is unchanged. `parser_snapshot.js` shows exactly which extractions a parser change moved, across every extension folder, before any doc is regenerated.

`extractModTypes` locates the `spec.modTypes` array by matching its key, bare or quoted (repo convention writes it bare, `modTypes: [...]`) — a quote-only match here previously left the array undetected for every extension using the bare style, silently dropping all of its entries (e.g. the UE4-5 Root/Content-folder installers) from both generated docs while entries added via separate `context.registerModType()` calls still showed up, making the loss easy to miss. A `spec.modTypes.push(...)` call contributes every top-level object in its argument list, so `spec.modTypes.push({ ... }, { ... })` yields each entry (only the first was read before, which dropped 10 mod types in `game-inzoi`, `game-dragonballsparkingzero` and `game-ghostreconwildlands`).

`resolveWithFallback` follows a bare `const` alias of another constant the symbol table cannot resolve (`const CANVAS_PATH = DOCS_PATH;`, where `DOCS_PATH` is a `path.join`), once per name so a cycle cannot loop. A `let` alias is never followed: `let CONFIG_PATH = CONFIG_PATH_DEFAULT;` is a default the store branches reassign at runtime (the Xbox folder on Xbox), so its first value is not the folder every install uses.

`isRealValue` is the placeholder test both generators use to decide whether a constant carries a real value. `null`, the string `"null"`, `"XXX"`, `"N/A"`, and an empty or whitespace-only string all count as placeholders — extensions write `const XBOXAPP_ID = "";` for a store the game is not sold on, so treating an empty string as real made the generated docs claim support that does not exist.

`extractInstallers` returns `{ id, priority, testFn, guardFlag }` per registration. `testFn` is the installer's test function name, which is the stable cross-extension identity of an installer and the key `generate_notes.js` uses to attach documentation. Installers behind a disabled boolean flag are omitted.

`isGuardChainActive` walks outward through every enclosing block rather than stopping at the innermost one, so a registration nested inside a loop or callback still resolves to the `if (FLAG)` that guards it — for example a `spec.modTypes.push` inside a `.forEach` inside `if (hasDlcFolders) {`. It understands `if (FLAG)`, `if (!FLAG)` and the `} else {` arm of either, and a registration whose guard evaluates to off is omitted from the generated docs: mod types, `registerModType` calls and toolbar actions all go through it (`game-romestead`'s MelonLoader types sit inside `if (!isXna)` with `isXna = true`). `getGuardCondition` is the single-block form `extractInstallers` uses; `getGuardFlag` is the older positive-only form, still exported but no longer used by the generators. An unrecognised block (`else if`, a compound condition, a string comparison) counts as live.

`inlineGuardAt` covers the brace-less one-line form, `if (FLAG) context.registerInstaller(...)`: both `isGuardChainActive` and `extractInstallers` check it first, so a one-line registration behind a flag that is off is omitted too (`template-frostbite`'s `if (needsKey)` Key installer). The guard must sit on the same line as the call; a guard on the previous line without braces is not seen.

`buildSymbolTable` reads declarations line by line, so it also sees locals declared inside functions. A name declared at module level wins over any same-named local (`game-kingdomcomedeliverance2` declares ``const MOD_ID = `${GAME_ID}-mod` `` at top level and `let MOD_ID = ""` inside an installer — the local used to overwrite the constant and blank the installer id). A name that exists only as a local is still kept, because several extensions resolve helper constants declared inside `applyGame()`.

`activeReassignments(src)` returns the guarded reassignments of module-level names whose branch is provably live, and `buildSymbolTable` applies them over the declared value. A branch counts as live when it is top level, an `if (FLAG)` / `if (!FLAG)` on a header boolean, or one arm of a top-level `if / else if / else` chain whose conditions are all `FLAG`, `!FLAG`, `FLAG === true|false` or `NAME === "literal"` / `NAME !== "literal"` terms joined by `&&`. The brace-less top-level one-liner `if (COND) NAME = value;` is evaluated the same way (`if (!PAKMOD_LOADORDER) PAKMOD_PATH = ...` in the UE4-5 template, which put 4 load-order-off games' paks in `~mods` in the docs). A term may also name a property of a top-level object literal, which stands for the value the property was written with (`if (UNREALDATA.loadOrder === false)` reads `loadOrder: PAKMOD_LOADORDER`). A reassignment line may end in a `//` comment. One function body also counts: a name declared `""` that `getExecutable` fills in straight in its body (outside its store-specific `if` blocks) with a `path.join(...)`, string literal or constant takes that write, the default install's value (`game-stalker2heartofchornobyl` `BINARIES_PATH`, which left its UE4SS and fallback folders blank in the docs). Any other shape, or a term naming a value that is not known, leaves the declared value in place. A name tested in a condition may itself be reassigned (`BEPINEX_BUILD = "il2cpp"` inside a dead `if (isXna)`); it counts as known once every write to it is decided. This is what gives mono Unity games their `Assembly-CSharp.dll` in `<Data>\Managed` and `BepInEx.dll` marker instead of the IL2CPP defaults. It is exported because arrays never enter the symbol table: `generate_notes.js` `resolveArray` reads it so a reassigned array (`ASSEMBLY_FILES`) wins over the declaration too. `resolveArray` also follows `[...].concat(OTHER_ARRAY)`, which is how the UE4-5 IO Store `PAKMOD_EXTS` (`.ucas`, `.utoc`) is built.

`extractRegisterModTypes` reads the deploy folder of an explicit `context.registerModType()` call when its getPath is written `(game) => pathPattern(context.api, game, <expr>)`, resolving `<expr>` the same way as a spec `targetPath`. `cleanResolvedPath` then drops `.` segments (`{gamePath}/.` becomes `{gamePath}`) and gives up on the whole folder (shown as `?`, no "Installs to" line) when a segment is still the name of a constant declared in the file, which is what a path built at runtime resolves to (`SAVE_FOLDER/USERID_FOLDER`, `CONFIG_PATH`). Any other getPath shape (a helper call such as `getCustomFolder(context.api, game)`, a block body) is left unresolved. A `let` folder that the extension reassigns at runtime shows its starting value.

`cleanEnvPath` rewrites `util.getVortexPath("home" | "documents" | "localAppData" | "appData")` to `%USERPROFILE%` / `%DOCUMENTS%` / `%LOCALAPPDATA%` / `%APPDATA%`. `resolveValue` applies it to every expression it leaves unresolved, so no generated document shows the raw call; `generate_explained.js` also applies it to the Config/Save path rows.

---

## parser_snapshot.js

Regression check for `extension_parser.js`. Records what the parser extracts from every extension folder (the installer registrations, the spec mod types and the `registerModType` calls, each with the guard flag the parser resolved), then diffs a later run against that recording. The generated docs are built from these extractions, so a changed row here is a changed row in `EXTENSION_EXPLAINED.md` / `NOTES_FOR_MOD_AUTHORS.md`, and an unexpected row is a parser regression. Order changes alone are not differences.

### parser_snapshot.js — Requirements

Node.js. No packages. Reads `extension_parser.js` and every `index.js`; writes only the snapshot file you name, so keep that outside the repo (OS temp folder).

### parser_snapshot.js — Usage

```sh
node parser_snapshot.js --out FILE [FOLDER ...]
node parser_snapshot.js --compare FILE [FOLDER ...]
```

- `--out FILE` — write the current extractions as JSON.
- `--compare FILE` — extract again and print, per changed folder, each entry removed (`-`) or added (`+`) under its kind (`installers`, `modTypes`, `registerModTypes`), then `N folder(s) compared, M changed`.
- `FOLDER` — only these extensions: a bare id (`farcry4`), a folder name (`game-farcry4`, `template-ue4-5`, `helper-x`) or a `zCustomGames/<name>` path. Default is every `game-*`, `template-*`, `helper-*` and `zCustomGames/*` folder that has an `index.js` (about 300).

### parser_snapshot.js — Examples

```sh
node parser_snapshot.js --out "%TEMP%\parser-before.json"
# edit extension_parser.js
node parser_snapshot.js --compare "%TEMP%\parser-before.json"
```

### parser_snapshot.js — Output

Only differing folders print. A folder whose parser run throws is recorded as an error and shows as a changed `installers` row. Folders absent from the snapshot are skipped and counted. Exit codes: `0` no differences (or snapshot written), `1` at least one difference, `2` usage error (missing file, unknown flag, a folder with no `index.js`).

---

## generate_explained.js

Reads each extension's `index.js` and generates an `EXTENSION_EXPLAINED.md` file describing how the extension works — game info, store IDs, mod types, installers, tools, paths, and feature toggles.

Parsing is provided by `extension_parser.js`.

Under `Supported Stores`, Steam, Epic, GOG and Xbox are listed only when their app-ID constant resolves to a real value. Ubisoft Connect and EA are listed whenever their constant is declared, real value or not, because those installations are located through the Windows registry; a placeholder ID is reported as `Registry`.

Toolbar actions are read from `context.registerAction` calls. An action wrapped in `if (FLAG) {` or `if (!FLAG) {` is listed only when that flag says so, and a backtick label that interpolates a constant is resolved against the symbol table rather than emitted as a raw `${...}`.

`extractDependencies`'s AnvilToolkit/Forger/ReForger entries (Auto-Downloaded Dependencies section) are gated on their own `hasAtk`/`hasForger`/`hasReforger` toggles, not just on the matching `*_NAME` constant existing — every `template-anvilengine` port declares `FORGER_NAME` regardless of `hasForger`, so before this fix (2026-09-21) every anvil game with `hasForger = false` still showed "Forger Patch Manager" as auto-downloaded and never listed ATK or ReForger at all. `autoDownloadReforger` (added the same day) additionally gates the ReForger entry; its absence from the table (older ports) defaults to "auto-downloads", matching the toggle's own default.

### generate_explained.js — Requirements

Node.js (no additional packages required).

### generate_explained.js — Usage

```sh
node generate_explained.js
node generate_explained.js GAME_ID [GAME_ID ...]
node generate_explained.js --json
node generate_explained.js GAME_ID [GAME_ID ...] --json
node generate_explained.js --templates
node generate_explained.js --templates --json
node generate_explained.js --check
```

Run without arguments to process all `game-*` folders.
Pass one or more bare `GAME_ID` values to target specific extensions (e.g. `megabonk`).
`--json` writes machine-readable JSON to stdout; progress and summary go to stderr instead.
`--templates` also processes `template-*` folders (only effective when no `GAME_ID` args are given).
`--check` runs in drift-detection mode: compares what would be generated against each existing `EXTENSION_EXPLAINED.md` without writing any files. Exits with code `1` if any file would change or is missing. Useful in CI to detect stale docs.

### generate_explained.js — Examples

```sh
node generate_explained.js
node generate_explained.js deathstranding2onthebeach
node generate_explained.js megabonk hogwartslegacy
```

### generate_explained.js — Output

Always writes `EXTENSION_EXPLAINED.md` into each processed extension folder (overwrites any existing file). Reports a count of created, skipped, errored, and unresolved variable references on completion. Exits with code `1` if any extension threw an error during generation or if `--check` detects drift; `0` otherwise.

`--check` mode prints `DRIFT` instead of `OK` for files that would change, reports a drifted count, and does not write any files.

With `--json`, stdout receives a JSON object:

```json
{
  "timestamp": "2026-05-09T12:00:00.000Z",
  "created": 5,
  "skipped": 1,
  "errors": 0,
  "drifted": 0,
  "unresolvedTotal": 2,
  "results": [{ "id": "game-megabonk", "ok": true, "unresolved": 0 }, ...]
}
```

---

## generate_notes.js

Reads each extension's `index.js` and generates mod-author packaging documentation: what a mod archive must contain for each installer to recognise it, where each mod type is deployed, and the common mistakes that send a mod to the wrong installer.

Parsing is provided by `extension_parser.js`.

Sections come from two tiers. Tier 1 is hand-written prose keyed by the installer's test function name, with that extension's own constants interpolated. Tier 2 derives the trigger conditions mechanically from the test function body, and is used for installers that have no tier-1 block yet. A `files.some(...)` / `files.find(...)` check the body only reads negated (`!files.some(...)`, or a flag such as `isExe` used only as `&& !isExe`) is a must-not-contain rule, so tier 2 leaves it out instead of listing it as something the archive must contain. A tier-2 heading is the `FOO_NAME` constant declared beside the installer's `FOO_ID`, else the display name of the mod type that shares the installer's id (not a shared type the installer only feeds, which would give several installers one heading), else the id itself with known trailing words split off (`buildfolderpakbin` reads "Build Folder Pak Bin"). The run summary reports how many sections of each kind were produced.

Installers hidden behind a disabled feature flag are omitted, so an extension with `SIGBYPASS_REQUIRED = false` gets no signature-bypass section.

### generate_notes.js — Adding a tier-1 block

A tier-1 block is an entry in the `PROSE` array, keyed by `fn` (the installer's test function name) plus either `engine` (one engine key or an array of them) or `game` (one extension folder, for a test function unique to it). Its `build(v)` receives the extension's resolved constants and returns a section, an array of sections when one installer covers several mod types (the Unity `testPlugin` block returns one per mod loader), or `null` to fall back to tier 2. A section's optional `descExtra` lines are added to `DESCRIPTION.bbcode` right after its own bullet.

A Unity block tied to one mod loader carries `loader: "bep"` or `loader: "mel"`. `v.LOADERS` (`unityLoaders`) lists the loaders the extension offers: BepInEx when `BEPINEX_FOLDER` resolves, MelonLoader when `MELON_FOLDER` resolves and the game is not XNA, and only `recommendedLoader` when `loaderChoice` is `false`. A block whose loader is not offered is skipped without counting as dropped.

The constants in `v` come from a **fixed whitelist in `buildVars`** — scalars in the first list, array constants in the second. A block referencing a constant that is not on that list receives `undefined`, so it usually returns `null` and the installer silently renders as a tier-2 stub. Add the constant names alongside the block, in the same edit.

### generate_notes.js — Requirements

Node.js (no additional packages required).

### generate_notes.js — Usage

```sh
node generate_notes.js
node generate_notes.js GAME_ID [GAME_ID ...]
node generate_notes.js --json
node generate_notes.js --templates
node generate_notes.js --templates --json
node generate_notes.js GAME_ID --description
node generate_notes.js --check
node generate_notes.js --check --templates
node generate_notes.js --check GAME_ID --description
node generate_notes.js --lint [GAME_ID ...]
```

Run without arguments to process all `game-*` folders.
Pass one or more bare `GAME_ID` values to target specific extensions.
`--json` writes machine-readable JSON to stdout; progress and summary go to stderr instead. It does **not** make the run read-only — files are still written.
`--check` is drift mode and, with `--lint`, the only read-only way to run this generator: it compares what would be generated against `NOTES_FOR_MOD_AUTHORS.md` + `.bbcode` on disk (or against `DESCRIPTION.bbcode` when combined with `--description`), writes nothing, prints `DRIFT <folder>` for each extension whose files would change or are missing, and exits `1` if any drifted. Its JSON output carries a `drifted` count, and a drifted result has `ok: false, error: "drift"`.
`--templates` also processes `template-*` folders (only effective when no `GAME_ID` args are given).
`--description` writes `DESCRIPTION.bbcode`, the Nexus mod page description, instead of the notes files. Two of its lists are generated: `Mod Installation Notes`, one line per installer with trigger plus destination (an extension that registers no installer gets the single line "All mods are installed to the game's root folder exactly as they are packaged, with no processing.", and its notes files carry that sentence instead of an empty Quick Reference table; the fallback installer's line names the folder `MOD_PATH_DEFAULT` or the spec's `modPath:` resolves to when `installFallback` sets no mod type, since those files deploy to the game's default mod path), and `Supported Versions`, one line per store the extension carries an app ID for AND is discovered by. A store also counts through an edition variant of its constant (`STEAMAPP_ID_MCE`, `EPICAPP_ID_BFG`, numbered `XBOXAPP_ID1`; `_DEMO` and `_SERVER` ids excluded), so multi-game extensions list every store any of their games is sold on. The discovery ids are `DISCOVERY_IDS_ACTIVE` plus the literal `discovery.ids` array of every spec plus every `id:` in each `gameFinderQuery*` object that `queryArgs` extensions declare their stores in; commented-out specs do not count. Vortex never finds an install through an id it is not told to discover, and ids are often filled in long before (or deliberately without) being added to discovery — a demo, an Xbox build that cannot be modded, an unreleased version — so a real id alone does not list the store. When no discovery ids can be read every real id is listed, except the Steam Demo. Ubisoft Connect and EA are listed as soon as their constant is declared, with or without a real app ID, because those installations are found through the Windows registry.
`--lint` judges the `DESCRIPTION*.bbcode` pages on disk — what a push sends, hand-kept `DESCRIPTION_custom.bbcode` variants included — and writes nothing (it implies `--description`). It prints `LINT <folder>: <kind> - <detail>` per finding and a total per kind: `store` (a listed store the game is not discovered by — a hand-edited list), `bare` (a bullet with no destination, "are supported." / "are recognised by"), `duplicate` (a bullet listed twice), `long-list` (over 8 names in one list), `name-repeat` (a mod type name that quotes its own trigger extension), `repeat` (a hand-written sentence outside the bulleted lists that another such sentence or a bullet already states — 80% or more of the shorter one's words shared, common words ignored; the Notes for Mod Authors spoiler and the `[summary]` note are not page text and are skipped) and `stale` (known-outdated hand-written wording such as "(no subfolder)", "(Game Pass)" anywhere on the page or in the `[summary]` note, or an `XXX` placeholder). Findings are for a person to judge, not a gate: the exit code is `0` unless a page errors. `--json` adds `findings` (totals per kind) and a `lint` array per result.

The notes are repo-only and regenerated by `release_extension.py` for every game that releases, so a game whose `index.js` changed since its last release shows as drifted under `--check` until it is released or regenerated by hand.

### generate_notes.js — Examples

```sh
node generate_notes.js
node generate_notes.js subnautica2
node generate_notes.js subnautica2 farfarwest ue4-5 --templates
node generate_notes.js --check subnautica2
```

### generate_notes.js — Output

Unless `--check` is given, always writes two files into each processed extension folder, overwriting any existing copies. `release_extension.py` runs this for every game that releases, so the notes cannot drift from `index.js` between releases:

| File                               | Purpose                                  |
| ---------------------------------- | ---------------------------------------- |
| `NOTES_FOR_MOD_AUTHORS.md`         | Markdown, for the repo and GitHub        |
| `NOTES_FOR_MOD_AUTHORS.bbcode`     | BBCode, paste-ready for a Nexus mod page |

`--description` writes neither of those. It writes `DESCRIPTION.bbcode` into the extension folder — the whole Nexus mod page description — whose install list is built from the same sections as the notes:

```text
[*]UE4SS Script mods with a ".lua" file and a "Scripts" folder install to the "Win64\ue4ss\Mods" folder.[/*]
[*]Unity Mod Manager installs to the game folder, recognised by a "UnityModManager.exe" file.[/*]
[*]Any other mod not described above installs to the game folder.[/*]
```

Each mod line opens with the mod type the installer feeds — the display name of the registered mod type with a trailing "Mod" dropped, so `UE4SS Script Mod` reads "UE4SS Script mods with … install to …". An installer with no registered mod type of its own (or one whose name is just its id) uses its section title instead; a name that is only "Mod" falls back to the generic "mods". File extensions in the name are dropped when the trigger already quotes one of them (`.par Data File`, `Movies (.webm)`, `FCMI Mod (.a2/.a3/.bin)`, `.blcm file (OpenBLCMM)`), so `Frosty Mod .fbmod` reads "Frosty mods with a ".fbmod" file", and a name left in brackets is unwrapped. Where the parser cannot name an installer's mod type (it is not registered under the installer's id, or not in a shape the parser reads), the `MOD_TYPE_LABELS` map in `generate_notes.js` supplies the label by full installer id — a string, or `{ tool: "Name" }` for a loader/manager; it wins over the registered name, and a new entry is checked by looking for the id in the regenerated bullet. A registered mod type whose name ends in a tool word (`Loader`, `Manager`, `Launcher`, `Injector`, `Installer`, `Extractor`, `Editor`, `Patcher`) is worded as a tool too. Loader and manager installers open with the tool's name instead ("UE4SS installs to …, recognised by …"), the catch-all installer gets the "any other mod" wording (naming its folder only when it resolves; an unresolved one reads "installed exactly as it is packaged", never an assumed game folder), and a closing FOMOD line is added when every installer checks for `fomod/ModuleConfig.xml`. Each line names only the first trigger file or extension a section matched, so a mod type recognised by several extensions needs that list widened by hand before posting. Name lists in a trigger are shortened for the page (the notes keep every name): repeated names are dropped, three or more consecutive zero-padded numbers collapse to a range (`"meta" or "0000" to "0035" folder`), and a list over 8 names shows the first 6 plus a count as its last alternative (`an "action", "chr", "event", "facegen", "map", "menu" or one of 13 other named folders`; `... or one of 4 other file types` when every name is an extension). A bullet that comes out identical to an earlier one (a multi-game extension registering the same installer per game) is listed once.

Two paths, depending on whether the page already exists:

- **File present** — only the lists between `[b]🛠️ Mod Installation Notes:[/b]` and `[b]✅ Supported Versions:[/b]` and their closing `[/list]` are replaced. Everything else the author wrote is untouched. List items carrying BBCode markup (`[b]`, `[color=`, `[url=`, …) are kept and moved to the top of the rebuilt list: those are the lines no generator can produce — the yellow "downloaded automatically" loader line, a red caveat — and the house style already puts them first. Generated lines are always plain text, so nothing is duplicated. The Supported Versions list keeps every hand-written item, plain or not (a "❌ Xbox is NOT supported" note), placed after the stores and ahead of the closing "Other versions may need…" line: its generated items are a fixed set (the store labels and that closing line), so anything else is the author's. If the install heading is missing the extension is skipped rather than overwritten; a missing `Supported Versions` heading is not fatal, that page just keeps its install list refreshed. Blank lines right after the store list's `[/list]` are removed, so a warning block or the install list starts on the next line (Nexus already spaces a list from what follows it, so a blank line shows as an extra gap).
- **File absent** — a full page is scaffolded: opening line, the store list, the warning blocks below, the install list, a stub `📋 Usage Notes`, a Credits section and the donation block. Loader lines and per-game usage notes are left for the author to add.

These blocks are added to an existing page when it lacks them (matched by key phrase, so a second run changes nothing, and an author's own wording is never replaced):

- **Symlink warning** (red) in front of the install list, when `supportsSymlinks` resolves to `false`. Resolved from a literal, a boolean constant such as `allowSymlinks`, or `SYM_LINKS`, which the UE4-5 template flips to `false` inside `if (IO_STORE)`. An extension that never sets the key supports symlinks (Vortex only treats `=== false` as unsupported). An expression that cannot be resolved gets no warning and is listed in the run summary and in `unresolvedSymlinks` of the JSON output.
- **UE4-5 usage notes** at the end of the `📋 Usage Notes` list, read from the template toggles (`usageNotesFor`): the UE4SS download button (from GitHub, or Nexus Mods when `UE4SS_PAGE_NO` is set), which load order page sorts which mods (`PAKMOD_LOADORDER`, the UE4SS and LogicMods pages, FOMOD paks retagged), the `LogicMods` folder rule and the Blueprint pak notification (`notifyBlueprintPak` present, `ue4ssLoadOrder` on), the same-drive rule for Config/Save mods (`preferHardlinks` or `IO_STORE` with `checkPartitions`), and the `BINARIES_NAME` mod type as the fallback install location. A note whose text is already on the page is not added again.
- **Browser page usage note** at the end of the `📋 Usage Notes` list, any engine (`browserNotes`): one line per mod site the extension registers a browser page for (`registerXBrowser` calls, skipped when the `xBrowser` toggle is false), naming the sidebar pages by their config's `pageTitle`. Site names live in `BROWSER_SITES`; a new browser module adds its entry there. `BROWSER_PAGE_SCOPE` adds a qualifier for a two-game extension whose page shows on one game only. Text already on the page is not added again. A line in exactly this generated shape that the extension no longer earns (its page was removed, its toggle switched off, or its wording changed) is removed, and the run reports the count as stale browser notes; a line the author wrote about a site stays.
- **Credits** section in front of the donation block, as a bulleted list. Lines come from `CREDITS_BY_GAME` (per-game, seeded from the live pages), else the engine default `ENGINE_CREDITS` (UE4-5: Pickysaurus, BeYkeRYkt, Nagev). On a page that already has a Credits section, the paragraph right under its heading is rebuilt as one `[list]` of `[*]` items (plain credit lines become bullets; images and carried sections after it are left alone) and the lines whose profile link is missing are added at its end. The donation block starts on the line right after the Credits `[/list]`, with no blank line in between. Edit credits in the generator, never on the page.

One generated block is removed: the yellow **LogicMod-authors note** older pages carry, once the extension has `notifyBlueprintPak`. The Usage Note above replaces it for players, and the Blueprint section of the Notes for Mod Authors carries the requirement for mod authors. The run reports the count.

Every game page (templates excluded) also carries a **Notes for Mod Authors** section: the heading `[b]📝 Notes for Mod Authors:[/b]` followed by the game's `NOTES_FOR_MOD_AUTHORS.bbcode` (minus its title line) inside `[spoiler]...[/spoiler]`, in front of the Credits section, else in front of the donation block. Unlike the blocks above it is generated content: on every run the block from its heading to its `[/spoiler]` is replaced, so the page follows the notes files and `--check` reports drift when they change. When a list sits right above it (normally Usage Notes), the heading starts on the line after `[/list]` with no blank line in between; the Credits heading (or the donation block) likewise starts on the line after `[/spoiler]`.

An install line for a `LogicMods` folder names its parent (`...\Paks`), since the pak lands inside the folder and some extensions already end `LOGICMODS_PATH` in `LogicMods`. `--check` and the run summary report how many blocks of each kind would be added.

Destinations, in both the notes and the description, come from the documented block or the registered mod type's `targetPath`. A bare `{gamePath}` reads "the game folder". Before printing, a path built on a `util.getVortexPath(...)` constant (`const DOCUMENTS = util.getVortexPath("documents")`) gets that root as an environment variable (`%USERPROFILE%`, `%USERPROFILE%\Documents`, `%LOCALAPPDATA%`, `%APPDATA%`), a `USERID…` folder filled in at runtime reads `<User ID>`, and `\uXXXX` escapes are decoded. A path that still holds any other top-level constant name (registry-derived roots such as `userDocsPathString`), a `${...}` or an `XXX` placeholder is dropped rather than printed. A config or save mod type left without a path — flagged as user-profile by its block, or named with a location such as "(Local AppData)" — installs to "the game's config folder" / "the game's save folder" in the description. Array constants have comments stripped, `...OTHER_ARRAY` spreads expanded, and empty strings, unresolved names and (in games, not templates) `XXX` values dropped. Auto-derived triggers read `a ".pak" or ".ucas" file` and `a file or folder named "A" or "B"`. An installer with neither trigger nor destination reads "X mods are supported." or, for a tool, "X can be installed through Vortex."

The store list is built from whichever of `STEAMAPP_ID`, `GOGAPP_ID`, `EPICAPP_ID`, `UPLAYAPP_ID`, `EAAPP_ID` and `XBOXAPP_ID` resolve to a real value. `null`, `"XXX"`, `"N/A"` and `""` all count as "not sold on this store" — several extensions use an empty string with a comment such as `// is on Xbox, but not Game Pass`, and that store is left out.

`DESCRIPTION.bbcode` is repo-only — `release_extension.py` excludes it from the released zip, and regenerates it for every game that releases so neither list can drift from `index.js`. The **Generate Description** button in `vortex_gui.py` runs the same command against the selected games.

Exits with code `1` if any extension threw an error during generation, or if ids were given and none matched a `game-*` / `template-*` folder (`Error: no matching directories found for: ...` on stderr — a `helper-*` id is one such case, since this generator does not scan helpers); `0` otherwise.

With `--json`, stdout receives a JSON object:

```json
{
  "timestamp": "2026-07-28T12:00:00.000Z",
  "created": 3,
  "skipped": 0,
  "errors": 0,
  "drifted": 0,
  "tier1": 30,
  "tier2": 0,
  "dropped": 0,
  "blocks": { "symlinks": 0, "logicmods": 0, "credits": 0, "creditLines": 0 },
  "unresolvedSymlinks": [],
  "results": [{ "id": "game-subnautica2", "ok": true, "tier1": 10, "tier2": 0, "unknownFns": [], "dropped": [] }, ...]
}
```

`blocks` and `unresolvedSymlinks` are filled only with `--description`: the totals of warning and credit blocks added (or, under `--check`, that would be added), and one `<folder>: <reason>` string per extension whose `supportsSymlinks` could not be resolved. A `--description` result also carries its own `blocks` count.

Two different reasons a section falls back to tier 2, reported separately:

- `unknownFns` lists the test functions that have no tier-1 block for the extension's engine. It is the list to work from when adding new prose blocks. Generic names used by many extensions (`testMod`, `testBinaries`) are usually better left on tier 2, because what they recognise differs per game.
- `dropped` lists the test functions that do have a tier-1 block, but whose block returned nothing because a constant it needs did not resolve (typically the extension uses an alternate constant name). Fix it by adding an alias in `buildVars`, not a new block. A dropped entry on a placeholder draft, a template or a deprecated extension is expected, since the constant is still `XXX` or absent. The top-level `dropped` is the total, and the plain-text summary prints it when it is not zero.

---

## lint_extensions.js

Runs oxlint on every `game-*/index.js` file in the repo and prints per-file pass/fail status with a summary. Uses the `.oxlintrc.json` at the repo root for configuration. Files are passed to oxlint in batches kept under the `cmd.exe` command-line limit.

### lint_extensions.js — Requirements

Node.js (no additional packages required). oxlint must be installed (`npm install` at repo root).

### lint_extensions.js — Usage

```sh
node lint_extensions.js
node lint_extensions.js GAME_ID [GAME_ID ...]
node lint_extensions.js --fix
node lint_extensions.js GAME_ID [GAME_ID ...] --fix
node lint_extensions.js --templates
node lint_extensions.js --quiet
node lint_extensions.js --json
node lint_extensions.js --changed
```

- No arguments — lints all `game-*/index.js` files.
- `GAME_ID [GAME_ID ...]` — only lints the listed game IDs. Resolves `game-<ID>` first; falls back to `template-<ID>` if not found (so `basic` lints `template-basic`).
- `--fix` — runs oxlint with `--fix` to auto-repair fixable issues.
- `--templates` — also includes `template-*/index.js` files in a full scan (no GAME_ID args).
- `--quiet` — suppresses `[OK]` lines; only shows failures.
- `--json` — writes machine-readable JSON to stdout instead of human-readable text. `lint_results.txt` is still written. Useful for CI pipelines that parse the output.
- `--changed` — only lints extensions whose `index.js` appears as changed in `git status`. Useful for fast pre-commit checks.

### lint_extensions.js — Examples

```sh
node lint_extensions.js
node lint_extensions.js mewgenics
node lint_extensions.js cairn crimsondesert --fix
node lint_extensions.js --templates --quiet
```

### lint_extensions.js — Output

Per-file status: `[OK]` for passing files (with `(N warnings)` suffix when warnings are present), `[FAIL]` with per-message details for failures. Summary line: `N passed, N failed, N errors, N warnings`. Exit codes: `0` all pass, `1` any fail or no files found, `2` oxlint crashed. With `--json`, a run that lints nothing (`--changed` with no changed files, or no `index.js` found) still prints a valid, empty report on stdout. Always writes the full output to `lint_results.txt` in the repo root (overwrites on each run). Timestamp is ISO 8601 for stable cross-machine ordering.

With `--json`, stdout receives a JSON object instead:

```json
{
  "timestamp": "2026-04-29T12:00:00.000Z",
  "passed": 5,
  "failed": 1,
  "total": 6,
  "totalErrors": 2,
  "totalWarnings": 7,
  "results": [{ "id": "megabonk", "path": "game-megabonk/index.js", "ok": true, "errorCount": 0, "warningCount": 0, "messages": [] }, ...],
  "failedIds": ["megabonk"]
}
```

---

## sweep_template_fixes.js

Reverts fixed sites in `template-*/index.js` one at a time and runs that template's suite against each reverted scratch copy. A revert the suite does not catch is a fix nothing guards: it has no test, or the site is unreachable (dead code, an unregistered installer). Real templates are never touched; each mutant is a copy of the template and `template-basic` in the OS temp folder, loaded through the `CB1_TEMPLATE_ROOT` override of the test harness. Method and how to read survivors: `resources/TEMPLATE_TESTING.md`.

### sweep_template_fixes.js — Requirements

Node.js 24 (built-in `node:test`). No packages. The suite for a template must exist at `tests/templates/<name>.test.js`; a template without one is skipped with a message.

### sweep_template_fixes.js — Usage

```sh
node sweep_template_fixes.js
node sweep_template_fixes.js TEMPLATE [TEMPLATE ...]
node sweep_template_fixes.js --pair "FROM=>TO" [--pair "FROM=>TO" ...]
node sweep_template_fixes.js --concurrency 4
node sweep_template_fixes.js --json
```

- No arguments — sweeps every template with the default pairs.
- `TEMPLATE` — only the listed templates; folder name (`template-ue4-5`) or short name (`ue4-5`).
- `--pair "FROM=>TO"` — every occurrence of `FROM` in a non-comment line becomes `TO`, one mutant per occurrence. Repeatable. Defaults: `.lastIndexOf(=>.indexOf(` and `"EACCES"=>"EACCESS"` (the two fix patterns of the last template fix round).
- `--concurrency N` — parallel suite runs (default 8). A full sweep of 115 mutants takes a few minutes.
- `--json` — `{ total, killed, survivors: [{ folder, line, from, to, at }] }` on stdout.

Exit codes: `0` every revert was caught, `1` at least one survivor, `2` nothing to sweep. Survivors print as `SURVIVOR <folder>:<line> col <n>`; line numbers refer to the unmodified template.

---

## audit_deprecated_usage.js

Finds live uses of deprecated or removed Vortex APIs across the extension sources and reports a hit count per API family. It parses every `.js` file as an AST with the repo's own `typescript` dev dependency, so commented-out code never counts and a call split over several lines is still found. A line grep gets both wrong, which is why the API audit moved to this script. It follows how each file binds `vortex-api` (`const { util, fs: vfs } = require("vortex-api")`, `require("vortex-api").util`, destructuring off `util`), so Node's own `fs` and `util` are not mistaken for Vortex's. A member read off a `util` or `fs` receiver that is never declared in the file is reported as an unresolved receiver rather than skipped.

The families (error classes, state helpers, `fs` wrappers, `util.toPromise`, `util.opn`, store shims, `onceMain`, `registerLoadOrderPage`, the removed game-store APIs, the deprecated `ExtensionInfo` keys in `info.json`, except `modId`: Vortex 2.8.2 and later read it again and this repo keeps it on purpose, so it is mapped to a family for the typings check but never scanned) are the `FAMILIES` table at the top of the script, which is the source of truth for names and replacement hints. The script also parses `resources/api.d.ts` and checks the table against it: a symbol tagged `@deprecated` there that no family claims is reported `UNMAPPED`, and a family symbol that lost its tag is reported `STALE`. Refresh `api.d.ts` first (see `feedback_api_audit_process`), then run this.

Scans `game-*`, `template-*`, `helper-*`, `zCustomGames`, `resources/browsers`, `resources/downloader` and `resources/templates`. Skips `zArchive` and `node_modules`.

### audit_deprecated_usage.js — Requirements

Node.js and the repo's `typescript` dev dependency (`npm install` at repo root). Reads `resources/api.d.ts`. Writes nothing.

### audit_deprecated_usage.js — Usage

```sh
node audit_deprecated_usage.js
node audit_deprecated_usage.js GAME_ID [GAME_ID ...]
node audit_deprecated_usage.js --files
node audit_deprecated_usage.js --json
node audit_deprecated_usage.js --strict
```

- No arguments — scans every root listed above.
- `GAME_ID [GAME_ID ...]` — only scans the listed ids. Resolves `game-<ID>`, then `template-<ID>`, then `helper-<ID>`; the shared `resources/` sources are skipped.
- `--files` — also lists every hit as `file:line symbol`, grouped by family.
- `--json` — writes machine-readable JSON to stdout instead of the text report.
- `--strict` — exits `1` on any hit in a family that is not marked tolerated, or on any `UNMAPPED` / `STALE` drift. Without it the exit code is always `0`.

### audit_deprecated_usage.js — Examples

```sh
node audit_deprecated_usage.js --files
node audit_deprecated_usage.js subnautica2 farcry --strict
```

### audit_deprecated_usage.js — Output

A table of family, hit count, file count and a note, then `Live hits: N in M families` and a typings line (`46 @deprecated symbols in resources/api.d.ts, all mapped to a family`, or the `UNMAPPED` / `STALE` entries). A family marked tolerated is expected to have hits and does not fail `--strict`: `registerLoadOrderPage` (the toggle-gated legacy load-order path) and the `fs` raw passthroughs (tagged in Vortex source only, the published typings drop the tag). Takes about ten seconds for the whole repo, mostly parsing the large `index.js` files.

With `--json`, stdout receives:

```json
{
  "timestamp": "2026-10-10T12:00:00.000Z",
  "scanned": { "jsFiles": 601, "infoJson": 300 },
  "typings": { "deprecated": 46, "unmapped": [], "stale": [] },
  "liveHits": 129,
  "strictFailed": true,
  "families": [{ "id": "toPromise", "hits": 38, "files": 38, "tolerated": null, "hint": "...", "locations": [{ "file": "game-x/index.js", "line": 1, "symbol": "toPromise", "form": "access" }] }, ...]
}
```

`form` is `access` (`util.x`), `destructure` (`const { x } = util`), `unresolved-receiver` or `info.json`.

---

## replay_installers.js

Runs real archive listings through a game extension's installers without Vortex and reports which installer claims each archive and where its files would land. The extension is loaded under the template test harness (`tests/harness/load-extension.js`), so the installers are the extension's own. For each archive they are tried in priority order; the first whose `testSupported` accepts the file list runs its install function, and the copy instructions and mod type it returns are printed. Nothing is installed or written. Use it before adopting a new mod source, or after an installer change, to see how a whole catalogue of real archives is handled.

### replay_installers.js — Requirements

Node.js 24. No packages beyond the repo's test harness.

### replay_installers.js — Usage

```sh
node replay_installers.js GAME_ID LISTINGS.json [--answer cancel|all] [--show N] [--state FILE]
node replay_installers.js stalker2heartofchornobyl modio_listings_stalker2.json
node replay_installers.js abioticfactor abiotic.json --answer all --show 10
node replay_installers.js controlresonant listings.json --state rmm_installed.json
```

- `GAME_ID` — extension id, with or without the `game-` prefix.
- `LISTINGS.json` — a list of `{ name, filename?, files }` with `/`-separated archive entry paths, as written by `modio_listings.py` or `mod_listings.py`. Entries with `files: null` are skipped. `filename` is passed to each installer's test and install functions as the archive path, as Vortex does, so installers that read the archive name (a Nexus mod id in it, say) replay the way they run.
- `--answer cancel|all` — how an installer's dialog is answered: `cancel` (default; the archive is reported as stopped after the dialog) or `all` (the "Install All" button of a multi-file chooser).
- `--show N` — copy instructions printed per archive (default 4).
- `--state FILE` — JSON merged over the harness's empty Vortex state, for installers that check what is already installed (a loader installed as a mod, the game's discovery path). Give only the keys that matter: plain objects merge key by key, anything else replaces. For example, `{"persistent": {"mods": {"controlresonant": {"rmm": {"id": "rmm", "type": "controlresonant-rmm"}}}}}` replays with Resonant Mod Manager installed, so resource mods take the manager's mod type instead of the root installer. The harness stages every archive as `nonexistent-staging`, so an installer that names folders after the archive shows that name.

### replay_installers.js — Output

- One block per archive: claiming installer and priority, mod type, files copied out of total, any dialog the installer raised, duplicate destinations, and the first N `source => destination` lines. `!!` marks an archive no installer claims or whose install stopped. An install stops when it throws, or when it has not finished after 5 seconds, usually because it reads real staging or asks something the harness cannot answer; the claim is still proven, the destinations are not.
- An installer whose `testSupported` throws prints a `!!` line (`testSupported threw`), is tallied as `<id> (test threw)`, and the next installer is tried.
- A tally per installer at the end.
- The harness imports `node:test`, so a few `ℹ tests 0` summary lines follow the output; ignore them.
- Exit code `1` when the extension or the listings file cannot be read.

---

## categorize_games.py

Scans all `game-*` extension folders and categorizes them by engine or framework based on the `Structure:` header comment and key code markers in each `index.js`. Writes one `.txt` file per engine category into `resources/lists/`, plus several non-exclusive "flag" lists (load order, one per downloader module in the family, Unreal Engine Mod Installer dependency, any inter-extension dependency, UE4-5 load-order parity, one template-parity list per engine family in the shape-parity registry, unreleased extensions, multi-game extensions, no real Steam app ID) evaluated for every game independently. Each line in the file is a `GAME_ID`.

Also called automatically by `new_extension.py` to add a newly created extension to the correct category file.

### categorize_games.py — Requirements

No additional packages required (Python stdlib only).

### categorize_games.py — Usage

```sh
python categorize_games.py
python categorize_games.py GAME_ID [GAME_ID ...]
python categorize_games.py --dry-run
```

Run without arguments to rebuild all category files from scratch by scanning every `game-*` folder.
Pass one or more positional `GAME_ID` args to add or update specific games (adds each to its correct file, removes from any others).
Use `--dry-run` to print what would be written without modifying any `.txt` files.

### categorize_games.py — Examples

```sh
python categorize_games.py
python categorize_games.py hogwartslegacy
```

### categorize_games.py — Output Files

| File                                                  | Category                              |
| ----------------------------------------------------- | ------------------------------------- |
| `resources/lists/games-ue4-5.txt`                     | Unreal Engine 4/5                     |
| `resources/lists/games-ue2-3.txt`                     | Unreal Engine 2/3                     |
| `resources/lists/games-unity-melonloader-bepinex.txt` | Unity + MelonLoader/BepInEx Hybrid    |
| `resources/lists/games-unity-umm.txt`                 | Unity + UMM                           |
| `resources/lists/games-farcrygame.txt`                | Far Cry / Dunia Engine                |
| `resources/lists/games-rpgmaker.txt`                  | RPG Maker                             |
| `resources/lists/games-snowdrop.txt`                  | Snowdrop Engine                       |
| `resources/lists/games-godot.txt`                     | Godot Engine                          |
| `resources/lists/games-cobra-acse.txt`                | Cobra Engine / ACSE                   |
| `resources/lists/games-reengine.txt`                  | RE Engine (REFramework / Fluffy)      |
| `resources/lists/games-reloaded2.txt`                 | Reloaded-II                           |
| `resources/lists/games-anvil.txt`                     | Ubisoft Anvil Engine (AnvilToolkit)   |
| `resources/lists/games-srmm.txt`                      | Shin Ryu Mod Manager (SRMM)           |
| `resources/lists/games-frostbite.txt`                 | Frostbite Engine (Frosty Mod Manager) |
| `resources/lists/games-basic.txt`                     | Basic / Proprietary (catch-all)       |

The engine categories above are mutually exclusive (one per game). The lists below are non-exclusive "flag" lists, evaluated for every `game-*` extension independently of its engine category and of each other:

| File                                                | Flag                                                                                                                                                                                                               |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `resources/lists/games-loadorder.txt`               | Non-UE4/5 games that call `context.registerLoadOrder`                                                                                                                                                              |
| `resources/lists/games-merge.txt`                   | Non-Unreal games that call `context.registerMerge`, i.e. carry their own file-merge handler                                                                                                                        |
| `resources/lists/games-mergemods.txt`               | Non-Unreal games that give `mergeMods` a callback instead of a boolean, i.e. name each mod's deployment folder themselves                                                                                          |
| `resources/lists/games-downloader.txt`              | Games with a bundled `downloader.js` module                                                                                                                                                                        |
| `resources/lists/games-downloader-bepinexbe.txt`    | Games with a bundled `bepinexbe_downloader.js` module (BepInEx bleeding-edge builds)                                                                                                                               |
| `resources/lists/games-downloader-codeberg.txt`     | Games with a bundled `codeberg_downloader.js` module (Codeberg / any Forgejo-Gitea instance)                                                                                                                       |
| `resources/lists/games-downloader-dropbox.txt` | Games with a bundled `dropbox_downloader.js` module (Dropbox share links) |
| `resources/lists/games-downloader-fcmodding.txt`    | Games with a bundled `fcmodding_downloader.js` module (Far Cry Mod Installer)                                                                                                                                      |
| `resources/lists/games-downloader-gamebanana.txt`   | Games with a bundled `gamebanana_downloader.js` module                                                                                                                                                             |
| `resources/lists/games-downloader-moddb.txt`        | Games with a bundled `moddb_downloader.js` module                                                                                                                                                                  |
| `resources/lists/games-downloader-modworkshop.txt`  | Games with a bundled `modworkshop_downloader.js` module                                                                                                                                                            |
| `resources/lists/games-downloader-razedmods.txt` | Games with a bundled `razedmods_downloader.js` module (Visual Redemption) |
| `resources/lists/games-downloader-thunderstore.txt` | Games with a bundled `thunderstore_downloader.js` module                                                                                                                                                           |
| `resources/lists/games-requires-extension.txt`      | Games that declare any `context.requireExtension` dependency on another Vortex extension, hard or optional. A hard dependency (no third argument) stops the extension loading at all when the other one is missing |
| `resources/lists/games-ue4-5-parity.txt`            | UE4-5 games at `template-ue4-5` load-order parity (custom UE4SS + LogicMods pages)                                                                                                                                 |
| `resources/lists/games-unity-hybrid-parity.txt`     | Unity+MelonLoader/BepInEx games with every function/toggle `template-unitymelonloaderbepinex-hybrid` HEAD has, same rule                                                                                          |
| `resources/lists/games-anvil-parity.txt`            | Anvil games with every function/toggle `template-anvilengine` HEAD has, same rule. No toggle exemptions                                                                                                           |
| `resources/lists/games-farcry-parity.txt`           | Far Cry (Dunia) games with every function/toggle `template-farcry` HEAD has, same rule. No toggle exemptions                                                                                                      |
| `resources/lists/games-reloaded2-parity.txt`        | Reloaded-II games with every function/toggle `template-reloaded2` HEAD has, same rule. No toggle exemptions                                                                                                       |
| `resources/lists/games-cobra-acse-parity.txt`       | Cobra Engine (ACSE) games with every function/toggle `template-cobraengineACSE` HEAD has, same rule. No toggle exemptions                                                                                         |
| `resources/lists/games-frostbite-parity.txt`        | Frostbite games with every function/toggle `template-frostbite` HEAD has, same rule. `game-battlefield1` excepted                                                                                                 |
| `resources/lists/games-godot-parity.txt`            | Godot games with every function/toggle `template-godot` HEAD has, same rule. No toggle exemptions                                                                                                                 |
| `resources/lists/games-reengine-parity.txt`         | RE Engine (Fluffy) games with every function/toggle `template-reframework-fluffy` HEAD has, same rule. `game-unchartedlegacyofthievescollection` excepted                                                         |
| `resources/lists/games-rpgmaker-parity.txt`         | RPG Maker games with every function/toggle `template-rpgmaker` HEAD has, same rule. No toggle exemptions                                                                                                          |
| `resources/lists/games-snowdrop-parity.txt`         | Snowdrop games with every function/toggle `template-snowdropengine` HEAD has, same rule. No toggle exemptions                                                                                                     |
| `resources/lists/games-srmm-parity.txt`             | SRMM (Shinryu Mod Manager) games with every function/toggle `template-shinryu` HEAD has, same rule. No toggle exemptions                                                                                          |
| `resources/lists/games-ue2-3-parity.txt`            | UE2-3 (TFC Installer) games with every function/toggle `template-tfcinstaller-ue2-3` HEAD has, same rule. No toggle exemptions                                                                                    |
| `resources/lists/games-unity-umm-parity.txt`        | Unity+UMM games with every function/toggle `template-unity-umm` HEAD has, same rule. No toggle exemptions                                                                                                         |
| `resources/lists/games-unreleased.txt`              | Extensions with no real Nexus page URL in `EXTENSION_URL` — never published, excluding the ids in `games-never-upload.txt`                                                                                         |
| `resources/lists/games-multi-game.txt`              | Extensions that call `context.registerGame` or `applyGame(context, ...)` more than once, i.e. bundle several distinct games/variants behind one Nexus page                                                                                     |
| `resources/lists/games-no-steamappid.txt`           | Games with no `STEAMAPP_ID`-family const (bare or per-variant suffixed) at a real numeric value; no Steam release (Epic/Xbox/GOG-only titles, or a store-agnostic front end like `gzdoom`)                        |

`resources/lists/games-uemi-migrated.txt` is a static, hand-maintained record of the 7 games
that used to require the "Unreal Engine Mod Installer" extension before the
`polymorphic-exploring-fiddle` plan (2026-09-20) gave each its own `UE5_SORTABLE_ID` pak
modtype/installer and dropped the dependency. It is NOT written by `categorize_games.py` and
is not refreshed on any run — kept purely for reference, since the live `games-uemi.txt` flag
list this used to populate was removed once it would always come back empty.

### categorize_games.py — Detection

Each game is matched against the engine categories in order — the first match wins. Detection uses the `Structure:` comment on line 3 of `index.js` as the primary signal, with fallback checks for unique code markers such as `const UNREALDATA =`, `const ATK_ID =`, etc. The flag lists are computed separately via dedicated predicates (`is_load_order_game`, `is_merge_game`, `has_mergemods_callback`, `has_downloader_js`, `has_bepinexbe_downloader_js`, `has_fcmodding_downloader_js`, `has_gamebanana_downloader_js`, `has_moddb_downloader_js`, `has_modworkshop_downloader_js`, `has_thunderstore_downloader_js`, `has_extension_dependency`, `has_ue4ss_load_order_parity`, `has_family_parity`, `is_unreleased_extension`, `has_any_steamapp_id`) in `vortex_utils.py`. The UE4-5 parity predicate keys off the `Ue4ssContextMenu` component, which only exists in games that took the whole load-order region (PAK + custom UE4SS + LogicMods pages) from `template-ue4-5`. Every other parity list comes from one row of the `SHAPE_PARITY_FAMILIES` registry in `vortex_utils.py` (13 engine families): `has_family_parity` checks the row's engine and then runs `has_template_shape_parity`, which diffs the game's `index.js` against its own template's HEAD (function names + boolean toggles) rather than checking a single marker — see `audit_parity.py` below for the full mechanism.

`games-merge.txt` and `games-mergemods.txt` track two unrelated features that share a word. `context.registerMerge` merges file _contents_ during deployment. `mergeMods` picks the deployment _destination folder_: `true` merges every mod into one tree, `false` gives each its own folder, and a function returns the folder name per mod - which is how an extension writes a numbered load-order prefix at deploy time. Nearly every extension sets the boolean somewhere in its game spec, so only the callback form is listed. Both predicates strip comments first, and `has_mergemods_callback` matches only a literal function value: a bare identifier (`mergeMods: reZip`) is skipped, because in these extensions those names are boolean consts.

No host has an inline-download list. GitHub requirements are tracked by `games-downloader.txt` — the shared `downloader.js` module is GitHub-sourced — and GameBanana, ModDB, ModWorkshop, Thunderstore, Codeberg, Dropbox, and builds.bepinex.dev by their own `games-downloader-*.txt` module lists. Those lists hold the extensions that carry the module, not everything that fetches from the host: `audit_modules.py` reports the direct-asset URLs still fetched by hand. A bare host URL left in an extension is usually a browse link behind an `Open <host> Page` button, which was never counted as a download.

Browser modules (`resources/browsers/`) have no list of their own, and the `games-downloader-*.txt` lists are not their roster either. A browser page and a downloader module are independent decisions: the page means the site has a live scene for the game, the downloader means the extension has a requirement hosted there, and most ModDB browser adopters carry no `moddb_downloader.js`. Find current adopters by looking for a bundled `*_browser.js` file; `audit_modules.py --sites --adopted` lists them by site.

### categorize_games.py — unreleased list

`games-unreleased.txt` flags extensions that have never been published to Nexus Mods. The signal is the `EXTENSION_URL` const, which is filled in by hand once the extension's Nexus page exists: a missing, empty, `"XXX"` or non-Nexus value means unpublished. All three JavaScript quote styles are matched, since single-quoted and backtick literals both occur in these extensions.

Because the const is hand-maintained rather than checked against Nexus, the list is a starting point rather than proof. An extension that shipped without its const being updated would be listed, and one that parked a real URL before shipping would not.

`release_extension.py --upload` also prunes this file directly: any game whose upload succeeds is removed from it at the end of the run, so a first release does not leave a stale entry behind until the next categorize run. The two writers agree — an uploaded extension has a real `EXTENSION_URL`, so a later categorize run reaches the same list.

Nothing in `index.js` marks a permanent test bed — an extension run live to verify changes, versioned and changelogged normally, but never uploaded — so those are excluded by ID through `resources/lists/games-never-upload.txt` — a hand-maintained list (this script never writes it) that `vortex_utils.py` loads as `NEVER_UPLOAD_GAMES`, aliased here as `UNRELEASED_LIST_EXCLUDED_GAMES`. It holds the permanent test beds plus Personal-version extensions for games NexusMods supports officially; `release_scope.py` and `release_extension.py --upload` read the same set. Add an ID to that file when a new permanent case appears, so `games-unreleased.txt` stays a list of extensions genuinely awaiting a first release.

`resources/lists/games-deprecated.txt` is the other hand-maintained list of game IDs this script never writes: retired extensions that stay in the repo frozen and are never updated or released again. `vortex_utils.py` loads it as `DEPRECATED_GAMES`; `release_extension.py --upload` refuses its ids, `releasable_game_ids()` and `release_scope.py` leave them out, and `audit_mod_pages.py` skips their pages. Add an ID to that file when an extension is retired.

`resources/lists/games-external-blocked.txt` is a hand-maintained list of game IDs with a planned feature that cannot be built until something outside the repo ships (a third-party injector, mod loader or mod manager adding support). Each line is the id, then a `#` comment naming the feature and what it waits on. No script reads or writes it; it replaces the CHANGELOG `## Planned Improvements` bullets those features used to sit in. Add an id when such a feature is shelved, remove it when the feature is built (the build then gets its own changelog bullet).

`resources/lists/framework-audit-reviewed.txt` is also hand-maintained and never written here. It is not a game list: `audit_frameworks.py` reads it to skip candidates already checked.

---

## audit_modules.py

Mechanical layer for the browser and downloader module audit. Read-only. Checks that every bundled copy of a shared module matches its canonical file in `resources/downloader/` or `resources/browsers/` and is wired correctly, then looks for extensions that could gain a module. Also replaces the former mod.io-only lookup: `--sites modio` prints each game's `modioGame` value, mod count and download access.

### audit_modules.py — Requirements

Python standard library plus `vortex_utils.py`. No API key: every site is read through a keyless endpoint (`resources/MODIO_API.md`, `resources/THUNDERSTORE_API.md`, `resources/MODWORKSHOP_API.md`, `resources/GAMEBANANA_API.md`, `resources/MODDB_API.md`).

### audit_modules.py — Usage

```sh
python audit_modules.py
python audit_modules.py --sites
python audit_modules.py --sites modio moddb
python audit_modules.py --sites --loose
python audit_modules.py --sites --adopted
python audit_modules.py --sites --json module_audit.json
```

- `--sites [SITE ...]` — look extensions up on `thunderstore`, `modio`, `modworkshop`, `gamebanana`, `moddb`, `fcmodding`; no names means all of them. A few minutes for all.
- `--loose` — add fuzzy name matches (containment, or similarity of 0.85 or more). Candidates only: `RuneScape: Dragonwilds` matches mod.io's classic `RuneScape`, a different game.
- `--adopted` — also print rows for extensions that already bundle that site's browser.
- `--json FILE` — write the whole report as JSON.

### audit_modules.py — Checks

Parity, offline, every run. Scope is `game-*`, `template-*` and `helper-*`; `zCustomGames` and `zArchive` are skipped.

- **Copies.** md5 against canonical. A frozen extension prints as excepted. `MODULE_COPY_EXCEPTIONS` holds permanent divergences, each with a predicate: `game-dragonagetheveilguard/downloader.js` may differ only in its `normalizeFrostyVersion` swap, so a missed propagation wave still fails it.
- **Wiring.** A module bundled but never required, required but not bundled, a source browser without `base_browser.js` or the reverse, a destructured name the module does not export, and a browser page with no `register*Browser` or `once*Browser` call.
- **Template snippets.** Each `template_*.js` imports only what its module exports.
- **Lists.** Each `games-downloader*.txt` against the disk. Reports only; `categorize_games.py` regenerates them.

Downloader candidates, offline, every run: a live direct-asset URL on a supported host, or a `browse-for-download` route. A bare releases page is a link and is not counted. Rows are grouped by upstream, so a loader many games fetch by hand stands out, and split by whether the extension already bundles that host's module. Upstreams in `HAND_ROLLED_EXCLUDED` (REFramework-nightly, Reloaded-II, FrostyToolsuite, DatapathFixPlugin) stay hand-rolled by decision: each prints as one line with its extension count and leaves the groups.

Browser candidates, `--sites` only:

| Site           | Lookup                                      | Match order                  | Count                                 |
| -------------- | ------------------------------------------- | ---------------------------- | ------------------------------------- |
| `thunderstore` | Ecosystem schema, one request               | Steam id, Epic id, then name | Community listing count               |
| `modio`        | Every mod.io game                           | Steam id, then name          | Total mods                            |
| `modworkshop`  | Every ModWorkshop game                      | Steam id, then name          | Game's `mods_count`                   |
| `gamebanana`   | Name search per extension                   | Name                         | Sum of the mod root categories        |
| `moddb`        | RSS feed per derived slug, 404 means no page | Feed title vs name, else slug | Files per month, oldest feed item to now, 90 days at least |
| `fcmodding`    | `games-farcrygame.txt`, no network          | Closed set                   | None                                  |

There is no cutoff. Every match is listed, most mods first, and a row below `THIN_MODS` (10 mods) or `THIN_FILES_PER_MONTH` (1 file a month on ModDB) is marked `thin`. Rows at exactly zero fold into one list under the table: the page exists but holds nothing, which is common on ModDB. Matches recorded in `CANDIDATE_DECLINED` print under their own heading with the reason.

A `short` match is an exact hit on `GAME_NAME_SHORT` only, which drops the subtitle or edition, so it can be an older game of that name. A ModDB `slug` match means the feed title differed from the game's name, so the page may be another game. Check both by hand.

The ModDB feed holds ten items, so its rate tops out at 3.33 files a month: ten files inside 90 days. One author's burst of variants reaches that as easily as a busy scene, so read the page before calling it live.

### audit_modules.py — Output

Parity section, downloader candidates, then one table per site, then any lookups that failed and a summary line. Exit code `1` on any parity or wiring problem, `0` otherwise. Candidates never fail the run.

---

## audit_parity.py

Mechanical layer for the template-parity audit: UE4-5 load-order parity plus template shape parity for every engine family in the `SHAPE_PARITY_FAMILIES` registry (Unity hybrid, Anvil, Far Cry, Reloaded-II, Cobra/ACSE, Frostbite, Godot, RE Engine, RPG Maker, Snowdrop, SRMM, UE2-3, Unity UMM). Regenerates the parity-related `resources/lists/` flag lists via `categorize_games.py`, then reports on games not yet at parity and a couple of invariants a stale or partial port can silently break.

### audit_parity.py — Requirements

No additional packages required (Python stdlib only). Calls `categorize_games.py` as a subprocess unless `--no-regen` is passed.

### audit_parity.py — Usage

```sh
python audit_parity.py
python audit_parity.py --json
python audit_parity.py --no-regen
python audit_parity.py --game ID [ID ...]
python audit_parity.py --game ID [ID ...] --bodies NAME,NAME
python audit_parity.py --game ID [ID ...] --diff NAME,NAME
python audit_parity.py --game ID [ID ...] --count NAME,NAME
python audit_parity.py --game ID [ID ...] --needs [NAME,NAME]
```

`--needs` (with `--game`) is the check to run BEFORE `splice_template_functions.py`. It reads the template bodies of the functions the game is about to receive (its missing functions from the shape diff, or the names given) and lists every template top-level name they use, in three groups: **not declared in the game** (add it first, or the spliced body throws `ReferenceError` at run time while `lint_extensions.js` and `node --check` stay green; this includes names bound by a destructured `require`, such as `VortexError`), **missing toggles** the bodies depend on (port them with the block), and **declared in both with different text** (the same name meaning two things: `template-frostbite`'s `FROSTY_FOLDER` is `"FrostyModManager"` but `game-dragonageinquisition` used it for its own game subfolder). Names that arrive with the splice itself (another missing function or toggle) are not reported; trailing `//` comments, template `XXX` placeholders and destructured `require` lists are ignored when comparing text. It is a whole-word heuristic, not a parser, so a name only mentioned in a string can show up. Exit 1 when any name is undeclared or a given name is not a top-level template function (printed as skipped), 0 otherwise; `--json` gives `{ game, template, examined, not_template_functions, undeclared, missing_toggles, differing }` per game. After the splice, `oxlint -c .oxlintrc.json -D no-undef` is the matching check on the finished file.

`--count` (with `--game`) adds a whole-word occurrence count of each named identifier per game (`counts={...}`, a `counts` object in `--json`): the written-side half of a post-patch identifier sweep, where a toggle should read declaration + each gate and a spliced function declaration + each call site. It never affects the exit code.

`--game` is a live check of just those games: it measures each against its own family template (found via `detect_engine`), ignores the parity lists on disk, never regenerates anything, and exits 1 unless every game is at parity. `--bodies` adds an equality check of the named top-level functions against the template, which proves a splice was verbatim (trailing whitespace is ignored: the splicer drops a `//*/` toggle token after the closing brace, which used to make a verbatim splice read as `differs`). `--json` works with both.

`--diff` (with `--game`) replaces the parity report with a unified diff of each named function, template vs game, under a `## <game> <name>: identical | N diff lines | missing in ...` header. Read-only; exit 1 only when a game has no `index.js` or is not in a shape family. It shows what `--bodies` calls `differs`.

Run without arguments to regenerate every parity-related list and print a full report. `--json` emits a structured report instead of the text summary (for CI or a scripted follow-up). `--no-regen` skips the `categorize_games.py` rebuild and reports against whatever is already on disk in `resources/lists/`. A game still named in a list whose folder no longer exists is skipped rather than crashing the report.

### audit_parity.py — Output

**UE4-5:** reports `at_parity`/`total` against `games-ue4-5-parity.txt`, lists games not yet at parity (informational — most are simply mid-migration), and checks the `ue4ssLoadOrder`/`logicModsLoadOrder` toggle-pairing invariant across every UE4-5 game (a game with UE4SS load order dormant must have LogicMods load order dormant too, since LogicMods needs UE4SS's `BPModLoaderMod` to feed it). `game-marvelrivals` is carved out permanently — no UE4SS/LogicMods code at all, by design.

**Shape families:** for every row of `SHAPE_PARITY_FAMILIES` (Unity hybrid, Anvil, Far Cry, Reloaded-II, Cobra/ACSE, Frostbite, Godot, RE Engine, RPG Maker, Snowdrop, SRMM, UE2-3, Unity UMM), reports `at_parity`/`total` and, for every game not at parity, prints its missing function/toggle counts against its own template's HEAD — the same measurement the `unity-loader-downloader-migration` plan tracked by hand, wave over wave. Extra functions/toggles a game has beyond its template are reported as informational only, never as a parity failure — a game's own unique code (e.g. `mousepiforhire`'s BepLoader patch, `romestead`'s ModSettingsMenu, `ghostreconbreakpoint`'s buildtable installers) is expected, not drift.

**Toggle exemptions:** only the Unity hybrid family has one — `isXna` is exempted from the toggle diff in both directions (it selects an engine variant, not an optional subsystem). Every other template's booleans gate optional subsystems, so a missing one is always a pending port rather than a deliberate variant. Anvil and Far Cry started at zero: no Anvil extension carried a single boolean feature toggle before the template gained its EDIT ZONE, and the Far Cry games carry one of the template's five.

**Carve-outs:** permanent, by explicit user decision, printed as `EXCEPTED - <reason>` and kept in the family's registry row in `vortex_utils.py`: `game-menace`, `game-mywintercar` and `game-hollowknightsilksong` (`UNITY_PARITY_KNOWN_EXCEPTIONS` — silksong has its own Customizer skin installer in place of the template's Texture Replacer installer), `game-unchartedlegacyofthievescollection` (`REENGINE_PARITY_KNOWN_EXCEPTIONS` — a Naughty Dog game installed through Fluffy, not an RE Engine title) `game-battlefield1` (`FROSTBITE_PARITY_KNOWN_EXCEPTIONS` — a frozen extension), `game-dragonagetheveilguard` (same map — modern Frosty through the shared downloader plus its own SDK patch family replace the template's DatapathFix half) and `game-roadtovostok` (`GODOT_PARITY_KNOWN_EXCEPTIONS` — a Metro Mod Loader game, the template's Godot Mod Loader half would be dead code). Every other family has none.

**`--json`:** `ue4_5` plus one top-level key per registry row — `unity_hybrid`, `anvil`, `farcry`, `reloaded`, `cobra_acse`, `frostbite`, `godot`, `reengine`, `rpgmaker`, `snowdrop`, `srmm`, `ue2_3`, `unity_umm`. The Unity report used to be nested as `unity.hybrid`.

Exit code `1` if the UE4-5 toggle-pairing invariant is violated anywhere, `0` otherwise. A nonzero pending-games count is not a failure by itself.

---

## verify_propagation.py

Proves a template fix reached the games it was propagated to. It derives the changed functions from the template diff (the template at `OLD_REF` against the template now), then for each game checks every one: a game whose function was byte-identical to the template's old text before the patch must now be byte-identical to the new text; a game's own variant is reported as patched or untouched; a function missing from the game is a problem. Complements `audit_parity.py --game --bodies`, which compares named functions game against template only and cannot tell "was already the old template" from "the game's own variant". Read-only.

### verify_propagation.py — Requirements

No additional packages required (Python stdlib only). `git` on `PATH`; the template, the games and the refs must be in the repo.

### verify_propagation.py — Usage

```sh
python verify_propagation.py TEMPLATE OLD_REF GAME_ID [GAME_ID ...]
python verify_propagation.py TEMPLATE OLD_REF --list resources/lists/games-xxx-parity.txt
python verify_propagation.py TEMPLATE OLD_REF --list FILE GAME_ID ...
python verify_propagation.py TEMPLATE OLD_REF ... --new-ref REF
python verify_propagation.py TEMPLATE OLD_REF ... --game-ref REF
python verify_propagation.py TEMPLATE OLD_REF ... --functions NAME,NAME
python verify_propagation.py TEMPLATE OLD_REF ... --residual
python verify_propagation.py TEMPLATE OLD_REF ... --changelog-key "bullet text" [--changelog-key ...]
python verify_propagation.py TEMPLATE OLD_REF ... --strict --json
```

`TEMPLATE` is a template folder name (`template-ue4-5`) or its short name (`ue4-5`); `GAME_ID` is bare. `OLD_REF` is the commit before the template change. The template's new text is the working-tree `index.js` unless `--new-ref` names a commit. The games' old text comes from `--game-ref` (default `HEAD`, right while the patch is uncommitted; pass the commit before the patch once it is committed); their new text is always the working tree. Line endings are normalised. `--functions` limits the comparison; `--list` may repeat and adds to the ids.

Only `function name()` / `async function name()` declarations at column 0 are compared (`vortex_utils.top_level_function_text`); arrow-style `const name = () =>` is not. A function the template added counts as changed, so a helper a fix introduces must match the template in every game. Functions only the old template had are listed and not checked.

Two optional checks add `PROBLEM` lines to the same report. `--residual` is the "no old defect pattern left in the family" done criterion: it dry-runs `patch_extensions.patch_template_gap_fixes` on each game's working-tree source and reports any pair that would still apply (the patch is the oracle, so a game the patch skips on purpose, like the UE4-5 games whose `LOGICMODS_PATH` already ends in the folder, is not reported). `--changelog-key` (repeatable) takes a bullet text the patch wrote: each key may appear at most once per game and only above the first dated `## [x.y.z]` section, and the released text from that section down must equal the `--game-ref` copy. A key a game does not carry is fine, since bullets are per game; it proves placement, not coverage.

### verify_propagation.py — Output

A header with the changed functions, then `PROBLEM <game>: <function>: ...` for each failure and `REVIEW <game>: own variant, patch left untouched: ...` for each variant nothing patched (where a missed fix hides), then one summary line (functions now identical to the new template, own variants patched and untouched, problems). `--json` emits `{ template, old_ref, changed, removed, games: [{ game, problems, exact, patched, untouched }] }`. Exit `0` = no problem, `1` = a problem (or an untouched variant with `--strict`), `2` = could not run (unknown template, bad ref, no games).

---

## audit_mod_pages.py

Mechanical layer for the mod-page audit: checks every `game-*` and `helper-*` extension's Nexus mod page against the two-tag policy (`Game Extension` 4694 + `AI Assisted` 4902, no others), and re-verifies live via GraphQL introspection that the mod-page "allow users to add tags/images/videos" permission switches are still unreadable through any API tier.

Extension-to-mod-page mapping comes from each folder's `index.js` `EXTENSION_URL`, not a hardcoded domain — nearly every extension publishes under the `site` domain, but `game-bloodborne` publishes under its own game's domain, so the numeric `gameId` each domain needs is resolved live and cached per domain rather than assumed. A `game-*` folder with no `EXTENSION_URL` is treated as unreleased and silently skipped (most are pre-release test beds); a `helper-*` folder is different — every one that exists is a real, already-shipped tool, so a missing `EXTENSION_URL` (or a missing `index.js` entirely, e.g. a bundled `.bat`-only tool) is reported as a problem finding instead of skipped. `helper-*` pages are exempt from the two-tag policy (2026-10-10 user call): they may carry any tags and are never reported as missing or stray. Their page is still fetched, so a dead page remains a finding. A second pass queries the account's full `site`-domain mod list to name anything with no local match: a newly published extension whose `EXTENSION_URL` isn't filled in yet, or a non-extension mod uploaded under the same account.

### audit_mod_pages.py — Environment Variables

| Variable        | Required | Description                                                                       |
| --------------- | -------- | ----------------------------------------------------------------------------------- |
| `NEXUS_API_KEY` | Required | Nexus Mods API key. Read from env var, with HKCU/HKLM registry fallback.            |

### audit_mod_pages.py — Requirements

No additional packages required (Python stdlib only). Needs `NEXUS_API_KEY`.

### audit_mod_pages.py — Usage

```sh
python audit_mod_pages.py
python audit_mod_pages.py --json
python audit_mod_pages.py --show-suppressed
python audit_mod_pages.py --gallery
```

Run without arguments for a full text report. `--json` emits a structured report instead. `--show-suppressed` lists suppressed/excluded extensions individually instead of just a count. `--gallery` also counts each live page's images. It makes one v3 `getMod` call per page, around 280 in all, because `getModsBatch` and the GraphQL `Mod` type do not return images, so it stays opt-in. Combine it with `--json` for the keys `gallery` and `gallery_errors`.

### audit_mod_pages.py — Output

Four buckets: **OK** (exactly the two required tags), **Helper pages (tag policy exempt)** (live `helper-*` pages listed with whatever tags they carry; JSON key `tag_exempt`), **Needs attention** (`game-*` pages with missing tag(s) and/or stray tags, with the mod's live `name`/`status` — also where a `helper-*` folder with no resolvable `EXTENSION_URL` or a dead page lands, as a problem finding), and **Suppressed/excluded** — unreleased `game-*` extensions (no live page yet, silently skipped, not counted), `battlefield1` (frozen, same carve-out as the store-id audit), and any `//!audit-skip: modpage-tags - <reason>` marker on the `EXTENSION_URL` line.

Also lists mods on the account's `site` domain with no local `game-*` match — non-extension mods (Anti-Stutter, XeSS, etc.) and anything published from outside this repo (e.g. `extension-re-engine-wrapper`'s dependency mod). Named, but never tag-checked: the two-tag policy does not cover non-extension mods (2026-10-10 user call), so this list is status reporting only, not a worklist.

Finally, live-introspects the `Mod` type and the non-Collection-scoped half of `Mutation` for any field name suggesting the user-tag/user-media permission switches have become API-visible (`allowUser*`, `userTag*`, `userMedia*`, `manuallyVerify*`, `userPermission*`). Confirmed absent as of 2026-09-27 — this check exists so that finding is re-verified every run instead of silently going stale as a hardcoded assumption.

With `--gallery`, adds a **Gallery images** section: pages per image count, then the pages with no images and those with more than one. A page's count is its distinct image URLs across `gallery_images` and `primary_image`, because the primary image is sometimes missing from the gallery list, so a page with one gallery image can count as two. This section is status only: no image policy exists, so a count or an unreadable page never lands under **Needs attention** and never changes the exit code.

This audit is read-only. No Nexus API tier can add/remove a mod tag or toggle a mod page's media/tag permission switches (confirmed exhaustively across v1/v3 REST and v2 GraphQL — see `resources/NEXUS_GRAPHQL_API.md` "What You Cannot Do"), so output is a report for manual remediation on the site, never an auto-fix.

Exit code `1` if anything lands under **Needs attention** — a non-suppressed extension with a missing or stray tag, a mod page that cannot be fetched (dead or unresolvable), or a `helper-*` folder with no resolvable `EXTENSION_URL` — `0` otherwise. Warnings and the missing-`NEXUS_API_KEY` error go to stderr, so `--json` output on stdout always parses. A `helper-*` row is identified by its folder suffix (`helper-falloutlondonsetup` → `falloutlondonsetup`), never by its `GAME_ID` const, which names the helper's target game.

---

## audit_frameworks.py

Mechanical layer for the framework audit: looks through each game's Nexus mods for modding frameworks its extension would need real changes to support. A framework the extension's existing installers already cover, such as one that loads regular mods from the `~mods` folder, needs no change and is not a finding. Read-only: the output is a worklist to judge by hand, never a patch.

Each template family has a profile in `PROFILES` that decides what counts as handled and which verdicts apply. The families are `ue4-5` (`games-ue4-5.txt`), `unity` (`games-unity-melonloader-bepinex.txt`) and `basic` (`games-basic.txt`). `games-deprecated.txt` and `games-never-upload.txt` are excluded unless a game is named on the command line, and a named game with no profile is reported as could not be checked. The paragraphs below describe the UE4-5 profile; the Unity and basic differences follow them.

The first signal is the requirement graph. It scans the game's top 60 mods by downloads for mods that at least 5 others require, plus on-site mods that at least 3 top mods name as a requirement. Popular content mods get required too, so the count only picks candidates. Each candidate's own archive and up to 12 dependents' archives (Nexus returns a sample of 20) then decide the verdict.

The second signal is file name fingerprints. It samples up to 240 files for each of `.json`, `.toml`, `.yaml`, `.xml` and `.ini` that the game does not already handle, and reports a name recurring across 5 or more mods. This catches a framework whose dependents declare no requirement. It is noisier, because it cannot see whether the file sits beside a pak.

An extension counts as handled when it is in the pak family or the game's `PAKMOD_EXTRA_EXTS`, or when the game's `index.js` quotes it and `template-ue4-5` does not (a game-specific installer). A dependent one of the game's own installers would take is left out: a `.uplugin` plus the game's `MODKITMOD_FILE` when `hasModKit` is on, or a file name the game's `index.js` quotes and the template does not (inzoi's `appearance.dat`). Those file names are never fingerprints either.

The Unity profile has no pak concept. Any archive with a `.dll` goes to the plugin installer, so the gap it looks for is dependents with no `.dll` that no other installer claims and that would reach the fallback installer. Handled extensions are `.dll`, the assets extensions, `.png` when `hasTextureReplacer` is on, `.json` when `hasCustomMods` is on, anything in a `*_EXTS` constant only the game defines, and anything the game quotes beyond the template. A dependent holding the game's `_Data` folder is left out, because the root installer takes it. Fingerprints also sample `.cfg` and skip file names the template quotes.

The basic profile relies on `native-code` and `external`. It reports `loose-files` only for a game that quotes its own mod extension, because a game with none sends whole archives to its mod folder and an unhandled extension means nothing there. Save and settings extensions (`.sav`, `.save`, `.ini`, `.cfg`) neither mark a mod format nor count as unhandled files. A game whose `nexusPageId` is a constant is audited on that constant's domain (`gzdoom` uses `doom1993`).

### audit_frameworks.py — Environment Variables

| Variable        | Required | Description                                                              |
| --------------- | -------- | ------------------------------------------------------------------------ |
| `NEXUS_API_KEY` | Required | Nexus Mods API key. Read from env var, with HKCU/HKLM registry fallback. |

### audit_frameworks.py — Requirements

No additional packages required (Python stdlib only). Needs `NEXUS_API_KEY`.

### audit_frameworks.py — Usage

```sh
python audit_frameworks.py
python audit_frameworks.py --family basic
python audit_frameworks.py deadasdisco tekken8
python audit_frameworks.py --json
python audit_frameworks.py --show-dropped
python audit_frameworks.py --min-requirers 10
python audit_frameworks.py nioh3 --samples DIR
```

Run without arguments for every game in every family. `--family` limits the run to one family and can be repeated. `--json` emits a structured report instead. `--show-dropped` lists dropped and already-reviewed candidates with the reason, not just the counts. `--min-requirers` changes the candidate threshold (default 5).

`--samples DIR` also replays real archives for every game with a row: each finding's own mod plus up to 3 dependents, and up to 3 mods carrying each of the 2 most common fingerprints. Listings come from `nexus_mod_preview.py`, and `replay_installers.js` runs them through the game's real installers. The report gains a `[samples]` line per game with the installer tally and the archives that were unclaimed or reached the fallback installer (`samples` in `--json`). `DIR` keeps each listing and the full `replay_<game>.txt`; nothing else is written. It adds several requests per mod, so name the games or a family.

A mod counts as named by `index.js`, and so is dropped, when its id is in a `*_PAGE_NO` constant, when its full name or leading name (before a version, credit or ` - ` subtitle, 6 characters or longer) appears with doubled letters collapsed, as an acronym, or as one of its own native file names.

### audit_frameworks.py — Output

One block per game with something to check, each row tagged with what it needs:

- **`extra-exts`** — dependents ship an extension beside their paks that the pak installer would drop. The usual fix is `PAKMOD_EXTRA_EXTS`.
- **`loose-files`** — dependents ship an unhandled extension away from any pak, and `index.js` never names the candidate (a named framework already has an installer for its mods' files). The usual fix is a new mod type or installer.
- **`native-code`** — the candidate ships a `.dll`, `.asi` or `.exe` and `index.js` never names it. Check whether it installs correctly or needs a requirement entry.
- **`external`** — an off-site requirement that at least 3 top mods list and `index.js` never names. There is no archive to read, so check it by hand. Links to the stock UE4SS GitHub project (`UE4SS-RE/RE-UE4SS`) are left out, since the extensions install it; a custom UE4SS build hosted elsewhere is still reported.
- **`fingerprint`** — a file name recurring across sampled mods.
- **`loader-build`** (Unity) — the candidate ships a BepInEx or MelonLoader core tree and is not the page the game's `BEPINEX_PAGE_NO`, `MELON_PAGE_NO` or `CUSTOMLOADER_PAGE_NO` points at. If it is more than a stock repack, the usual fix is that page constant.
- **`custom-loader`** (Unity) — the candidate ships a proxy dll or `.exe` with no such tree, and `index.js` never names it. The usual fix is the `hasCustomLoader` toggle set.

Unity uses `loose-files` for dependents that reach the fallback installer, and leaves off-site BepInEx and MelonLoader links out of `external`. A Unity candidate that is only plugin dlls is dropped.

A candidate with none of these is dropped: pak-only content mods, script or LogicMods loaders the UE4SS installers already cover, signature-bypass loaders (a `bitfix` folder or a known sig bypass file such as `sig.lua`), which the universal sig bypass already covers, and mods `index.js` already names. Each game checks at most 10 candidates. Any past that cap appear under dropped as not checked.

Candidates checked and found to need no change go in `resources/lists/framework-audit-reviewed.txt`, a hand-maintained list this script never writes. Each line is `scope|target|reason`: scope is a `GAME_ID`, `*`, or `@<family>` for one template family, and target is part of a mod name, `=<name>` for the whole name only, `mod:<id>`, or `file:<name>` (`*` wildcards allowed). Name targets ignore case and punctuation. A plain name target matches any mod name containing it, so a broad one hides more than intended: `*|UE4SS` used to hide custom UE4SS builds such as legobatman's LOTDK UE4SS, which is why that entry is now `@ue4-5|=UE4SS`. A line with no reason is ignored with a warning.

A game with no Nexus page (gzdoom) is listed under "Not on Nexus" and does not affect the exit code. Exit code `1` if any game has a finding or could not be checked, `0` otherwise. Progress and warnings go to stderr, so `--json` output on stdout always parses.

---

## audit_steam_appinfo.py

Cross-checks the hand-set path constants of every `template-ue4-5` game (`resources/lists/games-ue4-5.txt`) against Steam's appinfo — launch entries and Steam Cloud save paths — fetched from the steamcmd.net mirror (`resources/STEAMCMD_API.md`). Same inference `new_extension.py` uses when scaffolding (`vortex_utils.steam_ue_code_name` and friends), run backwards over existing extensions. Only games with a numeric `STEAMAPP_ID` and a literal `EPIC_CODE_NAME` are checked; deprecated extensions are skipped.

Checks: `EPIC_CODE_NAME` against the inferred project folder; `EXEC` against Steam's Windows launch executables (skipped when every launch entry is a launcher or anti-cheat wrapper, where a hand-set shipping exe is deliberate); the save location (Steam Cloud root `gameinstall` vs an extension saving to Local AppData, and the reverse); `DATA_FOLDER` against the folder before `Saved/` in Steam Cloud's Local AppData entries (a game-specific `SAVE_DATA_FOLDER` const also counts as a match); and a store folder (`Steam`, `GOG`, ...) directly before `Saved/` in a Local AppData cloud path when the extension builds no per-store path (no `STORE_FOLDERS` map or `DISCOVERY_STORE` lookup).

### audit_steam_appinfo.py — Requirements

No additional packages required (Python stdlib only). No API key: steamcmd.net is open.

### audit_steam_appinfo.py — Usage

```sh
python audit_steam_appinfo.py
python audit_steam_appinfo.py liesofp tekken8
python audit_steam_appinfo.py --json
python audit_steam_appinfo.py --show-suppressed
python audit_steam_appinfo.py --dump appinfo.json
python audit_steam_appinfo.py --dump - liesofp tekken8
```

Pass bare game ids to check only those games. `--json` emits a structured report (keys `likely`, `verify`, `suppressed`, `skipped`, `checked`). `--show-suppressed` lists parked findings with their reason instead of a count.

`--dump PATH` skips the audit and saves raw appinfo instead, for surveying appinfo fields across the repo offline (launch-entry branches, `rootoverrides`, cloud roots). It covers every non-deprecated `game-*` extension with a numeric `STEAMAPP_ID`, on any template, or only the ids passed, and writes `{folder_id: appinfo_record}` as indented, key-sorted JSON so two dumps diff cleanly. A failed fetch or unknown app is stored as `{}`. Requested ids without such a folder are reported on stderr and skipped. `PATH` `-` writes to stdout. A full run makes one request per game (no batch endpoint) and takes about two minutes. Exit code is always `0` with `--dump`.

### audit_steam_appinfo.py — Output

Two buckets, split by how far the Steam source can be trusted:

- **Likely wrong** — the Steam source matched the hand-set value on every extension when the audit was built: a `Binaries/` launch path or a game-folder cloud path for the code name, a cloud config whose only save root is the game folder, and a missing per-store path.
- **Verify** — weaker sources. Cloud folder names can be stale (Of Ash and Steel's says `ofAshAndSteel`, the game writes `ofAshAndSteelGame`), launch exes can be a launcher, and internal code names (`Polaris`, `Indiana`) appear nowhere in appinfo. A game-folder save root listed next to a Local AppData one decides nothing — Steam syncs both — so it is reported only when the extension's folder matches neither entry. Confirm against PCGamingWiki or a real install before editing.

A deliberate difference is parked with `//!audit-skip: steam-appinfo - <reason>` anywhere in the extension's `index.js`. Read-only: prints a report, never edits an extension. Exit code `1` if anything lands under **Likely wrong**, or if no game could be checked because steamcmd.net returned no appinfo (site down, no network); `0` otherwise. The summary line counts the games skipped for missing appinfo. Progress and fetch errors go to stderr, so `--json` and `--dump -` output on stdout always parses.

---

## port_to_template.py

Ports an existing game extension to a target template's structure. Reads the template's `index.js` as the base and transplants the game's constant values into all `"XXX"` placeholders, `null` fields, and numeric `0` sentinels. Writes the result back to the game's `index.js` (with a `.bak` backup).

The core rule: mod type IDs (e.g. `FLUFFY_ID`, `MOD_ID`, `ROOT_ID`) are **always preserved from the game**. Vortex stores mod assignments by these IDs — changing them would break existing user setups. If the game uses a different suffix than the template (e.g. `${GAME_ID}-fluffymodmanager` vs the template's `${GAME_ID}-fluffymanager`), the template literal is rewritten to keep the game's suffix.

This is a first-port tool, not a resync tool, and it is **not idempotent**. Re-running it on a game that is already on the template resets every boolean toggle to the template default and can also replace customized constants such as `DISCOVERY_IDS_ACTIVE` and `ROOT_FOLDERS` with template values, silently losing real per-game settings. To bring an already-templated game up to a newer template, use `--diff` and hand-patch the missing pieces.

### port_to_template.py — Requirements

No additional packages required (Python stdlib only). `node` must be on `PATH` for JS syntax validation.

### port_to_template.py — Usage

```sh
python port_to_template.py GAME_ID TEMPLATE_NAME
python port_to_template.py GAME_ID TEMPLATE_NAME --dry-run
python port_to_template.py GAME_ID TEMPLATE_NAME --force
python port_to_template.py GAME_ID TEMPLATE_NAME --diff
python port_to_template.py GAME_ID TEMPLATE_NAME --no-explained
```

`GAME_ID` is the folder name without the `game-` prefix. `TEMPLATE_NAME` is the folder name without the `template-` prefix.
Use `--diff` to print a unified diff of the game's current `index.js` vs. the ported output without writing any files (mutually exclusive with `--force`).
Use `--no-explained` to skip regenerating `EXTENSION_EXPLAINED.md` after writing `index.js` (saves time when running `node generate_explained.js` separately).

### port_to_template.py — Examples

```sh
python port_to_template.py dragonsdogma2 reframework-fluffy --dry-run
python port_to_template.py dragonsdogma2 reframework-fluffy
```

### port_to_template.py — Substitution Rules

| Template value                       | Condition                                      | Action                                         |
| ------------------------------------ | ---------------------------------------------- | ---------------------------------------------- |
| `"XXX"` / `"XXX.exe"` / etc.         | Game has a non-`"XXX"` value for the same name | Substitute game value                          |
| `` `${GAME_ID}-SUFFIX` ``            | Game uses a different suffix                   | Rewrite to `` `${GAME_ID}-GAME_SUFFIX` ``      |
| `` `${GAME_ID}-SUFFIX` ``            | Suffix matches                                 | Leave as-is                                    |
| `null`                               | Game has a non-null, non-`"XXX"` value         | Substitute game value                          |
| `0` (numeric)                        | Game has a non-zero value                      | Substitute game value                          |
| `DISCOVERY_IDS_ACTIVE`               | Always                                         | Rebuilt from game's `discovery.ids` references |
| `IGNORE_CONFLICTS` / `IGNORE_DEPLOY` | Game has different values                      | Substitute game's array literal                |
| Boolean toggles                      | Always                                         | Left at template defaults                      |
| Not found in game                    | —                                              | Left at template default (listed as skipped)   |

A trailing `//` comment on a declaration is preserved, and a `//` inside the value itself (a URL such as `"https://www.pcgamingwiki.com/wiki/Foo"`) is not mistaken for one — the comment split is quote-aware rather than regex-only.

Game constants that have no mapping in the template are printed as **manual review** items.

The header comment block is handled separately from the substitution table above: `Name` is always
set from the game's `GAME_NAME`; `Version` is carried over from the game's own pre-port header (a
port is not a bump); `Date` is set to today. Without this, a rebuild would silently ship the
template's own placeholder header (`Version: 1.0.0`, `Date: 2026-XX-XX`) inside the game file.

### port_to_template.py — Output

Prints a substitution report before writing anything:

- **N substitution(s) applied** — name, old template value, new game value
- **N constant(s) left as template default** — names not found in the game source
- **Manual review** — game constants with no template counterpart (check if inline use in `path.join()` or spec fields needs updating)
- **Reminders** — remaining XXX check, inline string check, `node --check` command

A `.bak` file is written alongside `index.js` before overwriting. Use `--force` to overwrite an existing `.bak`. After writing, `generate_explained.js` is run automatically to regenerate `EXTENSION_EXPLAINED.md`.

---

## splice_template_functions.py

Copies named top-level functions out of a template's `index.js` into a game's `index.js` verbatim (with their leading `//` comment lines), inserted before an anchor line. The mechanical half of bringing a game to template shape parity: `audit_parity.py` lists what is missing, this inserts the bodies, and the wiring that calls them (toggles, `registerInstaller`, `setup()` calls) stays a hand edit. For a family of identical siblings, a dedicated `patch_extensions.py` patch (`farcry_parity`) is the better vehicle.

### splice_template_functions.py — Requirements

No additional packages required (Python stdlib only). `node` on `PATH` for the syntax check.

### splice_template_functions.py — Usage

```sh
python splice_template_functions.py GAME_ID TEMPLATE "names@anchor" ["names@anchor" ...]
python splice_template_functions.py GAME_ID TEMPLATE "names@anchor" --dry-run
python splice_template_functions.py GAME_ID TEMPLATE --block START END ANCHOR [--block START END ANCHOR ...]
```

`--block` copies a raw run of template lines instead of a function: from the line equal to `START` (several lines allowed, joined with real newlines, e.g. bash `$'/*\nasync function f() {'`) through the first following line equal to `END`, inclusive, plus a blank line, before the single game line starting with `ANCHOR`. It exists for text the function extractor cannot carry whole, chiefly a function the template keeps inside a `/* ... */` block comment (splicing the bare function would uncomment it). `START` must match exactly once in the template; a game that already holds the block verbatim is refused. Function specs apply first, then blocks.

`GAME_ID` is bare (`farcry4`), `TEMPLATE` a template folder name (`template-farcry`) or its short name (`farcry`), resolved with `vortex_utils.resolve_template_folder`. Each spec is comma-separated function names, `@`, then the text a game line must start with; it must match exactly one line start. Specs apply in order, so two with the same anchor land one after the other. A game that already defines a named function, a template without it, or an anchor that does not match once is refused; nothing is written unless every spec resolves and the result passes `node --check`. Check the result with `python audit_parity.py --game GAME_ID --bodies NAME,NAME`.

### splice_template_functions.py — Output

One line per spec (`+ names before 'anchor' (N lines)`), then `written game-<id>/index.js` or `dry run, nothing written`. Exit `0` on success, `1` when a spec is refused or the result fails the syntax check, `2` on a usage error.

---

## check_port_equality.py

Proves a template port did not move anything it should not have. Loads an extension's OLD `index.js` and its NEW `index.js` side by side under the stub harness in `tests/harness/` (no Vortex, no network; the generated test lives in a temp dir, nothing is written to the repo) and compares what each one resolves. Run it right after `port_to_template.py` and the hand fixes, before deploying. Each `EXT_ID` is resolved via `vortex_utils.resolve_extension_folder()`.

### check_port_equality.py — Requirements

No additional packages required (Python stdlib only). `node` must be on `PATH`. Uses the existing harness (`tests/harness/load-extension.js`), so run it from a checkout with `node_modules` installed (`npm install`).

### check_port_equality.py — Usage

```sh
python check_port_equality.py EXT_ID
python check_port_equality.py EXT_ID --allow ENGINE_VERSION,EXEC
python check_port_equality.py EXT_ID --old path/to/old-index.js
python check_port_equality.py EXT_ID --git-head
python check_port_equality.py EXT_ID --strict-installers
python check_port_equality.py EXT_ID --verbose
```

- `--old PATH` — use this file as the OLD side. Default is `<folder>/index.js.bak`, which `port_to_template.py` writes.
- `--git-head` — use `git show HEAD:<folder>/index.js` as the OLD side (for a port whose `.bak` is gone).
- `--allow LIST` — comma-separated names expected to differ: constants, or mod type ids (e.g. `crisoltheaterofidols-save`). They are still printed, but do not fail the run.
- `--strict-installers` — installer battery differences fail the run too (informational by default).
- `--verbose` — also print every equal constant, mod type path and installer case.

### check_port_equality.py — What it compares

Four layers, old file against new file, each loaded fresh under the stubs:

1. **Constants.** Every top-level `const`/`let` in either file whose value is a string, number, boolean, `null` or an array of those (paths, ids, store ids, toggles, ignore lists). A changed value fails the run; an array that differs only in order is reported and does not fail.
2. **Mod types.** Ids only in one side are listed (informational); for the ids both register, the folder each resolves to for a fake install must be equal (a difference fails the run). Also printed, informational: `game.executable()`, `requiresLauncher` per store, supported tool ids, `game.details`, installer ids and priorities.
3. **Store scenarios.** Six scenarios (default, xbox, demo, epic, gog, and default with a seeded Steam user-id folder under the save path). Each builds a fake install folder holding only that scenario's marker exe (named from each file's own `EXEC*` constants; one the old file never declared, e.g. no `EXEC_GOG`, falls back to `EXEC`), calls `game.executable()` on it, then re-reads every path variable it re-pointed and every shared mod type folder. A difference fails the run. This is what catches a Steam branch that resets `SAVE_PATH` and throws away the user id, or an Xbox branch that lost its `BINARIES_PATH`.
4. **Installer battery.** 27 sample archive layouts (pak, IO store, wrapper folders, `~mods` tree, LogicMods, UE4SS script / DLL / root bundle / game-tree bundle, combo, root, config, save, binaries, extension-less files, readme-only, FOMOD, empty) run through Vortex's dispatch rule (ascending priority, first installer whose test passes wins) on both sides. The winning installer's priority and its normalized install instructions are compared. Informational by default, because the template legitimately changes installer output (extra `attribute` instructions for the load orders, dropped `enabled.txt` copies); `--strict-installers` makes a difference fail. The harness sets `GAME_VERSION` to `steam` and gives the fake discovery folder a real default marker exe, standing in for `setup()`, so the save installer's store gate behaves.

The sibling `.js` files in the game folder (`downloader.js`, bundled modules) are copied next to the OLD file so its `require()` calls resolve.

### check_port_equality.py — Limitations

The store scenarios only exercise what `game.executable()` does, and they pick the branch by marker exe file name. They cannot reach:

- Paths `setup()` sets from `discovery.store` (a per-store save folder such as an Epic `SAVE_PATH_EPIC`, or a store folder above `Saved`: the frostpunk2 `setStorePaths()` shape).
- A game whose Steam, Epic and GOG builds share ONE exe name: it always lands in the first matching branch, whatever the real store.
- The Xbox save path with a user-id folder (only the Steam uid is seeded).
- Anything needing a real `Packages\` or launcher-manifest folder on disk.
- A game whose project folder differs per store: the scenarios compare each store once, but `--allow` takes mod type ids, and allowing one hides it in every scenario. Back such a port with a store-toggling check of its own.

An OLD file from before the `EXEC` rename that names its default exe `EXEC_DEFAULT` is read too (the scenario marker falls back to it; an OLD file with neither gets no marker file for that scenario).

Check those by hand against PCGW and the install. Also not covered: the Vortex FOMOD installer itself (the FOMOD case only checks that none of this extension's installers claim the archive), and anything only a live Vortex run proves.

### check_port_equality.py — Output

Prints the differences, then `RESULT: PASS` or `RESULT: FAIL (n failing differences)`. Exit code `0` = no failing difference, `1` = a constant, shared mod type path or store-scenario path differs (or an installer, with `--strict-installers`), `2` = could not run (no such extension, missing OLD file, `node` missing, or the comparison crashed). Judge each printed line: a port's intended changes (a corrected Xbox exe name, template ignore globs, a dropped legacy mod type, `hasUserIdFolder` turned off) show up as differences and are passed with `--allow`.

---

## compare_to_head.py

Diffs what a repo-root Python script prints at git `HEAD` against the working tree. It answers "did my change to this script (or to `vortex_utils.py`) change its output on the real repo?" Runs the script twice against the same extension folders, lists and resources: once as committed at `HEAD`, once as it is on disk now. The `HEAD` run also loads every other repo-root `.py` module as committed, so a helper change shows up in the dependent script's output. Then compares exit codes and output.

**Both runs execute the script for real.** Use read-only invocations only (`--audit`, `--dry-run`, `--check`, `--diff`, `--list`). That is why `--confirm-read-only` is required: it asserts the arguments cannot write files, upload or spend API quota. `--upload` is refused outright.

### compare_to_head.py — Requirements

No additional packages required (Python stdlib only). `git` must be on `PATH` and the repo must have a `HEAD` commit.

### compare_to_head.py — Usage

```sh
python compare_to_head.py --confirm-read-only [--ignore REGEX] [--max-diff-lines N] [--timeout SECONDS] SCRIPT [SCRIPT_ARGS ...]
```

Options go before `SCRIPT`; everything after `SCRIPT` is passed to the script.

- `--confirm-read-only` — required. Asserts the script arguments are read-only.
- `--ignore REGEX` — drop output lines matching `REGEX` from both sides before comparing (timings, timestamps). May be repeated.
- `--max-diff-lines N` — print at most `N` diff lines. Default `200`; `0` prints all.
- `--timeout SECONDS` — kill either run after `SECONDS`. Default `600`.

`SCRIPT` is a bare file name in the repo root (e.g. `patch_extensions.py`) that is tracked at `HEAD`. A module that is new since `HEAD` cannot be loaded as `HEAD`, so the `HEAD` side imports the working-tree copy of it. Only Python scripts are supported; Node scripts are not.

### compare_to_head.py — Examples

```sh
python compare_to_head.py --confirm-read-only patch_extensions.py --audit
python compare_to_head.py --confirm-read-only audit_parity.py --no-regen
python compare_to_head.py --confirm-read-only --ignore "^Elapsed" categorize_games.py --dry-run
```

### compare_to_head.py — Output

Prints each side's exit code and line count, then `IDENTICAL`, or `DIFFERENT` followed by a unified diff (`HEAD` against `working tree`). Exit code `0` = same exit code and output, `1` = they differ, `2` = could not run (bad script name, not tracked at `HEAD`, `--confirm-read-only` missing, `--upload` given, timeout). A script that changes global state between runs (a cache it fills on first use) can differ for that reason alone; use `--ignore` for noise lines.

---

## release_extension.py

Packages a game or helper extension folder into a `.zip` archive using 7-Zip, optionally uploads it to the Nexus Mods mod page as a new file version, and opens the extension's Nexus Mods Files tab in the default browser. Each `EXT_ID` is resolved via `vortex_utils.resolve_extension_folder()`: `game-<id>` is tried first, then `helper-<id>`.

The repo-facing documentation is excluded from the zip — `EXTENSION_EXPLAINED.md`, `NOTES_FOR_MOD_AUTHORS.md`, `NOTES_FOR_MOD_AUTHORS.bbcode` and `DESCRIPTION.bbcode`. They stay in the repo for GitHub, but are not shipped in the extension Vortex installs. Any `*.bak` file is excluded too, so an `index.js.bak` left behind by `port_to_template.py` or a hand edit never ships. So is any `*.zip`: an old release zip left in the folder (possibly under an earlier name) would otherwise be nested inside the new one, and Nexus quarantines any upload that contains an archive. The exclusion list is the `ZIP_EXCLUDES` constant, whose entries are wildcard patterns matched against file names in every subfolder (7-Zip `-xr!`); after zipping, the script warns if any matching file ended up in the archive anyway.

All four are regenerated at the end of every run, for the game-* extensions that released successfully: `EXTENSION_EXPLAINED.md` via `generate_explained.js`, the two `NOTES_FOR_MOD_AUTHORS` files via `generate_notes.js`, and `DESCRIPTION.bbcode` — the Nexus mod page description — via `generate_notes.js --description`. The first three are overwritten outright; for the description, only the install-notes list is rewritten and the rest of the page stays as the author wrote it. All three generators are skipped for a helper extension that released successfully — they document mod installer/archive-recognition rules for a game, and a helper registers no installers of its own.

### release_extension.py — Environment Variables

| Variable        | Required                | Description                                                    |
| --------------- | ----------------------- | -------------------------------------------------------------- |
| `SEVENZIP_PATH` | Optional                | Path to `7z.exe`. Defaults to `C:\Program Files\7-Zip\7z.exe`. |
| `NEXUS_API_KEY` | Required for `--upload` and `--push-description` | Nexus Mods API key used for the v3 upload endpoints and the page edit (`sync_mod_pages.py`). |

### release_extension.py — Usage

```sh
python release_extension.py EXT_ID [EXT_ID ...]
python release_extension.py EXT_ID --no-open
python release_extension.py EXT_ID --dry-run
python release_extension.py EXT_ID --skip-node-check --skip-lint   # alias: --skip-eslint
python release_extension.py EXT_ID --upload
python release_extension.py EXT_ID [EXT_ID ...] --upload --upload-delay 15
python release_extension.py EXT_ID --edit-changelog
python release_extension.py EXT_ID --push-description
python release_extension.py EXT_ID --push-description --force
```

Pass one or more `EXT_ID` values to release multiple extensions in one run — a game id (`game-<id>` folder) or a helper id (`helper-<id>` folder).
Use `--no-open` to skip opening the browser (useful for testing or bulk releases).
Use `--dry-run` to print what would be done without running checks, 7-Zip, or upload.
Use `--skip-node-check` to skip the `node --check` syntax step. Use `--skip-lint` to skip the oxlint step (`--skip-eslint` is still accepted as an alias).
Use `--upload` to upload the zip to Nexus Mods as a new file version after zipping. Default is skip (no prompt). The changelog entry for the current version is attached as the file description on Nexus. Every game that uploads successfully is also dropped from `resources/lists/games-unreleased.txt`.
Use `--upload-delay SECONDS` (default 0) to pause after each successful upload before the next extension. It does not avoid the Nexus upload limit: Nexus sits behind Cloudflare, which answers HTTP 429 (error 1015) once one IP address has uploaded roughly 200 files, whatever the pace (runs at a 1 s and a ~12 s pause both hit it around 190-200). The ban can last up to an hour; switching IP (for example toggling a VPN) clears it at once. On a 429 the run **stops at that extension**: every later id is left untouched (listed as `Skipped (stopped by rate limit, not processed)`) and the exact re-run command is printed (it keeps the run's `--upload-delay`, `--no-open`, `--edit-changelog`, `--push-description` and `--force`).
Use `--edit-changelog` to also open the Nexus Mods changelog editor (Documents tab) in the browser alongside the Files tab.
Use `--push-description` to push each regenerated `DESCRIPTION.bbcode` (and the summary built from it) to the extension's Nexus page right after the description batch, through `sync_mod_pages.push_pages`. It works with or without `--upload`, is skipped by `--dry-run` and when the description batch failed, and never fails the release: a failed push, or a page skipped by the first-push gate, only warns. A page that was never pushed through `sync_mod_pages.py` is skipped while its live text differs from the file, unless `sync_mod_pages.py --mark-reviewed` recorded that live text after its special statements were carried into the file; otherwise do its first push by hand (see `sync_mod_pages.py`) or add `--force` here (valid only with `--push-description`; passes `force=True` to `push_pages`, so the live text is overwritten, backup still taken first). The **Release** popup in `vortex_gui.py` carries it as an unchecked "Push description to Nexus page" checkbox; when ticked, the popup always appends `--force`.
Passing a template name (e.g. `template-basic`) instead of an extension ID errors immediately before any release steps run.

### release_extension.py — Examples

```sh
python release_extension.py hollowknight
python release_extension.py hollowknight --upload
python release_extension.py assassinscreedorigins assassinscreedvalhalla --no-open
python release_extension.py globalignorepatterns
```

### release_extension.py — Output

**Aborts** if `CHANGELOG.md` is missing, if `info.json` has no `version`, if that version has no matching `## [X.Y.Z]` section in `CHANGELOG.md`, if that section has no note text (the unfilled bare-bullet stub `bump_version.py` prepends would publish blank release notes), if `const debug = true` is found in `index.js`, or if `info.json` `name` fails its kind's check: a game folder requires the `Game: <Name>` pattern, a helper folder just requires a non-empty name. It also aborts if `info.json` `id` is missing or differs from the expected id: the `GAME_ID` from `index.js` for a game folder, the helper id (the folder name after `helper-`) for a helper. For a game folder it aborts when `info.json` `gameId` is present but not a positive integer (a leftover `"XXX"` placeholder), and only warns when the key is absent (a game with no Nexus domain of its own would have none; `gzdoom` uses the `doom1993` id). It also keeps `info.json` `modId` equal to the mod id at the end of `EXTENSION_URL` (games and helpers), rewriting the line in place before the zip is built: a missing key or the `"XXX"` placeholder is filled in quietly, a different real number is corrected with a warning, and an `EXTENSION_URL` that is not a Nexus mod page URL leaves the file alone (a real `modId` beside such a URL only warns). `--dry-run` reports it without writing. It aborts only when the key cannot be written. It then checks `info.json` `contributes` with `vortex_utils.validate_info_contributes`: a game folder aborts when `contributes.games` is missing or empty, when an entry breaks one of Vortex's value rules (a `nexusGameId` that is not a positive integer, such as a leftover `"XXX"`; an empty `name` or `gameUid`; a reserved `tier-0-` key), when a key has no matching string in `index.js`, or when `name` is not `Game: <names>` or `description` is not `Vortex support for <names>` with the `contributes.games` names (`A`, `A and B`, `A, B and C`); a helper's `contributes` is optional and gets the same value checks, plus exactly one target per `gameEnhancements` entry. It only warns when the `registerGame` call count differs from the key count or `gameId` matches no entry's `nexusGameId`. It also aborts when a name carries a non-ASCII character (`vortex_utils.non_ascii_names`): `info.json` `name`, `description`, a `contributes.games` `name`, or an `index.js` `GAME_NAME*` constant.

**Warns** (but does not abort) when two LIVE `context.registerInstaller` calls share the same priority number. This is deliberately not a blocker — the extension loads and installs fine, the tie is simply resolved by registration order rather than by an explicit number, so a long-standing duplicate in an untouched part of `index.js` must not stop an unrelated release. The review home for these findings is `patch_extensions.py --audit`. A commented-out sample call, present in nearly every extension, is ignored via `find_registerinstaller_calls`; a call carrying, or sitting directly under, an `installer-priority` audit-skip marker (a reason wrapped over several `//` lines counts: the marker covers the comment lines beneath it) is left out of the comparison — that covers an if/else pair registering the same installer id and two installers gated on different game specs in a multi-spec extension, where a shared number is correct and renumbering would invent an ordering that cannot exist. Mark one side of such a pair, never both, so the other keeps guarding that priority. A marker with no reason is ignored. Warns (but does not abort) if `info.json` version does not match the _latest_ `## [X.X.X]` entry in `CHANGELOG.md`. Also warns, printing their text, about any dated `## [X.Y.Z]` section that sits between the `<version>.txt` marker and the version being released: only the current version's section is uploaded, so notes parked under a bumped-but-never-uploaded version would be silently dropped. The script does not fold them itself, because the marker is not a reliable "last uploaded" signal (a packaging-only run moves it, a manual upload leaves it stale) and folding off it could duplicate shipped bullets; fold by hand into the release's section if they never shipped. Runs `validate_index_js` checks (leftover `XXX`, missing `applyGame`, etc. — the `applyGame`/`registerGame` checks are skipped for a helper folder) and warns on each issue found. Renames the versioned `.txt` file (e.g. `0.2.7.txt` -> `0.2.8.txt`) to match the current version. Updates the `Version:` and `Date:` lines in the `index.js` header comment — version from `info.json`, date from the most recent `## [X.X.X] - YYYY-MM-DD` entry in `CHANGELOG.md`. Adds any resolved store IDs to `DISCOVERY_IDS_ACTIVE` if not already present. Runs `node --check` on `index.js` (skip with `--skip-node-check`) and warns on syntax errors. Runs oxlint (skip with `--skip-lint`). Runs `generate_explained.js` to regenerate `EXTENSION_EXPLAINED.md`, then `generate_notes.js` to regenerate the `NOTES_FOR_MOD_AUTHORS` pair, then `generate_notes.js --description` to refresh each `DESCRIPTION.bbcode` install list, over the game-* subset of what released successfully (each batched across all games in a single Node invocation when releasing multiple; all skipped by `--dry-run` and for any helper extension in the run). Creates `game-{EXT_ID}.zip` or `helper-{EXT_ID}.zip` (matching the resolved folder kind) inside the extension folder, overwriting any existing zip. If `--upload` is passed, looks up the active file update group via `GET /v3/mods/{uid}/files` (`pick_file_group`, passing the extension's display name as `name_hint` so a mod with several active file groups resolves automatically), runs a multipart upload via the Nexus v3 API, and publishes a new file version with the `## [X.Y.Z]` changelog entry as the description. Nexus caps that description at 255 characters (enforced from 2026-11-23), so a longer entry is trimmed to its date line plus as many whole bullets as fit, ending `(+N more - see the Changelogs tab)` (`nexus_upload.fit_file_description`); after publishing, the full entry's bullets are posted to the mod's Changelogs tab via `POST /v3/mods/{uid}/changelogs` (`post_mod_changelog`), skipped when that version already has changelog text or when that cannot be checked (the endpoint only appends, so a re-run must not post twice; a skipped post is fixed by re-running). A failed or skipped Changelogs post only warns; the file is already published. Upload failure (including an unresolved file-group ambiguity) logs an error and makes the run exit `1`, but the marker rename, header update and zip for that extension stay done, so re-running the same id is safe: it repeats the checks and zip, then retries the upload. After the release loop, every game that uploaded successfully is removed from `resources/lists/games-unreleased.txt` in a single rewrite — that list is generated by `categorize_games.py` from each `index.js` `EXTENSION_URL`, so it goes stale the moment an extension is first published and stays stale until the next categorize run, and a successful upload proves the Nexus page exists. Games that did not upload, or are not in the list, are left alone. With `--dry-run --upload` the entries that would be removed are printed instead. With `--upload`, an id on `resources/lists/games-never-upload.txt` or `resources/lists/games-deprecated.txt` is refused before any step runs and counted as failed; without `--upload` it zips normally. Always prints the extracted changelog entry for the current version to the console before zipping. Reads `EXTENSION_URL` from `index.js` — if set to a valid URL, opens `EXTENSION_URL?tab=files` in the default browser; otherwise opens `https://www.nexusmods.com/games/site`. If `--edit-changelog` is passed, also opens the Nexus Mods Documents editor (`EXTENSION_URL/edit/documents`) in the browser.

**Exit code** is `1` when any extension failed, any upload failed, or the run was interrupted with Ctrl-C. After an interrupt, the ids that were never finished are listed as `Skipped (interrupted, not processed)` in the run summary. A caller that stops on a bad exit code now also stops on a failed upload (before, a bulk run exited `0` with every upload failed).

---

## sync_mod_pages.py

Compares, pulls or pushes each extension's Nexus Mods page against the repo's `DESCRIPTION.bbcode`. The push uses the v3 `editMod` route (`PATCH /mods/{uid}`, mod team or admin only). The page **summary** is built from the file as well, so it is the one source for both fields: its first line plus a store sentence made from the Supported Versions list (`Steam and Xbox versions supported.`; only store labels count, so a hand-written caveat such as "❌ Xbox is NOT supported" in that list stays out of it, while a hand-written "Rockstar Games Launcher" item, a store found by registry rather than a store id, counts), plus an optional summary note, 1-350 characters or the page errors.

The **summary note** is a line `[summary]Load Order support for pak mods.[/summary]` anywhere in `DESCRIPTION.bbcode`. It is appended to the summary and is never page text: it is removed from the description that is pushed and from every comparison. It holds what a live summary says beyond the opening and the stores. `generate_notes.js --description` leaves it alone (it is outside the two generated lists).

### sync_mod_pages.py — Environment Variables

| Variable        | Required | Description                                                                 |
| --------------- | -------- | --------------------------------------------------------------------------- |
| `NEXUS_API_KEY` | Yes      | Key of an account on the mod's team (env var, falls back to the HKCU registry). |

### sync_mod_pages.py — Usage

```sh
python sync_mod_pages.py GAME_ID [GAME_ID ...]
python sync_mod_pages.py --all --specials
python sync_mod_pages.py GAME_ID --specials [--dry-run]
python sync_mod_pages.py GAME_ID --mark-reviewed [--force]
python sync_mod_pages.py --all --backup [--dry-run]
python sync_mod_pages.py GAME_ID --diff
python sync_mod_pages.py GAME_ID --pull
python sync_mod_pages.py GAME_ID --pull --write
python sync_mod_pages.py GAME_ID --push --dry-run
python sync_mod_pages.py GAME_ID --push
python sync_mod_pages.py GAME_ID --push --force
python sync_mod_pages.py GAME_ID --backup-dir DIR
```

- No mode flag — **report**: reads the live page, says whether it matches the file, how many lines differ, and shows the live and built summaries when they differ. Writes nothing.
- `--pull` — saves the live text as `<backup-dir>/<id>/<timestamp>_live.bbcode` plus a unified diff (live to repo). `--write` also overwrites `DESCRIPTION.bbcode` with the live text; a live page in the old layout is then skipped by `generate_notes.js --description` (no generated headings), by design.
- `--push` — replaces the live summary and description with the file.
- `--specials` — lists each live page's **special statements**: lines the file does not carry, so a push would drop them. A line counts as carried when the file has it, or the same statement reworded (85% similar), or — for images, donation buttons, credits and short link lines — the same link. Boilerplate (the "Other versions may need…" item, the support text, the folder-icon usage line), lines without a letter or digit (separators) and the generated opening sentence are ignored. The opening sentence is recognised in its old wordings too ("Adds X support to Vortex Mod Manager.", "Vortex mod support for X.", `is_generated_opening`) on any line before the first heading, since a notice can come first; a notice that merely mentions Vortex ("NOTE: You must update Vortex…", "If you used the Vortex extension prior to 2.0.0…") is a statement. A game name with its own sentence mark ("Sparking! Zero", "RV There Yet?", "S.T.A.L.K.E.R. 2") does not split the opening: an "Adds X" / "This extension adds X" fragment without "Vortex" is joined to the next sentence, in the opening and in the live summary. Only what a line says beyond the opening sentence counts. Each statement is tagged by the section it sat under: `special` (opening, warnings, usage notes, credits, images — carry it over), `install` (an old Mod Installation Notes bullet, usually replaced by a generated one but it can hold an extra), `store` (old Supported Versions wording) and `summary` (a live summary sentence the built summary lacks — carry it into the summary note). Prints them, saves the live text as `<backup-dir>/<id>/<timestamp>_live.bbcode` for pages with findings, and writes one worklist for the run to `<backup-dir>/specials/<timestamp>_specials.md` (statement, section, closest file line with its similarity). Status `specials` when `special`/`summary` statements remain, else `clean`.
- `--mark-reviewed` — records a never-pushed page's live text (description and summary, hashed) in `<backup-dir>/reviewed.json`, so `--push` takes it without `--force`. Refused (`not-reviewed`) while `special`/`summary` statements are not in the file. With `--force` it marks the page anyway and records those statements as accepted to drop. A page already pushed by this script needs no review.
- `--backup` — saves each live page as `<backup-dir>/<id>/<timestamp>_snapshot.json`, the same record a push writes as `_before.json` (summary, description as BBCode, raw v1 response), and reads it back; a read-back that differs is an error. Pushes nothing. A page this script already pushed is saved from its last-pushed body, since v1 keeps serving the old text. Run it before a mass push.
- `--all` — every `game-*` page instead of ids, minus `games-never-upload.txt` and `games-deprecated.txt`. Unpublished pages (no `EXTENSION_URL`) report `no-url`.
- `--diff` — prints the diff (ASCII only, capped at 80 lines) in report and pull modes.
- `--force` — with `--push`, lets a never-pushed page through the gate even though its live text differs; with `--mark-reviewed`, marks a page whose statements were not all carried over.
- `--dry-run` — with `--push`, everything except the backup writes and the PATCH; with `--pull`, `--specials`, `--mark-reviewed` or `--backup`, saves and writes nothing.
- `--backup-dir DIR` — default `<repo>/page-backups/` (gitignored); holds the backups, `pushed.json`, `reviewed.json` and `specials/`.

Workflow for pages never pushed, per batch: `--specials` → carry what matters into each `DESCRIPTION.bbcode` (a statement that belongs in the install list needs BBCode markup such as `[b]` or `[color=…]`, or the next `generate_notes.js --description` drops it with the rest of the generated list; summary extras go in the summary note) → regenerate → `--specials` again until `clean` → `--mark-reviewed` → `--push --dry-run` → `--push`.

### sync_mod_pages.py — Output

Every `--push` goes through three guards, in order:

1. **First-push gate.** A page this script never pushed is only pushed when its live text already equals the file, when `--mark-reviewed` recorded this exact live text (summary included) and the file still carries every special statement found then (minus those a `--force` review accepted to drop), or with `--force`. The live text normally differs (hand-written blocks the generator cannot produce, and old-layout pages), so each page's first push is a deliberate step: `--specials`, carry over, `--mark-reviewed`. A live page edited on the site after its review is gated again.
2. **Backup.** `<backup-dir>/<id>/<timestamp>_before.json` (summary, description as BBCode, the raw v1 response) is written and read back before the PATCH. A backup that does not read back aborts that page with nothing sent. After a successful PATCH the pushed text is saved as `<timestamp>_pushed.bbcode`. Backup names never overwrite each other.
3. **State.** `<backup-dir>/pushed.json` records, per page uid, the hash, summary and body file of the last push. The v1 read API keeps returning the **old** text after an `editMod` (measured), so a page in the state is compared against and backed up from its last-pushed body, not from v1; its backup says `"source": "last-pushed"`. A push of an unchanged file is skipped, and a page already in the state needs no `--force`.

The v1 description is BBCode with each newline stored as `\n<br />`; it is converted back before any comparison or save. No API route can confirm a write, so after a push look at the page. A failed PATCH leaves the page unchanged, keeps the backup and records no state.

Skipped pages (`gated`, `unchanged`, `not-reviewed`, no `EXTENSION_URL`, no `DESCRIPTION.bbcode`) are not errors. Exit code `1` only when a page errored. `release_extension.py --push-description` calls the same `push_pages()` after regenerating the description.

---

## test_sync_mod_pages.py

Offline test for `sync_mod_pages.py` and `vortex_utils.nexus_v3_patch_json`. A local fake server answers the PATCH and the v1 page read is stubbed, against a temporary repo and backup folder, so no Nexus call is made and nothing in the working tree changes. It checks the summary builder, the v1 to BBCode conversion, the report mode, the first-push gate, `--dry-run`, a 422, a backup that is unparseable or altered (both must abort before the PATCH), a forced first push, an unchanged file, a second push, non-clobbering backup names, `--backup` (snapshot read back, no PATCH, last-pushed source, altered read-back errors), `--pull` / `--write`, the summary note (appended to the summary, never sent as page text), special-statement classification, `--specials` and its worklist, `--mark-reviewed` (refused until carried over, `--force` accepts the drop) and the reviewed push gate (gated again when the live page changes). Run it after any change to `sync_mod_pages.py`, `nexus_v3_patch_json`, or the Supported Versions list format the summary builder reads. It was mutation-checked: removing the gate, the read-back comparison, or the state lookup each makes it fail.

### test_sync_mod_pages.py — Usage

```sh
python test_sync_mod_pages.py
```

No arguments. Run it with plain `python`; isolated mode drops the script folder, so `import vortex_utils` fails.

### test_sync_mod_pages.py — Output

Prints one line per passed group and `ALL OK`; exits non-zero on the first failed check.

---

## carry_page_statements.py

Carries hand-written statements from the live Nexus mod pages into each extension's `DESCRIPTION.bbcode`, so a later push does not drop them. The statements come from the `sync_mod_pages.py --specials` worklist; which of them to carry and where is decided per batch and written to a decisions file, and this script only places them.

### carry_page_statements.py — Usage

```sh
python carry_page_statements.py DECISIONS.json
python carry_page_statements.py DECISIONS.json --dry-run
```

The decisions file is JSON keyed by bare game id: `{"<id>": {"carry": [{"to": "<where>", "text": "<live line>"}], "drop": [{"text": "...", "why": "..."}]}}`. Keep decisions files in `page-backups/specials/decisions/` (gitignored) next to the worklists they come from.

| `to`       | Where the line goes                                                                                                                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `opening`  | In front of the Supported Versions heading (after the first paragraph when the page has none).                                                                                                           |
| `store`    | Into the Supported Versions list, as a `[*]...[/*]` item ahead of its closing "Other versions" line. `generate_notes.js --description` keeps every item of that list it did not generate itself.       |
| `warnings` | In front of the Mod Installation Notes heading, as its own paragraph.                                                                                                                                     |
| `install`  | Into the Mod Installation Notes list. `generate_notes.js --description` rebuilds that list and keeps only items with BBCode markup, so a line without markup is placed in Usage Notes instead (reported). |
| `usage`    | Into the Usage Notes list, as a `[*]...[/*]` item.                                                                                                                                                        |
| `credits`  | At the end of the Credits list under its heading, as a `[*]...[/*]` item; the section is created in front of the support block when absent. Credits that recur across pages belong in `generate_notes.js` `CREDITS_BY_GAME` / `ENGINE_CREDITS` instead. |
| `end`      | In front of the Support the Mod Author block, as its own paragraph (images, banners).                                                                                                                     |
| `summary`  | Into the `[summary]...[/summary]` note line (created after the first line, appended to when present), which `sync_mod_pages.py` adds to the page summary and never sends as page text.                    |

`--dry-run` prints each placement and writes nothing.

Consecutive entries with the same `to` are placed together as one block in file order, so a run of opening lines, or a custom section carried to `end` (its heading line, its `[list]`/`[list=1]` line, its items, `[/list]`), keeps its live order and shape.

### carry_page_statements.py — Output

Lines are tidied first. Blocks for `opening`, `warnings`, `end` and `credits` are tidied as one text, so markup that spans several lines on the live page (a `[b][color=…]` run over two lines) stays intact: stray closing tags at the block's start and opening tags at its end are removed, paired tags left unbalanced are closed or dropped, list lines and bullets are kept but balanced the same way (a stray `[/list]` carried over from the live list before it is dropped, a list whose closer was not carried is closed at the block end, a list left empty by dropped lines is removed), and `[*]` items outside any list get a `[list]…[/list]` around them. Lines for `install` and `usage` are tidied one by one: their own `[*]`/`[/*]`/`[list]` wrappers are stripped before they are re-wrapped as items. A line whose words the page already carries (compared the way `sync_mod_pages.find_specials` compares) is skipped, so a decisions file can be applied again safely. Runs of blank lines are collapsed to one. Per game it prints how many lines were placed, already present and dropped (`drop` entries are only counted — they record what was left behind on purpose). Exit code `1` when a game has no `DESCRIPTION.bbcode`, a `to` is unknown or a page lacks the section a line needs; the other games are still processed.

---

## test_carry_page_statements.py

Offline test for `carry_page_statements.py` against a temporary repo: no API call, nothing in the working tree changes. Covers line tidying (incl. list balancing in blocks), every placement target, an install line without markup going to Usage Notes, the summary note (created, then appended to), a store note in the Supported Versions list (with and without its closing "Other versions" line), a second application changing nothing, `--dry-run`, and a missing page or unknown target reported as an error.

### test_carry_page_statements.py — Usage

```sh
python test_carry_page_statements.py
```

### test_carry_page_statements.py — Output

Prints one line per passed group and `ALL OK`; exits non-zero on the first failed check.

---

## test_bump_version.py

Offline test for `bump_version.py --move-planned` and the `vortex_utils.py` helpers under it (`split_planned_bullets`, `move_planned_to_version`). Each case builds a throwaway extension folder in a temp directory, so nothing in the repo is read or written. It checks that the default leaves the stub bare and Planned untouched, that `done` moves only finished bullets (a wrapped bullet whole) and keeps open plans and a `None` placeholder, that `all` moves everything but the placeholder, that an emptied Planned section is deleted, that a stub with note text is never overwritten, that `--dry-run` writes nothing, and that an extension with no Planned section is left alone. Run it after any change to the CHANGELOG helpers or the bump flow.

### test_bump_version.py — Usage

```sh
python test_bump_version.py
```

No arguments. Run it with plain `python`; isolated mode drops the script folder, so `import bump_version` fails.

### test_bump_version.py — Output

Prints one line per passed group and `ALL OK`; exits non-zero on the first failed check.

---

## test_release_extension.py

Offline test for the bulk-upload behavior of `release_extension.py`. `release()` and the doc generators are stubbed, so no Nexus call, zip, 7-Zip run or file write happens; only the run loop in `main()` is exercised. It checks the HTTP 429 detector, a clean run, `--upload-delay` (a pause after each upload except the last), a 429 mid-run (the run stops, later ids are untouched, the printed re-run command names the failed id and every unprocessed one, exit `1`), a non-429 upload failure (exit `1`, the run carries on), and the never-upload refusal (an id from `resources/lists/games-never-upload.txt` is refused with `--upload` without `release()` running, and released normally without it). It also checks the `info.json` `modId` stamp (`vortex_utils.set_info_mod_id` and `release_extension.sync_info_mod_id`) against throwaway files in the system temp dir: added after `gameId` (or `id` for a helper), the placeholder and a wrong number replaced, LF and CRLF kept, a dry run writes nothing, no `EXTENSION_URL` writes nothing. And it checks `vortex_utils.validate_info_contributes`: leftover placeholders, Vortex's value rules, keys missing from `index.js`, `gameEnhancements` targets, and the `registerGame`-count / `gameId` warnings. And `non_ascii_names` (every name field and `GAME_NAME*` constant) plus `sanitize_game_name` folding to ASCII. Run it after any change to the run loop, the exit code or the upload error handling in `release_extension.py`, or to the `modId` stamp or the `contributes` check.

### test_release_extension.py — Usage

```sh
python test_release_extension.py
```

No arguments. Run it with plain `python`; isolated mode drops the script folder, so `import release_extension` fails.

### test_release_extension.py — Output

Prints one line per passed group and `ALL OK`; exits non-zero on the first failed check.

---

## test_discovery_ids.py

Offline test for `vortex_utils.add_to_discovery_ids` and the store-id audit-skip helpers under it (`is_store_id_parked`, `store_id_skip_reason`). Every case is a small `index.js` snippet held in a string, so nothing in the repo is read or written. It checks that a real-valued store const is appended and a `null` / `"XXX"` one is not, the `DISCOVERY_ID_APPEND_ORDER` on a fresh `[STEAMAPP_ID]` scaffold, that an empty array takes the name alone (never the sparse `[, X]`), that a trailing comma and `// note` stay in place, that a commented-out entry counts as present, that `EAAPP_ID_DEMO` is not mistaken for `EAAPP_ID`, and that a `store-id` marker blocks the append when it sits on the const declaration or on a comment-only line directly above it, while a marker trailing another const's line does not reach the next one and a marker without a reason suppresses nothing. Run it after any change to `add_to_discovery_ids`, `DISCOVERY_ID_APPEND_ORDER` or the audit-skip marker helpers.

### test_discovery_ids.py — Usage

```sh
python test_discovery_ids.py
```

No arguments. Run it with plain `python`; isolated mode drops the script folder, so `import vortex_utils` fails.

### test_discovery_ids.py — Output

Prints one line per passed group and `ALL OK`; exits non-zero on the first failed check.

---

## bump_version.py

Bumps the version of one or more game or helper extensions. Each `EXT_ID` is looked up as a `game-<id>` folder first, then a `helper-<id>` folder. Updates `info.json`, the `index.js` header comment (`Version:` and `Date:` fields), and prepends a new empty changelog section to `CHANGELOG.md` — unless a `## [NEW_VERSION]` section is already there (hand-written first, or a re-run), in which case it prints a warning and leaves the existing section alone rather than burying it under an empty stub. Notes parked under a differently-named heading (e.g. `Planned Improvements`) are not detected and still need a manual check. After a bump it lists any open `## Planned Improvements (Not Yet Released)` bullets as a hint and by default never moves them: only items actually done this round belong in the new section (auto-promoting a TODO would claim a feature that never shipped). `--move-planned` is the opt-in: it moves only the bullets that read as finished (see below) and leaves every open plan where it is.

### bump_version.py — Requirements

No additional packages required (Python stdlib only).

### bump_version.py — Usage

```sh
python bump_version.py --major EXT_ID [EXT_ID ...]
python bump_version.py --minor EXT_ID [EXT_ID ...]
python bump_version.py --patch EXT_ID [EXT_ID ...]
python bump_version.py --version 1.2.3 EXT_ID [EXT_ID ...]
python bump_version.py --minor EXT_ID --dry-run
python bump_version.py --patch EXT_ID --open-changelog
python bump_version.py --patch EXT_ID [EXT_ID ...] --move-planned
python bump_version.py --patch EXT_ID --move-planned all --dry-run
python bump_version.py --patch EXT_ID [EXT_ID ...] --note "Added X to the extension."
```

- `--major` — bumps the major segment and resets minor and patch to 0 (e.g. `1.2.3 -> 2.0.0`).
- `--minor` — bumps the minor segment and resets patch to 0 (e.g. `1.2.3 -> 1.3.0`).
- `--patch` — bumps the patch segment (e.g. `1.2.3 -> 1.2.4`).
- `--version VER` — sets an explicit version; must be valid semver (`X.Y.Z`). Errors immediately if format is invalid.
- `--open-changelog` — opens each bumped extension's `CHANGELOG.md` in the default editor after the bump, so the new empty section can be filled in immediately. Skipped for games whose version is unchanged or that have no `CHANGELOG.md`.
- `--move-planned [done|all]` — fills the new section from `## Planned Improvements (Not Yet Released)` instead of leaving the stub bare. `done` (the default when the flag is given without a value) moves the bullets that read as finished: they start `Fixed:`, `Added:`, `Changed:`, `Removed:` or `Improved:` (colon required, so "Changed launcher settings …" stays an open plan), or `Added <thing>`; a wrapped bullet moves with its continuation lines. `all` moves every bullet except a `None` / `None Planned` placeholder. Open plans stay in Planned Improvements, the section is deleted when nothing is left in it, and a new section that already has note text is never touched. A finished bullet worded some other way ("The various … buttons now …") is not recognised and stays in Planned for a hand move, so read the `=` lines the run prints. With `--dry-run` it lists what would move (`+`) and stay (`=`). Its value is optional, so it swallows a following id: put the `EXT_ID`s before the flag, or pass `done` explicitly (`--move-planned done EXT_ID ...`).
- `--note TEXT` — adds `TEXT` as one bullet to the new section: it replaces the bare stub, or goes after the bullets `--move-planned` already moved in (the two combine). A leading dash is optional. For a release whose only change has no Planned bullet, such as a metadata field added to every extension, where the stub would otherwise stay bare and `release_extension.py` would refuse it. The same text goes into every extension named in the run. With `--dry-run` it prints the note instead of writing it.
- `--dry-run` — prints what would change without writing files.

One of `--major`, `--minor`, `--patch`, or `--version` is required. Pass multiple `EXT_ID` values to bump several extensions in one run.

### bump_version.py — Output

For each extension: prints `[ext_id] OLD -> NEW`. Writes `info.json`, updates `index.js` header, and inserts `## [NEW] - YYYY-MM-DD` before the first versioned entry in `CHANGELOG.md` — or, if a `## [NEW]` section already exists, prints `[game_id] WARNING - CHANGELOG.md already has a [NEW] section` and skips the insert. The new CHANGELOG section body is left as a single blank list item for manual editing; the run then prints the open Planned Improvements bullets (or a reminder that the stub needs text) for each bumped extension. The run ends with the `Saved : N` / `Failed: N` block (failed ids listed). Exits `1` when any extension failed, when an id matches no extension folder (a typo is an error even beside a valid id), or when the run is interrupted with Ctrl-C.

---

## release_scope.py

Survey before a bulk release. Read-only; it writes nothing and uploads nothing. One pass answers what the release runbook otherwise needs several ad-hoc checks for: which `game-*` extensions can be uploaded at all, whether the local version agrees with what Nexus publishes, whether every `info.json` `gameId` is valid and matches Nexus, whether every `info.json` `modId` matches its `EXTENSION_URL`, and what state each `CHANGELOG.md` is in.

### release_scope.py — Requirements

No additional packages required (Python stdlib only).

### release_scope.py — Environment Variables

| Variable        | Required | Description                                                                                                                                                       |
| --------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXUS_API_KEY` | Optional | Looks up the published version of the few pages the public feed has no row for (a slot held by another author, a page on a game domain). Without it those are reported as unknown. |

### release_scope.py — Usage

```sh
python release_scope.py
python release_scope.py --exclude ID [ID ...]
python release_scope.py --ids
python release_scope.py --bullets
python release_scope.py --offline
python release_scope.py --verify-files
python release_scope.py --json
```

- No arguments — the full text survey (below).
- `--exclude ID [ID ...]` — leaves these ids out as well, for example an extension blocked on an external tool. Everything else (test beds, personal-use builds, deprecated games, games with no Nexus page) comes from `vortex_utils`.
- `--ids` — prints only the eligible ids, space separated, for use in a shell command: `python bump_version.py --patch $(python release_scope.py --ids)`. Local only; makes no Nexus call.
- `--bullets` — also lists the Planned Improvements bullets `bump_version.py --move-planned` would leave behind, grouped by text. A done bullet worded outside the `Fixed:` / `Added:` / `Changed:` patterns shows up here and has to be moved by hand.
- `--offline` — skips every Nexus call; the version and `gameId` comparison against Nexus is then unknown.
- `--verify-files` — reads each game's MAIN file version from the v1 file list instead of the feed: one API call per game (about 2 minutes for 274 games), needs `NEXUS_API_KEY`, cannot be combined with `--offline`. The feed is a cached snapshot that can trail an upload by hours (after a 274-game bulk upload it still showed the old version for 266 of them), so this is the way to confirm a bulk release actually landed.
- `--json` — prints the survey as JSON (every list in full).

### release_scope.py — Output

- **Eligible / not eligible** — the count, and each excluded game with its reason: never uploaded (test bed or personal-use), deprecated, left out with `--exclude`, or no Nexus page (`EXTENSION_URL` unset). Eligibility is `vortex_utils.releasable_game_ids()`.
- **Local version vs Nexus** — one call to the public `/v3/vortex/extensions` feed. `equal` is bump-ready; `AHEAD` is bumped but never uploaded (fold into that version, never double-bump); `BEHIND` is an attention item; `unknown` is a page the feed has no row for that could not be looked up. During and well after a bulk upload many games read `AHEAD` because the feed is a cached snapshot that trails an upload by hours: run with `--verify-files` to read the real MAIN file versions instead.
- **info.json gameId** — counts `ok`, `missing`, `invalid` (not a positive integer) and `disagrees with Nexus` (against the feed's numeric `game_id` for the same extension).
- **info.json modId** — counts `ok`, `missing`, `invalid` (not a positive integer, so a leftover `"XXX"` placeholder) and `differs from EXTENSION_URL` (the number at the end of the page URL). Local only, so it still runs with `--offline`. `release_extension.py` rewrites a bad value before zipping, so this shows what the release is about to change.
- **CHANGELOG** — games holding a done Planned bullet that `--move-planned` moves in; games whose stub would stay bare after a bump (give `bump_version.py` a `--note` or write the text by hand, because `release_extension.py` refuses a bare stub); games already bumped with a bare stub.
- **Attention** — `yes` when a version is `BEHIND` Nexus or a `gameId` or `modId` is missing, invalid or disagrees. The exit code is `1` in that case, otherwise `0`.

---

## patch_extensions.py

Generic framework for making repo-wide changes to all `game-*/index.js` files. Each patch is a named, independently-enabled function registered in the `PATCHES` list. New patches can be added without touching the runner logic.

Also resizes all non-64x64 PNG files in `game-*` and `template-*` folders to 64x64, all non-1920x1080 title images in `resources/title-images/` to 1920x1080, and all non-640x360 cover art (`GAME_ID.jpg`) in `game-*` folders to 640x360, after the patch run.

### patch_extensions.py — Requirements

- `Pillow` — for PNG resizing (`pip install Pillow`). Patches still run without it; only PNG resize is skipped.

### patch_extensions.py — Data Sources

One environment variable: `EGDATA_API_KEY` (egdata.app key, env var or HKCU registry), needed by the `epic_app_id` patch and by `--resolve` / `--verify` for Epic; without it every Epic lookup reports an error naming the variable. The `extension_url` patch makes one unauthenticated GET to the Nexus v3 `/vortex/extensions` feed and needs `%APPDATA%\Vortex\temp\nexus_gamelist.json` (written by Vortex on login) to map the feed's numeric game ids to domains. If either is unavailable the patch prints a warning and skips every game. The old `VORTEX_MANIFEST_PATH` variable and `extensions-manifest.json` file are no longer used. The `--audit --resolve` pass queries egdata.app (keyed), gogdb.org, PCGamingWiki and Microsoft's public product catalog (the last three unauthenticated).

### patch_extensions.py — Usage

```sh
python patch_extensions.py
python patch_extensions.py GAME_ID [GAME_ID ...]
python patch_extensions.py --dry-run
python patch_extensions.py GAME_ID [GAME_ID ...] --dry-run
python patch_extensions.py --force
python patch_extensions.py --force-pcgw
python patch_extensions.py GAME_ID [GAME_ID ...] --debug
python patch_extensions.py --list-patches
python patch_extensions.py --only PATCH_NAME
python patch_extensions.py GAME_ID [GAME_ID ...] --only PATCH_NAME
python patch_extensions.py GAME_ID --only plan_b_lo_region --dry-run
python patch_extensions.py --only nexus_mods_button --no-resize --dry-run
python patch_extensions.py GAME_ID [GAME_ID ...] --only rootpath_prefix_scope --dry-run
python patch_extensions.py GAME_ID [GAME_ID ...] --only template_gap_fixes --no-resize --dry-run
python patch_extensions.py GAME_ID [GAME_ID ...] --only farcry_parity --no-resize --dry-run
python patch_extensions.py GAME_ID [GAME_ID ...] --only fluffy_has_demo --no-resize --dry-run
python patch_extensions.py GAME_ID [GAME_ID ...] --only PATCH_NAME --no-resize
python patch_extensions.py --audit
python patch_extensions.py GAME_ID [GAME_ID ...] --audit
python patch_extensions.py --audit --resolve
python patch_extensions.py --audit --resolve xbox
python patch_extensions.py --audit --verify
python patch_extensions.py --audit --verify gog
python patch_extensions.py GAME_ID --audit --verify
python patch_extensions.py --audit --show-suppressed
```

Run without arguments to apply all enabled patches to every `game-*` folder.
Pass `GAME_ID [GAME_ID ...]` to target specific games. Use `--dry-run` to preview without writing.
Use `--force` to re-run all URL patches even if values are already set (implies `--force-pcgw`).
Use `--force-pcgw` to re-evaluate `PCGAMINGWIKI_URL` values that are already set (e.g. to correct wrong URLs from a previous run).
Use `--debug` to print raw PCGamingWiki search results and match status for each game (useful for diagnosing lookup failures).
Use `--list-patches` to print all registered patches with their enabled status and description, then exit without running anything.
Use `--only PATCH_NAME` to run exactly one named patch, bypassing the `enabled` flag. Combine with `GAME_ID` to target a specific game.
Use `--no-resize` to skip the PNG, title image and cover art resize passes that normally run after the patches, so a code-only patch leaves unrelated asset files untouched.
Use `--audit` to run the read-only audits (installer priorities + FOMOD checks + store ID wiring) across all `game-*` and `template-*` folders, then exit without patching. Combine with `GAME_ID` args to scope the audit. Output goes to stdout — pipe to a file for triage (e.g. `python patch_extensions.py --audit > resources/audit_2026-05-24.txt`).
Use `--resolve` with `--audit` to look for store versions an extension is missing. Every extension whose `EPICAPP_ID`/`GOGAPP_ID` is still unresolved is re-queried against egdata.app and gogdb.org, and every `game-*` extension with an unresolved `GOGAPP_ID`/`EPICAPP_ID`/`XBOXAPP_ID` is cross-checked against its PCGamingWiki availability table. Network-bound (several requests per unresolved extension, plus one PCGW fetch per extension throttled to PCGW's 30 requests/minute, and egdata paced at one request per second, roughly 30 minutes for the whole repo) and read-only — candidates are never written. Takes an optional store: `--resolve epic`, `--resolve gog`, `--resolve xbox`, or `--resolve` for all three. Only valid alongside `--audit`.
Use `--verify` with `--audit` to check every filled-in `EPICAPP_ID*` / `GOGAPP_ID*` / `XBOXAPP_ID*` constant against that store's own catalog (egdata.app, `api.gog.com`, the Microsoft Store catalog with PCGamingWiki as the fallback route). Catches a typo, an id that matches nothing, an id copied from another game, an id shared by two extensions, and a wrong Xbox publisher hash. Network-bound (about 25 minutes for the whole repo, Epic alone about 15 because egdata is paced at one request per second; the Xbox pass is throttled to PCGW's 30 requests/minute where it falls back) and read-only. Takes an optional store: `--verify epic`, `--verify gog`, `--verify xbox`, or `--verify` for all three. Constants parked by a `store-id` audit-skip marker are skipped. Only valid alongside `--audit`.
Use `--show-suppressed` with `--audit` to list the findings parked by an audit-skip marker, each with the reason recorded in the file, instead of only counting them in the summary line. Only valid alongside `--audit`.

A patch run exits `1` when any game errored (a patch raised, the patched source failed `node --check`, or the write failed) and `0` otherwise; a skipped game is not an error. The count is the `errors` figure in the run summary.

### patch_extensions.py — Built-in Patches

| Patch                               | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `game_name`                         | Inserts `const GAME_NAME = "...";` after the `GAME_ID` line for extensions that don't define it. Name extracted from spec or `context.registerGame`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `folder_vars`                       | Inserts any missing declarations from `GAME_PATH`, `GAME_VERSION`, `STAGING_FOLDER`, `DOWNLOAD_FOLDER`. Inserted in template order after `GAME_PATH`, or all together before `const spec = {` if `GAME_PATH` is also missing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `utility_functions`                 | Inserts standard utility functions (`isDir`, `statCheckSync`, `statCheckAsync`, `getAllFiles`, `getDiscoveryPath`, `purge`, `deploy`) before `function modTypePriority` for any extension missing them. The injected bodies are written in the migrated idiom (native `fs`, `fsp` for promises). The node-fs migration is complete, so every extension file has `const fs = require("fs")`; the one adaptation `_fs_idiom()` still makes is rewriting `fsp.` to `fs.promises.` when the target file is migrated but has no `fsp` binding. `fs.statSync` needs no adaptation - it is correct off the native binding.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `setup_vars`                        | Ensures `setup()` sets `GAME_PATH`, `STAGING_FOLDER`, and `DOWNLOAD_FOLDER` at the top of the function body. Only missing assignments are inserted.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `register_actions`                  | Injects standard `context.registerAction` calls inside `applyGame()` for any that are missing: Open Config/Save Folder (commented out), Open PCGamingWiki Page, Open Nexus Mods Page, Open SteamDB Page, View Changelog, Submit Bug Report, Open Downloads Folder. Each action is checked individually by its label string, in any quote style.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `context_once_api`                  | Inserts `const api = context.api;` as the first line inside every `context.once(() => { ... })` block that doesn't already have it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `rootpath_prefix_scope`             | Installer mod-root scoping fix. Rewrites `file.indexOf(rootPath) !== -1` to `file.startsWith(rootPrefix)` and declares `const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;` once per site. The substring form is a live bug: `path.dirname()` returns `"."` when the mod file sits at the archive root, so the test collapses to "the path contains a dot" and silently drops every extension-less file; it also matches sibling folders sharing a name prefix. The declaration goes after the `rootPath` declaration, or immediately above the filter when `rootPath` is reassigned in between, since the prefix has to be built from the final value. Commented-out sites are left alone. **Registered disabled** - run one wave of games at a time with `--only rootpath_prefix_scope`. See `resources/INSTALLER_SYSTEM.md`.                                                                           |
| `filtered_empty_dirs`               | Ensures every `files.filter(...)` that scopes to the mod root also drops the directory entries Vortex emits: a predicate testing `file.startsWith(rootPrefix)` with no `!file.endsWith(path.sep)` guard gets one. Predicate-scoped, so a guard already sitting on another line of a multi-line predicate is not duplicated. Canonical: `resources/INSTALLER_SYSTEM.md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `ignore_conflicts_deploy_constants` | Inserts `IGNORE_CONFLICTS` and `IGNORE_DEPLOY` constants (canonical values: the `ignore_doc_glob_calls` pairs for `changelog` and `readme`) immediately before `const spec = {` for any extension missing them. Never overwrites existing constants with custom values.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `spec_ignore_fields`                | Adds `"ignoreConflicts": IGNORE_CONFLICTS` and `"ignoreDeploy": IGNORE_DEPLOY` to the `spec.game.details` object for any extension that declares the constants but hasn't wired them into spec. Canonical: `template-basic:197-198`. Skips a field if its constant is not yet declared.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `narrow_ignore_globs`               | Replaces each broad `changelog*`/`readme*`/`license*` glob in `IGNORE_CONFLICTS`/`IGNORE_DEPLOY` with its `ignore_doc_glob_calls` pair, in place, because a bare `name*` also matches mod files that only begin with the name (`License_Plates.dds`) and `ignoreDeploy` then silently skips them. Also upgrades a `changelog`/`readme` pair written without the separator class. Keeps quote style and multi-line indentation, leaves literal entries (`readme.txt`) alone, safe to re-run. **Registered disabled** - run with `--only narrow_ignore_globs`. |
| `license_ignore_pattern`            | Adds the `license` document globs (`ignore_doc_glob_calls`) as new trailing entries in every existing `IGNORE_CONFLICTS`/`IGNORE_DEPLOY` array literal, so LICENSE files are excluded from conflict detection/deployment the same way README/CHANGELOG already are. Handles both the majority `changelog*`/`readme*` glob shape (single- and multi-line) and the minority literal-cased shape (`readme.txt`/`README.txt`/etc, e.g. `game-vein`/`game-aska`). Quote-style tolerant, matches multi-line indentation, never overwrites an existing literal `LICENSE.txt` entry (`game-borderlands`/`2`/`3`) - purely additive. Skips a file with no `IGNORE_CONFLICTS`/`IGNORE_DEPLOY` array at all (does not bootstrap the base pattern from scratch). Only reaches `game-*` via the normal runner (`--only license_ignore_pattern`); the 16 `template-*/index.js` files were patched via a one-off script reusing this same function through `vortex_utils.list_template_names()` (not part of the repo's permanent script set - `run_patches()` only ever writes `game-{id}` paths).                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `findgame_launcher_async`           | Ensures `makeFindGame` is sync and `requiresLauncher` is async. Removes `async` from the two-arg form of `makeFindGame`; adds `async` to any `requiresLauncher` that lacks it. Canonical: `template-basic:351,370`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `extension_url`                     | Sets `EXTENSION_URL` from the Nexus v3 `/vortex/extensions` feed (ChemBoy1's `mod_id` → Nexus URL). Inserts the constant if missing. Games with no ChemBoy1 row in the feed are skipped.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `pcgamingwiki_url`                  | Sets `PCGAMINGWIKI_URL` by looking up the game on PCGamingWiki. Inserts as `"XXX"` if not found or API unreachable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `epic_app_id`                       | Fills in `EPICAPP_ID = ""` by searching egdata.app for the game title and reading the EXECUTABLE item's `releaseInfo.appId`. Skips `null`, `"XXX"`, and already-set IDs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `gog_app_id`                        | Fills in `GOGAPP_ID` by searching gogdb.org for the game title. **Registered disabled** (several requests per unresolved game) — run with `--only gog_app_id`. Unlike `epic_app_id`, treats `null` and a missing const as unresolved: `null` here has only ever meant "never looked up", and a survey of 191 extensions found 127 nulls, 62 missing consts and zero empty strings, so an empty-string-only gate would no-op on every candidate. Skips `"XXX"` and already-set IDs unless `--force`.                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `discovery_ids`                     | Appends all resolved store IDs (`GOGAPP_ID`, `EPICAPP_ID`, `XBOXAPP_ID`, `STEAMAPP_ID_DEMO`, `UPLAYAPP_ID`, `EAAPP_ID`) to `DISCOVERY_IDS_ACTIVE` if not already present, in `DISCOVERY_ID_APPEND_ORDER` (Steam stays first as the scaffold base). Uses `add_to_discovery_ids()` from `vortex_utils`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `plan_b_lo_region`                  | Plan B FBLO load order port. Splices the shared load order region (multi-select, lock button, status filter, `FbloContextMenu`) from `game-warhammer40kdarktide/index.js` over the target's pre-port `LoadOrderItemRenderer` block, then inserts the status-filter head into `LoadOrderInstructions`. Adapts per `PLAN_B_LO_GAMES`: folder-mode games rewrite `gameDir` to a `modBasePath` expression; file-mode games (value `None`) drop the "Open Mod Folder" menu items and gate the Open-section separators. **Registered disabled** — run one game at a time with `--only plan_b_lo_region`. Guards: skips if `useFbloState` is already present, if the game is not in `PLAN_B_LO_GAMES`, or if the renderer block's SHA-256 does not match `PLAN_B_LO_BASELINE_SHA` (the file drifted and needs a hand-port). Preserves the file's on-disk line ending. Does not bump versions, touch the CHANGELOG, or deploy. |
| `steamdb_button`                    | One-off propagation: inserts an "Open SteamDB Page" `context.registerAction` right after every existing "Open PCGamingWiki Page" one (found against a comment-stripped copy of `src`, so a disabled `/* ... */` button is invisible and never cloned), opening `https://steamdb.info/app/<id>/`. The app id is the `STEAMAPP_ID` constant matching that specific button's own `GAME_ID` variant (`GAME_ID_SERVER` → `STEAMAPP_ID_SERVER`, `GAME_ID_BFG` → `STEAMAPP_ID_BFG`, etc. — see `is_multi_game_extension` / `games-multi-game.txt`), falling back to the base `STEAMAPP_ID` if no per-variant one exists. One `STEAMDB_URL(_suffix)` constant is declared per variant used. Skips extensions with no `STEAMAPP_ID` at all, and extensions with no live PCGamingWiki button to anchor on. **Registered disabled** — one-off, already applied repo-wide; run with `--only steamdb_button`. |
| `nexus_mods_button`                 | One-off propagation: inserts an "Open Nexus Mods Page" `context.registerAction` right after every live "Open PCGamingWiki Page" one (template order: PCGamingWiki, Nexus Mods, SteamDB), or right before every live "Open SteamDB Page" one when the extension has no PCGamingWiki button. Each clone keeps its source button's `gameId === GAME_ID...` guard and opens `https://www.nexusmods.com/<domain>/mods`, where the domain is that guard's own id constant when it is a Nexus domain, else the base `GAME_ID` (doom3 `GAME_ID_BFG`, windrose `GAME_ID_SERVER`, ninjagaidenmastercollection `GAME_ID1`-`3`). Domains come from Vortex's cached `%APPDATA%\Vortex\temp\nexus_gamelist.json`. Already-set check is a live button opening the Nexus mods URL, never the label alone (about 20 games use the same label on a notification dialog button). Skips gzdoom, systemshock225thanniversaryremaster and robocoproguecity (`_NEXUS_BUTTON_HAND_PORTS`, buttons written by hand). **Registered disabled** - one-off, already applied repo-wide; run with `--only nexus_mods_button --no-resize`. |
| `template_gap_fixes`                | Ports the template gap fixes dated 2026-10-11 (`resources/template-changelogs/`). A literal old -> new table (`TEMPLATE_GAP_FIXES`) applied to every game that still carries the old text: wrapper-name cuts `modFile.indexOf(path.basename(modFile))` / `indexOf(ROOT_IDX)` / the `${basename}${path.sep}` and `MODFILE_IDX` forms / the reloaded2 `ROOT_PATH` form -> `lastIndexOf`, `"EACCESS"` -> `"EACCES"`, RPG Maker `.JS` plugin stamping and scan (`path.extname`), the Shinryu root marker lowercase, the Unity UMM "Open Save Folder" `async`/`await`, the Anvil rename notice name regex plus `rename()` await and redeploy, the Fluffy loose-lua root (whole-function block, listed first so the cut pair cannot pre-empt it) and nested-archive extension case, and the Unity hybrid set (folder-branch and custom data-file cuts, `ALT_VERSION` `"alt"` label plus the `installRoot` guard, sticky patcher/plugin flags, the five refusal dialogs cancelling whichever way they close via `_dialog_ok_block`, the single `.NET` notice, swapped custom-loader names, `isCustomInstalled` / `hasCustomMarker` / `checkCustomInstalled`, the Melon Nexus toolbar button for games that have `melonFromNexus`), and the UE4-5 set (LogicMods pak stem via `path.extname`, the ModKit `modPluginName` guard, the UE4SS combo mod folder read from path segments for the Xbox file list, the legacy `preSort` missing-mod guard, the `beatsPakInstaller` gate on `ue4ssLoadOrder`, the toolbar "Open LogicMods Folder" path; that last pair is skipped for a game whose `LOGICMODS_PATH` already ends in `"LogicMods"`, where appending the folder would double it; the two hybrid `ALT_VERSION` pairs apply only to a source that carries `BEP_PATCHER_STRING`, because Unity UMM has the identical text on purpose; the two `const wrongLoader` / `const mixedModHandling` pairs are dropped again when a `wrongLoader.action` / `mixedModHandling.action` check would still read the removed const, as in an older hybrid shape without `preventPluginInstall`). Reports each pair applied with its count; a game with none of the old text is skipped. **Registered disabled** - run per family with `--only template_gap_fixes --no-resize`, and pass only that family's at-parity game ids (`resources/lists/games-*-parity.txt`). |
| `farcry_parity`                     | Brings a Far Cry (Dunia) game to `template-farcry` shape parity for the shared baseline block: the `allowSymlinks` / `fallbackInstaller` / `setupNotification` / `debug` toggles, `testFallback` / `installFallback` / `fallbackInstallerNotify` / `modFoldersEnsureWritable` (copied verbatim out of the template at run time) and their wiring (`supportsSymlinks`, gated `setupNotify`, the `setup()` write guard over `MODTYPE_FOLDERS`, the priority-49 registration). Every anchor is a literal that must match exactly once; a game that misses one is left untouched and reported "hand port". **Registered disabled** - run with `--only farcry_parity --no-resize` on Far Cry games below parity, then `template_gap_fixes` on the same ids. |
| `fluffy_has_demo`                   | Brings a REFramework / Fluffy game's demo handling to the `template-reframework-fluffy` shape: the `HAS_DEMO` constant (`EXEC_DEMO` set and different from `EXEC`) inserted before `let multiExe`, `multiExe` read from it, the two `statCheckSync(discoveryPath, EXEC_DEMO)` checks and the `multiExe && statCheckAsync(...)` check guarded by `HAS_DEMO`, and the "Custom Launch (Demo)" tool spread into `tools` only when `HAS_DEMO` (the gated block is copied verbatim out of the template at run time). All-or-nothing per game: each part must be applied or already in template form, else the game is left untouched and reported "hand-edit". Idempotent; a game fully in shape is skipped. **Registered disabled** - run with `--only fluffy_has_demo --no-resize` on the RE Engine at-parity ids (`resources/lists/games-reengine-parity.txt`). |

Each patch skips a game if the value is already set (unless `--force-pcgw` is used for `pcgamingwiki_url`). Games that fail a non-trivial step are always printed in the output so failures are visible. After writing any changed `index.js`, `generate_explained.js` is run automatically to keep `EXTENSION_EXPLAINED.md` in sync.

### patch_extensions.py — Built-in Audits (`--audit`)

Read-only flag-only reports. Scan `game-*/index.js` and `template-*/index.js`; print findings to stdout; do not modify any files.

| Audit                             | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| installer priorities              | Reports every `context.registerInstaller(ID, PRIORITY, ...)` call where `PRIORITY` is an integer literal outside 25–49. Comment-only occurrences are ignored. `registerModType` priorities are out of scope. Honours the `installer-priority` audit-skip marker (see below) on the `registerInstaller` line, the line above it, or the last line of a wrapped `//` comment block above it. Output format: `<folder>/index.js: :<line>  priority=<N>  id=<INSTALLER_ID>` grouped by file.                                                                                                                                                                    |
| FOMOD check                       | Reports every `function test<Name>(files, gameId)` (or `async` variant) whose body does not contain a `moduleconfig.xml` reference. Honours the `fomod-check` audit-skip marker (see below) on the `function test<Name>` line, the line above it, or the last line of a wrapped `//` comment block above it. Output format: `<folder>/index.js: :<line>  function <name>  -- no FOMOD check` grouped by file.                                                                                                                                                                                                                                               |
| store ID wiring                   | For every store ID constant holding a real value (`GOGAPP_ID`, `EPICAPP_ID`, `XBOXAPP_ID`, `UPLAYAPP_ID`, `EAAPP_ID`), reports the consuming sites it never reaches. Findings are tagged `[functional]` — absent from discovery, or an Epic/Xbox ID with no `requiresLauncher` branch (searched only inside the file's `requiresLauncher`-style functions, including `makeRequiresLauncher`, so an unrelated `=== "xbox"` elsewhere does not count; a file with no such function is searched whole), or a sparse `DISCOVERY_IDS_ACTIVE` array — or `[convention]` — a missing or miscased `details.<store>AppId` / `environment.<Store>APPId`, whether declared as a spec key or set by assignment (`spec.game.details.epicAppId = ...`, the anvil-family style). Comments are stripped first, so a commented-out line counts as absent. Honours the `store-id` audit-skip marker (see below). Output format: `<folder>/index.js: :<line>  <CONST>  [<severity>] <finding>` grouped by file. |
| store ID resolution (`--resolve`) | Opt-in, network-bound. Two passes, both read-only: a resolver hit is a candidate for hand-checking, never a value to write. Name search: re-queries egdata.app and gogdb.org for every unresolved `EPICAPP_ID`/`GOGAPP_ID`; output `<folder>: <CONST> = <id>  ('<GAME_NAME>' -> offer\|title <value>)`. Ubisoft extensions (`is_ubisoft_extension`) are skipped for Epic and counted in the section header: their Epic copies are mostly Ubisoft Connect keys. PCGamingWiki cross-check (all three stores): fetches the page named by each `game-*` extension's `PCGAMINGWIKI_URL` and reports a GOG.com / Epic Games Store / Microsoft Store row where the matching constant is unresolved; output `<folder>: <CONST> unresolved; PCGW lists <store> '<slug or product id>'`. PCGW gives a slug for GOG and Epic (a presence signal to follow up, not the numeric id) and a Microsoft Store product id for Xbox, which is resolved through the catalog API to `XBOXAPP_ID`, `XBOXEXECNAME` and `XBOX_PUB_ID`. Ubisoft and EA Microsoft Store entries are ignored (matched by publisher-hash suffix, `XBOX_LAUNCHER_PUB_IDS`) and only counted in a summary line: Game Pass subscribers get a limited slice of those publishers' libraries, listed in the Xbox library but run through the publisher's own launcher, which is also why they have no usable `XBOXEXECNAME`. Epic rows whose DRM is a Ubisoft Connect key only (`pcgw_epic_is_ubisoft_key`) are ignored and listed by folder in a summary line; a Ubisoft game whose Epic row also names Epic still reports. Entries whose PC package is an encrypted / UWP format (`EAppx`, `EAppxBundle`, `Appx`) are ignored too and listed by folder in a summary line: they install into the protected WindowsApps folder and can never be modded. Every other Xbox hit ends with `(PC package format: <formats>)`, `none` meaning no PC package exists yet. |
| ID verification (`--verify`)      | Opt-in, network-bound, read-only; `--verify [STORE]`, default all. Checks every filled-in store id against the store's own catalog - the check `--resolve` skips, since that only looks at unresolved constants. Epic: egdata.app name search. GOG: `api.gog.com` lookup by id; it must exist and be a game, not a pack or DLC. Xbox: Microsoft Store catalog by package family, or via the game's PCGamingWiki row when there is no `XBOX_PUB_ID`; identity name and publisher hash are compared. Counted: ids that match nothing, wrong hashes, ids shared by two extensions. Listed, not counted: differing titles and ApplicationIds, uncheckable ids.  |

#### Suppressing a finding

An audit cannot see intent. Where an extension leaves something unwired on purpose, the decision is recorded in the file it concerns with a marker comment:

```js
//!audit-skip: <rule>[,<rule>] - <reason>
```

The reason text after the `-` separator is required; a marker without one is ignored and the finding stays live. Rule names are `store-id`, `fomod-check`, `installer-priority`, and `modpage-tags` (see `audit_mod_pages.py` below), and the marker is parsed by `audit_skip_rules()` in `vortex_utils.py`. This is the JavaScript-side counterpart of `# noqa: <rule>` in the Python scripts.

For the store ID audit, the marker goes on the constant's declaration line, on the commented-out wiring line, or on a comment-only line directly above one of them, and it parks that constant whole — every finding it carries is suppressed together, since a half-wired store is not a state worth reporting. A marker trailing code covers only its own line, so it never reaches down to the next store's constant. When the file has no declaration for the constant at all, put the marker on its own line and name the constant in the reason. The `--resolve` passes honor the same marker on an unresolved constant, so a candidate that was hand-checked and rejected stops coming back; each store's parked count is printed.

For the installer-priority and fomod-check audits (and the release-time duplicate-priority warning), the marker goes on the call or `function test<Name>` line, or the line above it. A reason wrapped over several `//` lines also works: the marker covers the contiguous `//` comment lines directly beneath it, so the last of them counts as the line above. The store-id audit does not wrap, because it reads the neighbouring lines for constant names.

Suppressed findings are counted, never dropped. The summary line reports `N suppressed (intentional)`, and `--show-suppressed` prints each one with its reason so the list can be re-reviewed.

A patched `index.js` that fails `node --check` is reported as an error and not written (a dry run reports it too). After all patches run, PNGs are resized to 64x64, title images in `resources/title-images/` are resized to 1920x1080, and cover art (`GAME_ID.jpg`) in each `game-*` folder is resized to 640x360 (all require Pillow). When targeting specific games, only those game folders are checked. When running on all, all `game-*` and `template-*` folders are checked for PNGs.

### patch_extensions.py — Adding New Patches

Add an entry to the `PATCHES` list at the bottom of the script:

```python
{"name": "my_patch", "enabled": True, "fn": my_patch_function}
```

Each patch function receives `(game_id, src, context)` and returns `(new_src, changed: bool, message: str)`.

---

## setup_test_folder.py

Creates a minimal fake game installation for testing a Vortex extension. Reads the game spec out of `index.js` — its `name`, `executable`, and `requiredFiles` — and creates an empty file at the full path of the executable, including every subfolder, plus every discovery path the spec requires, so Vortex can detect the game.

### setup_test_folder.py — Requirements

No additional packages required (Python stdlib only).

### setup_test_folder.py — Environment Variables

| Variable           | Required | Description                                                                             |
| ------------------ | -------- | --------------------------------------------------------------------------------------- |
| `VORTEX_TEST_ROOT` | Optional | Root directory for test game folders. Defaults to `D:\Game_Tools_D\!TestGameFolders_D`. |

### setup_test_folder.py — Usage

```sh
python setup_test_folder.py GAME_ID [GAME_ID ...]
python setup_test_folder.py GAME_ID --dry-run
python setup_test_folder.py GAME_ID --force
python setup_test_folder.py GAME_ID [GAME_ID ...] --clean
python setup_test_folder.py GAME_ID [GAME_ID ...] --clean --dry-run
python setup_test_folder.py --list
```

Use `--dry-run` to print what would be created or deleted without making any changes.
Use `--force` to recreate the `.exe` stub even if it already exists.
Use `--clean` to delete the test folder(s) for the given game ID(s) instead of creating them.
Use `--list` to print all existing test folders with size and last-modified time, then exit (no `GAME_ID` needed).

### setup_test_folder.py — Examples

```sh
python setup_test_folder.py hollowknight
python setup_test_folder.py helldivers2 reddeadredemption2
```

### setup_test_folder.py — Output

Creates `D:\Game_Tools_D\!TestGameFolders_D\{GAME_NAME}\{EXEC}` as an empty file with all parent directories. If the file already exists it reports so and skips creation. Values are resolved with a symbol table built from `index.js`, which handles template literals, `path.join()` expressions, and variable references.

The executable is taken from the game spec's `executable` field, since that is the path Vortex launches, and it is used whole — every subfolder in it is recreated (for example `Base\Binaries\Win64\Civ7_Win64_DX12_FinalRelease.exe`). Commented-out spec fields are ignored, and specs that reach the game object through `context.registerGame({ ... })` rather than a `gameSpec` const are read the same way.

Extensions whose spec points at a `getExecutable` function choose their executable at runtime by probing the game folder, so the script falls back to the store and edition constants those extensions declare, in this order:

```text
EXEC, EXEC_DEFAULT, DEFAULT_EXEC, STEAM_EXEC, EXEC_STEAM,
EXEC_GOG, EXEC_EPIC, EXEC_CLASSIC, EXEC_NEW, EXEC_XBOX
```

Default and Steam builds come first. `EXEC_XBOX` is last because it is the `gamelaunchhelper.exe` shim — creating it would make the extension treat the test folder as a Game Pass install and use the Xbox mod paths. If none of those resolve either, the script falls back to `EXEC_NAME` joined with `BINARIES_PATH` (or `STEAM_EXEC_FOLDER`); `BINARIES_PATH` is otherwise ignored, since in most extensions it is a mod deployment target rather than the folder the executable lives in.

Every entry of the spec's `requiredFiles` is created too, because Vortex only reports a game as discovered when all of them are present — as a directory if the entry's basename has no extension, otherwise as an empty file. Extensions that keep the array in a top-level `requiredFiles` const and attach it when registering the game are covered, as is `REQ_FILE`. Entries that resolve to the executable's own path are skipped.

The game's folder name comes from `GAME_NAME`, falling back to the spec's `name` field for extensions that pass the name to `registerGame` as a literal.

Extensions that register several games from one folder (for example `game-ninjagaidenmastercollection`) get a test folder for the first game in the file only.

---

## deploy_to_vortex.py

Copies one or more CB1 game or helper extension folders from the repo into the Vortex plugins directory (`C:\ProgramData\vortex\plugins`), or with `--dev` into the plugins directory of a Vortex dev build run from source (`%APPDATA%\@vortex\main\plugins`). Each `EXT_ID` is resolved via `vortex_utils.resolve_extension_folder()`: `game-<id>` is tried first, then `helper-<id>`. If a matching plugin folder already exists (a folder named just `{id}` first -- the name Vortex installs an extension with an `info.json` `id` into -- then `game-{id}`/`helper-{id}`, then `{id}-*`, or a versioned `Vortex Extension Update - {name} Vortex Extension v*` folder -- matched against `GAME_NAME` for a game, `EXTENSION_NAME`/`info.json` name for a helper), a partial update is done: `index.js`, any bundled shared modules (files ending in `downloader.js` or `browser.js`, e.g. `downloader.js`, `gamebanana_downloader.js`, `moddb_downloader.js`, `thunderstore_browser.js`), every `*.json` data file **except `info.json`** (e.g. `archives.json`), and any other file already present in the deployed folder. Neither path copies the repo-only files: the generated docs, `DESCRIPTION.bbcode`, `*.bak`, the stale `*.zip` a past release left in the folder, and `*.tmp` (`DEPLOY_IGNORE`, built from `vortex_utils.PACKAGE_EXCLUDES`); a zip already sitting in the deployed folder is not refreshed either. `info.json` is deliberately never carried on a partial update, so the deployed version stays put and Vortex does not treat the extension as updated (which can fire a spurious `registerMigration`). If no match is found, the full folder is deployed into a new `{id}` folder, `info.json` included; that is the folder Vortex itself installs a release into, so a release replaces the test copy instead of sitting beside it. Use `--force` to always do a full replace.

### deploy_to_vortex.py — Requirements

No additional packages required (Python stdlib only).

### deploy_to_vortex.py -- Environment Variables

No environment variables are read directly. The plugins directory path is resolved via `vortex_utils.VORTEX_PLUGINS_DIR` (`VORTEX_PLUGINS_DIR` env var, default `C:\ProgramData\vortex\plugins`), or with `--dev` via `vortex_utils.VORTEX_DEV_PLUGINS_DIR` (`VORTEX_DEV_PLUGINS_DIR` env var, default `%APPDATA%\@vortex\main\plugins`).

### deploy_to_vortex.py -- Usage

```sh
python deploy_to_vortex.py EXT_ID [EXT_ID ...]
python deploy_to_vortex.py EXT_ID --dry-run
python deploy_to_vortex.py EXT_ID --force
python deploy_to_vortex.py EXT_ID --restart-vortex
python deploy_to_vortex.py EXT_ID --launch-game
python deploy_to_vortex.py EXT_ID --dev [--dry-run] [--force]
python deploy_to_vortex.py --all
python deploy_to_vortex.py --all --dry-run
```

- `EXT_ID [EXT_ID ...]` — one or more extension IDs to deploy: a game id (e.g. `thelastofuspart2`, matches `game-<id>`) or a helper id (e.g. `globalignorepatterns`, matches `helper-<id>`).
- `--all` — deploy every `game-*` and `helper-*` extension in the repo.
- `--dry-run` — lists what would be copied without writing anything.
- `--force` — always do a full folder replace instead of the partial update.
- `--restart-vortex` — close Vortex before copying (graceful `taskkill`, force-kill after 30s) and launch it again (no CLI args) after all copies. One close + one launch per run, not per game. Launches Vortex even if it was not running. Ignored with `--dry-run`.
- `--launch-game` — same restart, but relaunch straight into the deployed game (`Vortex.exe --game <GAME_ID>`), the same command the GUI's "Launch in Vortex" button runs. Implies `--restart-vortex`, so it does not need to be combined with it. Requires exactly one `EXT_ID` (rejected with `--all` or multiple ids), and that id must resolve to a `game-*` folder -- a helper has no Vortex-registered game of its own to launch into. The id handed to Vortex is the `GAME_ID` declared in the extension's `index.js`, falling back to the folder id. Ignored with `--dry-run`.
- `--dev` — deploy to the plugins directory of a Vortex dev build run from source (`%APPDATA%\@vortex\main\plugins`) instead of the installed app's. The dev build does not load extensions from the installed app's plugins folder. Folder lookup and partial/full update rules are the same. Rejected with `--restart-vortex` or `--launch-game`, which close and launch the installed `Vortex.exe`, not the dev build.

### deploy_to_vortex.py — Examples

```sh
python deploy_to_vortex.py thelastofuspart2
python deploy_to_vortex.py thelastofuspart2 residentevil4 --force
python deploy_to_vortex.py thelastofuspart2 --dry-run
```

### deploy_to_vortex.py — Output

Per-extension status: `[ext_id] updated <file list> in <folder>` (existing match; file list is what the partial update copied: `index.js`, the `*downloader.js` / `*browser.js` modules, the `*.json` data files and any file already in the deployed folder) or `[ext_id] deployed to <path> (N files)` (full deploy) on success, or `[ext_id] ERROR - ...` on failure. Exits with code `1` if any extension fails.

---

## analyze_vortex_log.py

Parses `C:\ProgramData\vortex\vortex.log` and consolidates entries into a single file (`vortex.analyzed.log`) with sections per severity level. Within each section, entries are grouped by hour with the newest entries first within each bucket. Multi-line entries (stack traces, JSON blobs) are kept together. Output file lands next to `vortex.log` by default. Opens the output file on success.

### analyze_vortex_log.py — Requirements

No additional packages required (Python stdlib only).

### analyze_vortex_log.py — Usage

```sh
python analyze_vortex_log.py
python analyze_vortex_log.py LOG_PATH
python analyze_vortex_log.py [LOG_PATH] --out-dir DIR
python analyze_vortex_log.py --levels WARN,ERROR
python analyze_vortex_log.py --summary-only
python analyze_vortex_log.py --dry-run
python analyze_vortex_log.py --force
python analyze_vortex_log.py --no-open
python analyze_vortex_log.py --grep PATTERN
python analyze_vortex_log.py --since WHEN
python analyze_vortex_log.py --until WHEN
python analyze_vortex_log.py --merge-lines
```

### analyze_vortex_log.py — Environment Variables

| Variable  | Required | Description                                                                                                                                                   |
| --------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APPDATA` | Optional | Standard Windows variable used to locate the fallback log path (`%APPDATA%\Vortex\vortex.log`) when the primary log is absent. Not a user-configurable input. |

### analyze_vortex_log.py — Options

| Option            | Description                                                                                                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `LOG_PATH`        | Path to the log file. Default: `C:\ProgramData\vortex\vortex.log` (falls back to `%APPDATA%\Vortex\vortex.log`).                                                  |
| `--out-dir DIR`   | Output directory. Default: same folder as `LOG_PATH`.                                                                                                             |
| `--levels LEVELS` | Comma-separated levels: `DEBUG`, `INFO`, `WARN`, `ERROR`. Default: all four. Only the chosen levels are counted and shown; an unrecognised level token always lands in a separate `OTHER` section. |
| `--summary-only`  | Print entry counts and exit without writing files.                                                                                                                |
| `--dry-run`       | Preview output path and per-hour counts without writing.                                                                                                          |
| `--force`         | Overwrite existing output file.                                                                                                                                   |
| `--no-open`       | Do not open the output file after writing.                                                                                                                        |
| `--grep PATTERN`  | Only include entries matching `PATTERN` (regex, applied to the full multi-line entry text).                                                                       |
| `--since WHEN`    | Only include entries at or after `WHEN`: a number of hours ago (e.g. `24`) or an ISO timestamp (e.g. `2026-06-18T10:00`). Naive timestamps are treated as UTC.    |
| `--until WHEN`    | Only include entries at or before `WHEN`: a number of hours ago (e.g. `2`) or an ISO timestamp (e.g. `2026-06-18T18:00`). Pairs with `--since` to bound a window. |
| `--merge-lines`   | Collapse each multi-line entry (stack traces, JSON blobs) into a single `\|`-joined line for easier grepping.                                                     |

### analyze_vortex_log.py — Output

Single file written to `--out-dir` (default: log parent folder):

- `vortex.analyzed.log`

File structure:

1. **Header / TOC** — source path, total entry count, per-level counts, and hour bucket totals aggregated across all selected levels.
2. **Per-severity sections** (DEBUG, INFO, WARN, ERROR) — each headed by a `===` banner; skipped when empty. Within each section entries are sub-grouped by `YYYY-MM-DD HH:00` with newest entries first within each bucket, each sub-group preceded by a `--- hour (N entries) ---` marker.

Console summary prints total entry count and per-level breakdown.

---

## read_vortex_db.py

Reads Vortex's on-disk LevelDB stores directly and prints the live application state -- discovered games, installed mods, profiles, load orders, settings, the Nexus metadata cache. Pure Python stdlib: the script implements Snappy decompression, the SST (`.ldb`) table format and the write-ahead log format itself, so it needs no LevelDB binding, no DuckDB and no Node.

The active store is resolved the same way Vortex resolves it: read `user.multiUser` from `%APPDATA%\Vortex\state.v2`, and if it is true use `%PROGRAMDATA%\vortex` instead. Values in the `confidential` hive (the Nexus OAuth token) are redacted unless `--show-secrets` is passed - in `--get`, `--tree` and `--json` output alike.

While Vortex is running it holds an exclusive lock on `MANIFEST-*` and the current `.log`, so only the compacted `.ldb` tables can be read. That still yields the whole store minus writes made since the last compaction; the script prints a warning to stderr when it happens. Close Vortex for an exact read. Format details are in [resources/VORTEX_DATABASES.md](resources/VORTEX_DATABASES.md).

The module is importable: `read_db(dir)` returns a `{key: json_string}` dict, and `unflatten(store, path_parts)` rebuilds a nested object from it.

### read_vortex_db.py -- Requirements

No additional packages required (Python stdlib only).

### read_vortex_db.py -- Usage

```sh
python read_vortex_db.py --hives
python read_vortex_db.py --get persistent.nexus.userInfo
python read_vortex_db.py --keys persistent.mods
python read_vortex_db.py --tree settings.gameMode.discovered.skyrimse --depth 2
python read_vortex_db.py --json persistent.profiles.PROFILE_ID
python read_vortex_db.py --stats
python read_vortex_db.py --games
python read_vortex_db.py --mods GAME_ID
python read_vortex_db.py --profiles [GAME_ID]
python read_vortex_db.py --loadorder GAME_ID
python read_vortex_db.py --db metadb --get hash:MD5
python read_vortex_db.py --path DIR --stats
python read_vortex_db.py --get PATH --no-wal --show-secrets --out FILE
```

### read_vortex_db.py -- Environment Variables

| Variable      | Required | Description                                                                                                                                                            |
| ------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APPDATA`     | Optional | Standard Windows variable used to locate the per-user store (`%APPDATA%\Vortex`) and the source-build store (`%APPDATA%\@vortex\main`). Not a user-configurable input. |
| `PROGRAMDATA` | Optional | Standard Windows variable used to locate the Multi-User Mode store (`%PROGRAMDATA%\vortex`). Not a user-configurable input.                                            |

### read_vortex_db.py -- Options

| Option                 | Description                                                                                                                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--db WHICH`           | Which store to read: `state` (default, follows Multi-User Mode), `metadb`, `per-user`, `shared`, `dev`.                                                                                   |
| `--path DIR`           | Read this LevelDB directory instead of a named store.                                                                                                                                     |
| `--get PATH`           | Print every key at or under PATH as `path = json`. Dotted path, `\.` escapes a literal dot -- the same syntax as Vortex's own `--get`. Falls back to a raw key prefix match for `metadb`. |
| `--keys PATH`          | Print the immediate child segment names under PATH.                                                                                                                                       |
| `--tree PATH`          | Print keys under PATH, collapsed at `--depth` levels.                                                                                                                                     |
| `--depth N`            | Depth for `--tree`, counted from PATH. Default: 1.                                                                                                                                        |
| `--json PATH`          | Rebuild the nested object under PATH and print it as JSON.                                                                                                                                |
| `--hives`              | Print every top-level hive with its key count.                                                                                                                                            |
| `--stats`              | Print store location, file inventory, size, key count and any locked files.                                                                                                               |
| `--games`              | Print discovered games with mod count, active profile and install path.                                                                                                                   |
| `--mods GAME_ID`       | Print installed mods for a game with version, mod type and enable state.                                                                                                                  |
| `--profiles [GAME_ID]` | Print profiles, optionally filtered to one game id.                                                                                                                                       |
| `--loadorder GAME_ID`  | Print the stored load order for the game's last active profile.                                                                                                                           |
| `--no-wal`             | Skip the write-ahead log even when it is readable.                                                                                                                                        |
| `--show-secrets`       | Print confidential values instead of redacting them.                                                                                                                                      |
| `--out FILE`           | Write output to FILE instead of stdout.                                                                                                                                                   |

### read_vortex_db.py -- Output

Plain text on stdout, one record per line, or the file named by `--out`. `--json` emits indented JSON. Lock warnings go to stderr so they never contaminate piped output.

---

## audit_scripts.py

Runs eight audits and reports drift found in any:

1. **Header docstring audit** — compares each script's flags and env-var reads against the flags and env vars documented in its own header (`Usage:` and `Environment variables:` sections). Covers Python scripts (argparse) and Node scripts, whose flags are read from `flags.has('--x')` lookups, `KNOWN_FLAGS` sets and `arg === '--x'` comparisons, and documented under `Run with:` / `Flags:` in the banner comment.
2. **SCRIPTS.md audit** — compares the same code-extracted flags and env vars against the corresponding script section in SCRIPTS.md (`### name — Usage` and `### name — Environment Variables` subsections).
3. **scripts.txt cross-check** — warns when a `*.py` or `*.js` in the repo root is not listed in `scripts.txt`, or when `scripts.txt` references a missing file.
4. **vortex_utils.py exports audit** — detects public functions, and constants that another script imports, defined in `vortex_utils.py` but missing from its module docstring import list.
5. **SCRIPTS.md contents-table audit** — detects public `vortex_utils` names missing from the `### vortex_utils.py -- Contents` table. Separate from audit 4: a name can be correctly exported yet still undocumented for a reader.
6. **Raw log-print audit** — detects `print(f"  [{...}]")` calls in scripts outside `vortex_utils.py` that should use `log_info`/`log_warn`/`log_error` (informational; does not affect exit code).
7. **Non-atomic write audit** — detects plain `open(<managed file>, "w")` writes to `index.js` / `info.json` / `CHANGELOG` outside the atomic helpers (`write_index_js` / `write_*_atomic` / `os.replace`). Blocking. Suppress an intentional non-atomic write with `# noqa: nonatomic-write`.
8. **Mojibake audit** — detects UTF-8 text that a tool re-read as Windows cp1252 and saved again (an em-dash turned into three junk characters) in every script source, `SCRIPTS.md` and `scripts.txt`. Nothing else notices it, because the file is still valid UTF-8. Every hit must decode back to real UTF-8, so a genuine accented letter is not flagged. Blocking. The report lists line numbers and shows the mangled and the correct text as `U+XXXX` code points (the report stays ASCII). `--json` adds a `mojibake_audit` key.

Read-only; never modifies any file. Uses `iter_repo_scripts()` from `vortex_utils` to iterate the canonical script list in `scripts.txt`. Skips the libraries and config files in the `SKIP` set — `vortex_utils.py`, `gui_tray.py`, `extension_parser.js`, and `SCRIPTS.md` — since they expose no CLI flags to compare. They remain listed in `scripts.txt` and documented here.

In the `Usage` subsections above, a flag is only counted as documented when it appears inside a fenced example block or opens its own line. Flags mentioned mid-sentence in prose are ignored, so a line such as "There is deliberately no `--check` flag" does not register `--check` as supported.

### audit_scripts.py — Requirements

No additional packages required (Python stdlib only).

### audit_scripts.py — Usage

```sh
python audit_scripts.py
python audit_scripts.py SCRIPT [SCRIPT ...]
python audit_scripts.py --json
```

Run without arguments to audit all scripts. Pass one or more filenames to audit a subset.
Use `--json` to emit a structured JSON report (for CI pipelines). Exits with code 1 when drift is found in either mode.

The SCRIPTS.md audit also checks for orphan sections — `## script.py` headings in SCRIPTS.md whose file no longer exists on disk.

### audit_scripts.py — Output

Two sections, each with a per-script report listing:

- **Flags in code, missing from header/SCRIPTS.md** — `add_argument('--flag')` calls not documented
- **Flags in header/SCRIPTS.md, not in argparse** — `--flag` patterns in docs that have no matching `add_argument` call
- **Env vars in code, missing from header/SCRIPTS.md** — `os.environ.get('VAR')` / `os.getenv('VAR')` / `get_api_key('VAR')` calls not documented
- **Env vars in header/SCRIPTS.md, not in code** — vars listed in docs that are not read directly (vars consumed inside `vortex_utils` helpers are allowed here)

Exits 0 with `All clear.` or exits 1 with `Drift found. Update headers, SCRIPTS.md, or scripts.txt to match the code.` — non-zero exit allows CI to fail on drift.

---

## gui_tray.py

PySide6-only helper library (not run directly) that makes a single-window GUI tray-resident and single-instance. Imported by `vortex_gui.py` only — never by CLI scripts, so it can depend on PySide6 while `vortex_utils.py` cannot. A copy lives in the Personal repo for its GUIs; keep the two in sync.

- `another_instance_running(key)` — returns `True` if an instance is already listening on the named local server `key`, and signals it to restore its window (so a second launch focuses the existing window instead of starting a second process).
- `listen_for_activation(key, on_activate)` — become the named server; calls `on_activate()` on each ping. Returns the `QLocalServer` (caller must keep a reference).
- `TrayManager(window, *, app_name, settings_org, settings_app, icon=None)` — adds a `QSystemTrayIcon` (Show/Quit menu, click-to-restore) and close-to-tray behavior. Call `on_close(event)` from the window's `closeEvent`: returns `True` to proceed with a real quit, `False` if the window was hidden to the tray. Degrades gracefully (always returns `True`) when no system tray is available. Falls back to a drawn letter-badge icon when `icon` is omitted.

## vortex_gui.py

GUI dashboard for running developer scripts against game and helper extensions. Lists all `game-*` and `helper-*` extensions in a sortable, filterable table with a toolbar of script actions.

A `helper-*` row's Game ID is its folder suffix (e.g. `falloutlondonsetup`), not a `GAME_ID` const — a helper's own `GAME_ID`, when it has one at all, names its companion game, not itself. Its Engine column reads `Helper` (a pseudo-engine bucket, filterable/groupable like any real engine) and it has no Stores or Load Order of its own. Four script actions — Bump Version, Release, Deploy to Vortex and Fetch Nexus Stats — work on a helper row exactly like a game row: those scripts resolve the id against `game-<id>` first, then `helper-<id>`. The other script actions (Port to Template, Setup Test Folder, Patch, Categorize, Generate Description, Fetch Icon, Fetch Cover, Fetch Title, Fetch Banner) look only at `game-*` folders, so on a helper row they report the folder as not found, skip it, or find nothing to do. Two direct (non-script) actions instead refuse a helper row at click time rather than doing something misleading: **Launch in Vortex** (a helper has no Vortex-registered game of its own) and **Open Game Page** (its Game ID is not a Nexus game domain — use **Open Extension Page** for its own mod page instead).

Tray-resident + single-instance via `gui_tray.py`: the close (X) button hides the window to the system tray (a one-time notice explains this), the app keeps running, and re-launching focuses the existing window instead of starting a second. Quit for real from the tray icon's right-click menu. Settings are saved on both hide and quit.

### vortex_gui.py — Requirements

```sh
pip install pyside6
```

### vortex_gui.py — Usage

```sh
python vortex_gui.py
```

No arguments. Launches the window, which loads all extensions automatically.

The per-folder `index.js`/`info.json`/`CHANGELOG.md` parse is cached in `vortex_gui_row_cache.json` at the repo root (gitignored, auto-managed). The cache is keyed by folder name plus those three files' modification times, so unchanged extensions skip the read+regex on later launches — the dominant startup cost. Image existence and Nexus stats are always read live. Delete the file to force a full rebuild; it regenerates on the next refresh.

### vortex_gui.py — Layout

```text
[ Filter: ____________ ]  [Refresh]  [New Game...]  [Group by Engine]  [Flagged Only]  [All Categories v]  [Clear Checks]
[ Bump Version ] [ Release ] [ Deploy to Vortex ] [ Launch in Vortex ] | [ Open Folder ] [ Open in Editor ] [ Open Changelog ]
[ Open Game Page ] [ Open Extension Page ] | [ Port to Template... ] [ Setup Test Folder ] [ Deploy to Dev Vortex ] [ Patch ] [ Categorize ] [ Generate Description ] [ Edit Description ]
[ Analyze Log ] [ Audit Scripts ] | [ Fetch Icon ] [ Fetch Cover ] [ Fetch Title ] [ Fetch Banner ] [ Fetch Nexus Stats ] [ Refresh All Stats ] [ View Images ]
-----------------------------------------------------------------------------------------------------------------------
| [x] | Flag | Icon | Game ID | Name | Ver | Updated | Engine | Stores | End | DL | Pub | Cover | Title | Banner |
| sortable QTableView, multi-select with Ctrl/Shift                                                                |
-----------------------------------------------------------------------------------------------------------------------
| Log pane (live subprocess output)    [Clear Log] [Export Log] [Stop Running] |
```

- `End` — Nexus endorsement count (blank until `Fetch Nexus Stats` is run; sorts numerically).
- `DL` — Nexus unique download count (same). Tooltip shows the last fetch timestamp.
- `Pub` — Nexus published file count.

- **Sort**: click any column header.
- **Filter**: case-insensitive substring match on Game ID, Name, Engine, and Note. Several terms can be given at once, separated by commas (`stalker, nioh, misery`) — a game is shown if it matches **any** of them. Blank terms (a trailing comma, `a,,b`) are ignored.
- **Flagged Only**: checkable button that restricts the table to flagged rows (checked games stay pinned visible). The state persists across sessions.
- **Category dropdown**: multi-select checkbox list; the popup stays open while toggling, and the closed dropdown shows the checked labels (or `All Categories` when none). Items, top to bottom: every engine label detected among the loaded rows (rebuilt on each refresh), then a separator, then the special categories. Checking several engines shows games of **any** of them (OR); `Downloader` and `Load Order` each narrow the result further (AND). `Downloader` — the extension folder bundles any downloader module in the family (`downloader.js`, `bepinexbe_`, `codeberg_`, `fcmodding_`, `gamebanana_`, `moddb_`, `modworkshop_`, or `thunderstore_downloader.js`; checked live on every refresh). The filter asks whether the extension auto-downloads a requirement at all, not which host it comes from. `Load Order` — the extension calls `context.registerLoadOrder` and is not a UE4/5 game (UE4/5 excluded because load order is template-standard there; detected during the `index.js` parse and cached). Combines with the text filter and Flagged Only (AND); checked games stay pinned visible. The checked set persists across sessions.
- **Checkboxes**: click the leftmost `[x]` column to check/uncheck a game, or press **Space** to toggle the checkbox on every selected row (the fast path for bulk-checking). The checkbox in that column's **header** is a master toggle: it checks every game the current filters leave visible, or unchecks them all when they are already checked, so "filter to a set, then act on all of it" takes one click. It is tri-state — a tick when every visible game is checked, a dash when only some are, empty when none are — and it respects the text filter, Flagged Only, and the category dropdown together. Clicking it never sorts the table. Note that unchecking through it drops the pin that kept checked games visible, so rows the filter excludes disappear again. Checked games are always visible regardless of filter text and persist across sessions; checked IDs whose extension folder no longer exists are dropped automatically on refresh. When any games are checked, toolbar actions operate on the checked set instead of the row selection (the context menu is the exception — it always targets the highlighted rows). **Clear Checks** button (enabled only when something is checked) unchecks all. Status bar shows `N checked` when non-zero.
- **Multi-select**: Ctrl/Shift-click rows; used as the action target when no checkboxes are checked.
- **Right-click**: context menu with the same script actions, applied to the highlighted row(s) only — checkboxes are ignored, even when games are checked. Right-clicking a row outside the highlight targets just that row.
- **Double-click**: opens the double-clicked row's `index.js` in the default editor (always just that row, even while checkboxes are active).
- **Status bar**: shows `N games shown | M selected` (plus `K checked` when applicable). While a multi-command run is active (e.g. Port to Template over several games), shows `Running: <script> (current/total)`.
- **Jump to game**: `Ctrl+G` prompts for a game ID (or prefix), clears the filter if the row is hidden, then selects and scrolls to it.
- **Export Log**: button next to **Clear Log**; saves the log pane to a timestamped `.txt` file via a save dialog.
- **Overflow menu**: when the window is too narrow for every toolbar button, the ones that do not fit move into a menu behind the three-bar menu button at the right end of the toolbar.
- **Keyboard shortcuts**: press `F1` for the full list. Shortcuts and the help dialog are generated from one registry in the source (`SHORTCUT_DEFS`), and the toolbar and context menu from another (`ACTION_DEFS`), so the surfaces cannot drift apart.

### vortex_gui.py — Toolbar Actions

| Button               | Script invoked                                                                                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bump Version         | Dialog (`--major`, `--minor` (default), `--patch`, Manual `--version X.Y.Z`, `--open-changelog` default-checked, `--dry-run`), then `python bump_version.py <id> [flags]` |
| Release              | Dialog (`--no-open`, `--dry-run`, `--upload`, `--push-description` (checked by default, always sent with `--force`), plus an `--upload-delay` seconds field for bulk uploads), then `python release_extension.py <ids> [flags]`                                |
| Deploy to Vortex     | Dialog (`--dry-run`, `--force`, `--restart-vortex` default-checked, `--launch-game`), then `python deploy_to_vortex.py [flags] <ids>`                                     |
| Launch in Vortex     | `subprocess.Popen(VortexExe, ...)` — opens Vortex with `--game` for the selected game. Refuses a helper row (no game of its own to launch)                                |
| Open Folder          | `os.startfile(folder)` — no subprocess                                                                                                                                    |
| Open in Editor       | `os.startfile(index.js)` — no subprocess                                                                                                                                  |
| Open Changelog       | `os.startfile(CHANGELOG.md)` — no subprocess                                                                                                                              |
| Open Game Page       | Opens `nexusmods.com/{game_id}` (the game's Nexus domain page) — no subprocess. Skipped for a helper row (its Game ID is not a Nexus game domain)                         |
| Open Extension Page  | Opens `EXTENSION_URL` from `index.js` in the browser — no subprocess                                                                                                      |
| Port to Template...  | Dialog to pick template, then `python port_to_template.py <id> <template>` per game                                                                                       |
| Setup Test Folder    | `python setup_test_folder.py <ids>`                                                                                                                                       |
| Deploy to Dev Vortex | Dialog (`--dry-run`, `--force`), then `python deploy_to_vortex.py --dev [flags] <ids>` — copies into a Vortex dev build's plugins folder. No restart/launch flags        |
| Patch                | `python patch_extensions.py <ids>`                                                                                                                                        |
| Categorize           | Dialog, then `python categorize_games.py [--dry-run] <ids>`                                                                                                               |
| Generate Description | `node generate_notes.js --description <ids>` — rewrites the install-notes and Supported Versions lists in each `DESCRIPTION.bbcode`, scaffolding the page when absent      |
| Edit Description     | Opens the description editor for the first selected game (see Description Editor below); offers `node generate_notes.js --description <id>` first when the game has no `DESCRIPTION.bbcode` |
| Analyze Log          | `python analyze_vortex_log.py --force` (no selection required; opens output file)                                                                                         |
| Audit Scripts        | `python audit_scripts.py` (no selection required)                                                                                                                         |
| Fetch Icon           | `python fetch_exec_icon.py <ids>`                                                                                                                                         |
| Fetch Cover          | `python fetch_cover_art.py <ids>`                                                                                                                                         |
| Fetch Title          | `python fetch_cover_art.py --title <ids>`                                                                                                                                 |
| Fetch Banner         | `python fetch_cover_art.py --banner <ids>`                                                                                                                                |
| Fetch Nexus Stats    | `python fetch_nexus_stats.py <ids>`                                                                                                                                       |
| Refresh All Stats    | `python fetch_nexus_stats.py --force` (no selection required; re-fetches every extension, ignoring selection, checkboxes and cache age, then reloads the table)           |
| View Images          | Opens the cover, title, and banner images in the default viewer — no subprocess                                                                                           |

Most toolbar buttons are disabled when no rows are selected and while a script is running. **Analyze Log** and **Audit Scripts** are always enabled (require no selection). Only one script runs at a time; click **Stop Running** to kill the active process.

### vortex_gui.py — Description Editor

**Edit Description** (`Ctrl+D`) opens one game's `DESCRIPTION.bbcode`, the text of its Nexus mod page, in a dialog.

- **Editor** (left): the raw BBCode. The format buttons above it (**B**, **I**, **U**, **Colour**, **Link**, **Image**, **Bullet**) wrap the selection, in the editor or in the statement box, whichever has focus. Text that `generate_notes.js --description` rewrites is dimmed: the Notes for Mod Authors block and Mod Installation Notes bullets without markup. Edits made there are lost on the next regeneration.
- **Add a statement** (right): type a statement (one per line), pick where it goes and a style, then **Add to Page**. The editor places it and selects the new line; `Ctrl+Z` takes it back. Placement is the same code `carry_page_statements.py` uses, so a statement the page already carries is refused instead of added twice.

| Where        | Lands                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| Opening text | Own paragraph in front of the Supported Versions heading.                                                          |
| Store note   | Bullet in the Supported Versions list, ahead of its "Other versions" line.                                         |
| Warning      | Own paragraph in front of the Mod Installation Notes heading.                                                      |
| Install note | Bullet in the Mod Installation Notes list. A Plain one is made bold, because regeneration drops bullets without markup there. |
| Usage note   | Bullet in the Usage Notes list.                                                                                    |
| Credit       | Bullet in the Credits list (the section is created when absent).                                                   |
| End of page  | Own paragraph in front of the Support the Mod Author block.                                                        |
| Summary note | The `[summary]` line: sent as part of the page summary, never as page text. Styling is dropped.                    |

Styles: Plain, Bold, Note (bold yellow `#ffff00`), Warning (bold red `#ea9999`), Good news (bold green `#00ff00`).

| Button            | What it does                                                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Save (`Ctrl+S`)   | Writes the file.                                                                                                                                                          |
| Save + Regenerate | Saves, runs `node generate_notes.js --description <id>`, then reloads the file.                                                                                           |
| Push to Nexus...  | Dialog (`--dry-run`, `--force`, both unchecked), then saves and runs `python sync_mod_pages.py <id> --push [flags]`. Without `--force` a page never pushed before is held back by the first-push gate when its live text differs. |
| Open Mod Page     | Opens the extension's Nexus page (`EXTENSION_URL` from `index.js`) in the browser, to check a push. Disabled when the extension has no page address.                      |
| Close             | Asks to save unsaved changes.                                                                                                                                             |

Script output appears in the pane at the bottom of the dialog as well as in the main log pane.

### vortex_gui.py — New Game Dialog

Triggered by the **New Game...** button. Fields:

| Field            | Description                                                         |
| ---------------- | ------------------------------------------------------------------- |
| Template         | Combo box populated from all `template-*` folders (prefix stripped) |
| Game             | Free-text game name or numeric Steam App ID                         |
| --force          | Overwrite an existing extension folder                              |
| --no-images      | Skip art downloads                                                  |
| --refresh-images | Re-download all images for an existing extension                    |
| --no-browser     | Skip opening browser tabs                                           |
| --no-startfile   | Skip opening images/index.js in the editor                          |
| --dry-run        | Preview only — no files written                                     |

Runs `python new_extension.py <template> "<game>" [flags]`. On success (without `--dry-run`), the table refreshes automatically to show the new game.

### vortex_gui.py — Output

Script output (stdout + stderr merged) streams live into the log pane at the bottom of the window. The log pane scrolls automatically and holds up to 5000 lines. Runner markers are colorized: `[ERROR ...]` and `[exited with code N]` lines render red, and `[HH:MM:SS] > command` echo lines (timestamped at the moment each queued command starts) render in the accent blue.
