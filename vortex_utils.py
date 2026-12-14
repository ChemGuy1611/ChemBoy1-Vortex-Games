"""
vortex_utils.py

Shared utility functions for Vortex extension developer scripts.
Centralizes common patterns: index.js parsing, name processing,
API key loading, HTTP helpers, PCGamingWiki lookups, egdata.app, gogdb.org,
Steam appinfo (steamcmd.net), and Microsoft Store catalog lookups, and logging.

Usage:
    from vortex_utils import (
        REPO_ROOT, PCGW_API, PCGW_USER_AGENT, NEXUS_USER_AGENT, EGDATA_API, EGDATA_API_KEY_NAME, EGDATA_SEARCH_PATH,
        EGDATA_SEARCH_COUNTRY, EGDATA_REQUEST_INTERVAL, EGDATA_TARPIT_WAIT, EGDATA_TARPIT_RETRIES, EgdataTarpitError,
        TITLE_IMAGES_DIR, BANNER_IMAGES_DIR, LISTS_DIR,
        GUI_FLAGS_PATH, GUI_STATS_PATH,
        GAME_PREFIX, HELPER_PREFIX, TEMPLATE_PREFIX, VORTEX_PLUGINS_DIR, VORTEX_DEV_PLUGINS_DIR, NEW_EXTENSION_VERSION,
        read_index_js, write_index_js,
        extract_game_id, extract_steamapp_id, has_real_steamapp_id,
        extract_game_name, extract_extension_url, extract_file_group_id,
        sanitize_game_name, non_ascii_names, normalize_game_name,
        roman_to_arabic, arabic_to_roman,
        name_lookup_variants, lookup_pcgamingwiki, pcgw_get_json,
        pcgw_title_from_url, pcgw_page_wikitext, parse_pcgw_availability,
        pcgw_epic_is_ubisoft_key, is_ubisoft_extension,
        get_api_key, http_get, http_get_bytes, http_get_json, http_post_json, zip_listing, SEVENZIP,
        nexus_v3_get, nexus_v3_post_json, nexus_v3_patch_json,
        egdata_search_queries, normalize_title_for_match, store_title_matches,
        strip_edition_suffix, is_edition_variant_title,
        fetch_epic_app_id, gogdb_search, fetch_gog_app_id, fetch_xbox_identity,
        STEAMCMD_INFO_API, fetch_steam_appinfo, steam_launch_exes, steam_cloud_saves,
        steam_game_exe, steam_cloud_folder, steam_ue_code_name, describe_steam_cloud_saves,
        STEAM_LAUNCHER_EXE_RE, STEAM_CLOUD_STORE_FOLDERS, STEAM_CODE_NAME_SURE_SOURCES,
        add_to_discovery_ids,
        const_value, is_unset, is_missing, set_or_insert, replace_const_rhs,
        js_string_literal, strip_js_comments, mask_comments_and_strings,
        find_matching_bracket, split_top_level_masked, js_files_in, batch_slice,
        audit_skip_rules, audit_skip_lines, store_id_skip_reason, is_store_id_parked,
        AUDIT_SKIP_STORE_ID, AUDIT_SKIP_FOMOD, AUDIT_SKIP_PRIORITY, AUDIT_SKIP_MODPAGE,
        AUDIT_SKIP_STEAM_APPINFO,
        XXX_PATTERN, is_placeholder_value, is_real_value, find_placeholder_vars,
        const_decl_match, const_array_value,
        find_js_function,
        update_index_header, inject_register_actions,
        find_fn_end, find_fn_body, REGISTER_ACTIONS,
        read_info_json, set_info_mod_id, make_info_json, make_changelog, parse_changelog_latest,
        validate_info_contributes, expected_info_description, expected_info_name, INFO_JSON_SCHEMA_URL,
        bump_semver, prepend_changelog_entry, changelog_has_version_section,
        mutate_index_js, mutate_text_file, detect_eol, patch_text_file,
        read_json, write_json_atomic,
        read_gui_stats, write_gui_stats,
        SEMVER_PATTERN, is_valid_semver,
        list_game_ids, iter_game_folders, iter_steam_image_targets, iter_repo_scripts,
        run_concurrent_batch, report_download_results, retry_failed_downloads,
        dry_prefix, log_dry, print_run_summary, print_count_summary, resize_images_to,
        build_arg_parser, assert_is_game_id, report_node_check,
        node_check, node_check_source, lint_check,
        run_generate_explained, run_generate_explained_batch,
        run_generate_notes, run_generate_notes_batch,
        run_generate_description_batch,
        get_discovery_ids, detect_engine, detect_stores,
        has_downloader_js, has_bepinexbe_downloader_js, has_codeberg_downloader_js,
        has_dropbox_downloader_js,
        has_fcmodding_downloader_js,
        has_gamebanana_downloader_js,
        has_moddb_downloader_js, has_modworkshop_downloader_js,
        has_razedmods_downloader_js,
        has_thunderstore_downloader_js,
        requires_extensions, has_extension_dependency,
        has_ue4ss_load_order_parity,
        top_level_functions, top_level_function_text, bool_toggles, template_shape_diff,
        has_template_shape_parity, has_family_parity,
        ShapeParityFamily, SHAPE_PARITY_FAMILIES,
        UNITY_PARITY_TOGGLE_EXCEPTIONS, UNITY_PARITY_KNOWN_EXCEPTIONS,
        REENGINE_PARITY_KNOWN_EXCEPTIONS, FROSTBITE_PARITY_KNOWN_EXCEPTIONS,
        GODOT_PARITY_KNOWN_EXCEPTIONS,
        is_unreleased_extension,
        validate_index_js, find_registerinstaller_calls,
        log_info, log_error, log_warn,
        find_vortex_exe, safe_windows_dirname,
        safe_rmtree, touch_empty, find_vortex_plugin_folder,
        normalize_target_ids, read_id_list, write_id_list, is_load_order_game,
        is_merge_game, has_mergemods_callback,
        parse_nexus_mod_url, nexus_list_games, nexus_game_id_for_domain, nexus_get_mod,
        nexus_get_mod_files, nexus_get_file_download_link, nexus_download_file,
        nexus_graphql, nexus_get_current_user,
        download_exec_icon, download_cover_art,
        download_title_image, download_banner_image,
        write_text_atomic, open_in_default_app,
        run_script, load_vortex_manifest, load_nexus_gamelist,
        resize_pngs_in_dirs, build_js_symbol_table,
        list_template_names, resolve_template_folder, iter_extension_folders,
        CB1_NEXUS_USER_ID, PACKAGE_EXCLUDES, PCGW_FETCH_INTERVAL,
        classify_pcgw_path, format_pcgw_path, parse_pcgw_data_paths,
        parse_ue_engine_version, get_ue_engine_version,
        verify_epic_app_id, verify_gog_app_id, verify_xbox_identity,
        fetch_xbox_package_formats, xbox_formats_protected, has_any_steamapp_id,
        ensure_vortex_api_name, extract_extension_name, extract_index_header,
        extension_display_name, extension_prefix, resolve_extension_folder,
        iter_helper_folders, list_helper_ids, is_multi_game_extension,
        IGNORE_DOC_STEMS, ignore_doc_glob_calls, add_planned_improvement, open_planned_improvements,
        split_planned_bullets, move_planned_to_version, add_changelog_note,
        NEVER_UPLOAD_GAMES, NEVER_UPLOAD_LIST, DEPRECATED_GAMES, DEPRECATED_LIST, releasable_game_ids, fetch_vortex_extensions_feed,
        is_valid_nexus_game_id, git_show_text,
        changelog_entry_is_empty, unreleased_intermediate_sections,
        SVG_PATH_COMMAND_RE, SVG_PATH_NUMBER_RE,
    )
"""

import argparse
import functools
import html
import json
import os
import platform
import re
import shutil
import ssl
import struct
import subprocess
import sys
import tempfile
import time
import unicodedata
import urllib.error
import urllib.request
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import NamedTuple

try:
    import certifi as _certifi
    _SSL_CTX_NEXUS = ssl.create_default_context(cafile=_certifi.where())
except ImportError:
    _SSL_CTX_NEXUS = ssl.create_default_context()

REPO_ROOT = os.path.dirname(os.path.abspath(__file__))

PCGW_API    = "https://www.pcgamingwiki.com/w/api.php"
# egdata's versioned API. Every request needs a key (env var EGDATA_API_KEY, sent
# as X-API-Key; keys come from https://devs.egdata.app). Replies wrap their payload
# as {"data": ..., "meta": ...}. Limits: 120 requests/minute (search has its own
# 120/minute bucket) and 100,000 per month. The unversioned routes it replaces
# (/search/v2/search, /offers/{id}/items) answered keyless but were marked
# deprecated in December 2026.
EGDATA_API  = "https://api.egdata.app/v1"
EGDATA_API_KEY_NAME = "EGDATA_API_KEY"
# Search is a GET with a query string: "title", "offerType", "limit", "country".
EGDATA_SEARCH_PATH = "/search"
EGDATA_SEARCH_COUNTRY = "US"

# PCGamingWiki requires a descriptive User-Agent with contact information and
# rejects generic library defaults with HTTP 403. Sent on every PCGW request via
# pcgw_get_json(). Their published rate limit is 30 requests/minute; exceeding it
# returns HTTP 429 and blocks the IP for 60 seconds.
PCGW_USER_AGENT = (
    "ChemBoy1-Vortex-Games/1.0 "
    "(https://github.com/ChemGuy1611/ChemBoy1-Vortex-Games) python-urllib"
)

# The Nexus Mods API asks every client to identify itself with an application
# name, version, and system information so traffic can be attributed and
# problems debugged (their example: "NexusApiClient/0.7.3 (Windows_NT 10.0.17134;
# x64) Node/8.9.3"). Sent on every v1 and v3 request. Unlike PCGamingWiki, Nexus
# does not reject generic agents -- this is a good-citizen requirement, not a
# hard gate.
NEXUS_USER_AGENT = (
    f"ChemBoy1-Vortex-Games/1.0 "
    f"(https://github.com/ChemGuy1611/ChemBoy1-Vortex-Games; {platform.system()} "
    f"{platform.release()}; {platform.machine()}) python-urllib/{platform.python_version()}"
)

TITLE_IMAGES_DIR  = os.path.join(REPO_ROOT, "resources", "title-images")
BANNER_IMAGES_DIR = os.path.join(REPO_ROOT, "resources", "banner-images")
LISTS_DIR         = os.path.join(REPO_ROOT, "resources", "lists")

# Title-image logo composite: logo is scaled to this fraction of the image
# width (upscaled if the native logo is smaller), capped at the height fraction.
TITLE_LOGO_WIDTH_FRAC  = 0.50
TITLE_LOGO_HEIGHT_FRAC = 0.40

GUI_FLAGS_PATH = os.path.join(REPO_ROOT, "vortex_gui_flags.json")
GUI_STATS_PATH = os.path.join(REPO_ROOT, "vortex_gui_nexus_stats.json")

GAME_PREFIX     = "game-"
TEMPLATE_PREFIX = "template-"
HELPER_PREFIX   = "helper-"

# Starting version stamped into every newly created extension: info.json, the
# CHANGELOG.md entry, the index.js header, and the version .txt filename.
NEW_EXTENSION_VERSION = "1.0.0"

# Games that are versioned and changelogged like published ones but never uploaded to Nexus:
# permanent test beds (subnautica2 for UE4-5, warhammer40kdarktide for everything else) and
# CB1's personal-use parallels of games NexusMods supports itself. The hand-maintained list
# file is the source of truth; this set is read from it once at import. A missing file
# raises here rather than silently disabling every never-upload guard.
NEVER_UPLOAD_LIST = os.path.join(LISTS_DIR, "games-never-upload.txt")
with open(NEVER_UPLOAD_LIST, encoding="utf-8") as _never_upload_fh:
    NEVER_UPLOAD_GAMES = frozenset(line.strip() for line in _never_upload_fh if line.strip())
del _never_upload_fh
# Retired extensions: frozen in the repo, never updated or released again. Same pattern as
# the never-upload set: the hand-maintained list file is the source of truth, read once at
# import, and a missing file raises.
DEPRECATED_LIST = os.path.join(LISTS_DIR, "games-deprecated.txt")
with open(DEPRECATED_LIST, encoding="utf-8") as _deprecated_fh:
    DEPRECATED_GAMES = frozenset(line.strip() for line in _deprecated_fh if line.strip())
del _deprecated_fh

SEVENZIP = os.environ.get("SEVENZIP_PATH", r"C:\Program Files\7-Zip\7z.exe")

def _default_vortex_plugins_dir():
    """The installed Vortex's plugins folder: %ProgramData% in Multi-User Mode, else %APPDATA%."""
    # shortcut: goes by which folder exists, so a leftover %ProgramData% folder wins after Multi-User
    # Mode is turned off. Set VORTEX_PLUGINS_DIR then, or read user.multiUser as read_vortex_db.py does.
    shared = os.path.join(os.environ.get("ProgramData", ""), "vortex", "plugins")
    if os.path.isdir(shared):
        return shared
    return os.path.join(os.environ.get("APPDATA", ""), "Vortex", "plugins")


VORTEX_PLUGINS_DIR = os.environ.get("VORTEX_PLUGINS_DIR") or _default_vortex_plugins_dir()
# User-extensions folder of a Vortex dev build run from source: the dev app is named
# "@vortex/main", so its userData is %APPDATA%\@vortex\main, isolated from the
# installed app's plugins folder.
VORTEX_DEV_PLUGINS_DIR = os.environ.get(
    "VORTEX_DEV_PLUGINS_DIR",
    os.path.join(os.environ.get("APPDATA", ""), "@vortex", "main", "plugins"),
)


# == Logging helpers ===========================================================

def log_info(game_id, msg):
    """Print an info message with standard [game_id] prefix."""
    print(f"  [{game_id}] {msg}")


def log_error(game_id, msg):
    """Print an error message with standard [game_id] prefix."""
    print(f"  [{game_id}] ERROR - {msg}")


def log_warn(game_id, msg):
    """Print a warning message with standard [game_id] prefix."""
    print(f"  [{game_id}] WARNING - {msg}")


def log_dry(msg):
    """Print a dry-run message without a game_id prefix."""
    print(f"[DRY RUN] {msg}")


# == HTTP helpers ==============================================================

_HTTP_TIMEOUT = 15  # seconds for all urllib urlopen calls
_RETRY_DELAYS = (2, 4)  # seconds between attempts (2 retries after initial try)


def _is_retryable(exc):
    """Return True for transient HTTP errors worth retrying (429, 5xx, network)."""
    if isinstance(exc, urllib.error.HTTPError):
        return exc.code == 429 or exc.code >= 500
    if isinstance(exc, urllib.error.URLError):
        return True
    return False


def _execute_with_retry(fn, *, respect_retry_after=False):
    """Call fn(), retrying on transient failures with exponential back-off.

    If respect_retry_after=True and fn raises HTTPError 429 with a Retry-After
    header, that delay is honored on top of the base back-off delay."""
    last_exc = None
    for attempt, delay in enumerate([0] + list(_RETRY_DELAYS)):
        if attempt:
            time.sleep(delay)
        try:
            return fn()
        except Exception as exc:
            if not _is_retryable(exc):
                raise
            if (respect_retry_after
                    and isinstance(exc, urllib.error.HTTPError)
                    and exc.code == 429
                    and attempt < len(_RETRY_DELAYS)):
                try:
                    ra = int(exc.headers.get("Retry-After") or "0")
                    if ra > delay:
                        time.sleep(ra - delay)
                except (ValueError, TypeError):
                    pass
            last_exc = exc
    raise last_exc


def http_get(url, headers=None):
    """Fetch a URL and return the response body as a UTF-8 string.
    Retries up to 2 times on 429 / 5xx / network errors (2 s, 4 s delays)."""
    def _do():
        req = urllib.request.Request(
            url, headers={"User-Agent": "Mozilla/5.0", **(headers or {})}
        )
        with urllib.request.urlopen(req, timeout=_HTTP_TIMEOUT) as resp:
            return resp.read().decode("utf-8")
    return _execute_with_retry(_do)


def http_get_bytes(url, headers=None):
    """Fetch a URL and return the response body as raw bytes.
    Retries up to 2 times on 429 / 5xx / network errors (2 s, 4 s delays)."""
    def _do():
        req = urllib.request.Request(
            url, headers={"User-Agent": "Mozilla/5.0", **(headers or {})}
        )
        with urllib.request.urlopen(req, timeout=_HTTP_TIMEOUT) as resp:
            return resp.read()
    return _execute_with_retry(_do)


def http_post_json(url, data, headers=None):
    """POST a JSON-serializable dict to a URL and return the parsed JSON response.
    Retries up to 2 times on 429 / 5xx / network errors (2 s, 4 s delays)."""
    def _do():
        payload = json.dumps(data).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=payload,
            headers={
                "User-Agent": "Mozilla/5.0",
                "Content-Type": "application/json",
                **(headers or {}),
            },
        )
        with urllib.request.urlopen(req, timeout=_HTTP_TIMEOUT) as resp:
            return json.loads(resp.read().decode("utf-8"))
    return _execute_with_retry(_do)


def http_get_json(url, headers=None):
    """Fetch a URL and return the parsed JSON response body.
    Retries up to 2 times on 429 / 5xx / network errors (2 s, 4 s delays)."""
    return json.loads(http_get(url, headers))


_ZIP_EOCD = bytes([0x50, 0x4B, 5, 6])  # end of central directory record
_ZIP_CEN = bytes([0x50, 0x4B, 1, 2])  # central directory file header
_ZIP_TAIL_BYTES = 70000  # EOCD sits in the last 22 bytes + up to 64 KB of comment


def zip_listing(url):
    """Entry names of a remote zip, read from its central directory with two range requests.
    Returns None when the URL does not serve a plain zip (zip64, or another format)."""
    tail = http_get_bytes(url, {"Range": f"bytes=-{_ZIP_TAIL_BYTES}"})
    i = tail.rfind(_ZIP_EOCD)
    if i < 0 or len(tail) < i + 20:
        return None  # no end record, or one cut short (not a zip, or a truncated one)
    cd_size, cd_offset = struct.unpack("<II", tail[i + 12 : i + 20])
    if cd_offset == 0xFFFFFFFF:
        return None  # zip64
    cd = http_get_bytes(url, {"Range": f"bytes={cd_offset}-{cd_offset + cd_size - 1}"})
    names, p = [], 0
    while cd[p : p + 4] == _ZIP_CEN and p + 46 <= len(cd):
        name_len, extra_len, comment_len = struct.unpack("<HHH", cd[p + 28 : p + 34])
        names.append(cd[p + 46 : p + 46 + name_len].decode("utf-8", "replace"))
        p += 46 + name_len + extra_len + comment_len
    return names


# == API key loading ===========================================================

_API_KEY_MISMATCH_WARNED = set()


def get_api_key(key_name):
    """Load an API key by name from environment variables with Windows registry
    fallback. Checks os.environ first, then HKCU\\Environment, then
    HKLM\\...\\Environment. Returns the key string or None.

    When the environment and HKCU both hold the key and the values differ, the
    environment value is still returned, but a one-time warning naming the key
    (never its value) goes to stderr: a key rotated in the registry stays stale
    in every process started from an Explorer that has not reloaded, which shows
    up as HTTP 401 from an API while the registry holds a working key."""
    env_key = os.environ.get(key_name)
    user_key = None
    try:
        from winreg import OpenKey, QueryValueEx, HKEY_CURRENT_USER
        with OpenKey(HKEY_CURRENT_USER, "Environment") as reg_key:
            user_key, _ = QueryValueEx(reg_key, key_name)
    except Exception:
        pass
    if env_key:
        if user_key and user_key != env_key and key_name not in _API_KEY_MISMATCH_WARNED:
            _API_KEY_MISMATCH_WARNED.add(key_name)
            print(f"WARNING: {key_name} in this process environment differs from the "
                  f"HKCU registry value; using the environment value. If API calls "
                  f"fail with 401, the environment copy is stale: reload it (Edit "
                  f"environment variables for your account -> OK, then restart the "
                  f"terminal or editor).", file=sys.stderr)
        return env_key
    if user_key:
        return user_key
    try:
        from winreg import OpenKey, QueryValueEx, HKEY_LOCAL_MACHINE
        with OpenKey(HKEY_LOCAL_MACHINE, r"SYSTEM\CurrentControlSet\Control\Session Manager\Environment") as reg_key:
            key, _ = QueryValueEx(reg_key, key_name)
        if key:
            return key
    except Exception:
        pass
    return None


# == index.js extraction =======================================================

def read_index_js(folder):
    """Read index.js from a game extension folder. Returns src string or None."""
    path = os.path.join(folder, "index.js")
    if not os.path.isfile(path):
        return None
    with open(path, encoding="utf-8") as f:
        return f.read()


def write_index_js(folder, src):
    """Write src to index.js in a game extension folder (atomic via tmp + os.replace).

    newline="\n" keeps the repo's declared line endings (.editorconfig end_of_line = lf,
    .gitattributes eol=lf); a bare open(..., "w") would rewrite every \n as CRLF on
    Windows. Endings already present in src are passed through untouched."""
    dst = os.path.join(folder, "index.js")
    tmp = dst + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        f.write(src)
    os.replace(tmp, dst)


def extract_game_id(src):
    """Extract GAME_ID value from index.js source."""
    m = re.search(r"(?:const|let)\s+GAME_ID\s*=\s*['\"]([^'\"]+)['\"]", src)
    return m.group(1) if m else None


def extract_steamapp_id(src):
    """Extract STEAMAPP_ID value from index.js source. Returns None if not found or null."""
    m = re.search(r"(?:const|let)\s+STEAMAPP_ID\s*=\s*['\"]?(\d+)['\"]?\s*;?", src)
    return m.group(1) if m else None


def has_real_steamapp_id(src):
    """Return True if STEAMAPP_ID is a real numeric value (not null or a placeholder)."""
    if const_value(src, "STEAMAPP_ID") == "null":
        return False
    return bool(extract_steamapp_id(src))


def has_any_steamapp_id(src):
    """Return True if any STEAMAPP_ID-family const (bare or suffixed) has a real
    numeric value.

    Multi-game extensions (is_multi_game_extension) give each registerGame call its
    own per-variant id instead of a shared bare STEAMAPP_ID - e.g.
    ninjagaidenmastercollection's STEAMAPP_ID1/2/3, doom3's STEAMAPP_ID + STEAMAPP_ID_BFG.
    has_real_steamapp_id only checks the bare name, so it false-flags these games as
    having no Steam release. Use this instead when a single-game bare id isn't
    guaranteed, e.g. for the games-no-steamappid.txt flag list.
    """
    return bool(re.search(r"(?:const|let)\s+STEAMAPP_ID\w*\s*=\s*['\"]?(\d+)['\"]?", src))


def extract_game_name(src):
    """Extract the game name from index.js source.
    Tries GAME_NAME constant first, then quoted 'name': in spec,
    then name: following id: GAME_ID in the context.registerGame call."""
    m = re.search(r"const\s+GAME_NAME\s*=\s*(['\"])(.*?)\1", src)
    if m:
        return m.group(2)
    m = re.search(r'"name":\s*(["\'])(.+?)\1', src)
    if m:
        return m.group(2)
    m = re.search(r'\bid\s*:\s*GAME_ID\b.+?\bname\s*:\s*(["\'])(.+?)\1', src, re.DOTALL)
    return m.group(2) if m else None


def extract_extension_name(src):
    """Extract the EXTENSION_NAME value from index.js source, or None if absent.

    helper-* extensions carry this instead of (or alongside) GAME_NAME -- a
    helper's GAME_NAME, when present, names its companion game, not the
    extension itself, so this is the right display-name source for a helper
    row/folder rather than extract_game_name()."""
    m = re.search(r"const\s+EXTENSION_NAME\s*=\s*(['\"])(.*?)\1", src)
    return m.group(2) if m else None


def extract_extension_url(src):
    """Return the EXTENSION_URL value from index.js source, or None if unset/XXX/non-Nexus."""
    m = re.search(r'const\s+EXTENSION_URL\s*=\s*["\'\`](.+?)["\'\`]', src)
    if not m:
        return None
    val = m.group(1)
    return val if "nexusmods.com" in val else None


def extract_file_group_id(src):
    """Return the FILE_GROUP_ID integer from index.js source, or None if unset/non-numeric.

    Optional escape hatch: when a mod's v3 file-update-groups list endpoint 404s
    (files uploaded via the web/v1 flow are not registered in the v3 list), this
    constant lets the uploader POST directly to /v3/mod-files/{id}/versions.
    """
    m = re.search(r'const\s+FILE_GROUP_ID\s*=\s*(\d+)\b', src)
    return int(m.group(1)) if m else None


# Typographic punctuation folded to its ASCII look-alike before the ASCII pass drops the rest.
_ASCII_PUNCTUATION = {
    "‘": "'", "’": "'", "“": '"', "”": '"',
    "–": "-", "—": "-", "…": "...",
}


def sanitize_game_name(name):
    """Return a game name as plain ASCII with normalized whitespace.

    Extension names (GAME_NAME, info.json name/description, contributes names) must never
    carry non-ASCII characters. Trademark/copyright symbols are dropped, typographic
    quotes and dashes become their ASCII forms, accented letters lose the accent
    ("Pokemon", "Okami"), and anything left (emoji and the like) is dropped."""
    name = re.sub(r'[®™©]', '', name)
    for fancy, plain in _ASCII_PUNCTUATION.items():
        name = name.replace(fancy, plain)
    name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode("ascii")
    return ' '.join(name.split())


def non_ascii_names(info, index_src=None):
    """Return a message per extension name that carries non-ASCII characters (must be none).

    Checks info.json "name", "description" and every "contributes.games" "name", and, when
    index_src is given, every GAME_NAME* string constant in index.js. Values are shown with
    ascii() so the report itself stays ASCII. Used by release_extension.py, which refuses to
    package an extension with any hit; sanitize_game_name() is the fix."""
    problems = []
    for key in ("name", "description"):
        value = info.get(key)
        if isinstance(value, str) and not value.isascii():
            problems.append(f'info.json "{key}" has non-ASCII characters: {ascii(value)}')
    contrib = info.get("contributes")
    games = contrib.get("games") if isinstance(contrib, dict) else None
    if isinstance(games, dict):
        for key, game in games.items():
            name = game.get("name") if isinstance(game, dict) else None
            if isinstance(name, str) and not name.isascii():
                problems.append(f'info.json "contributes.games.{key}" "name" has non-ASCII characters: {ascii(name)}')
    if index_src:
        for m in re.finditer(r'^[ \t]*(?:const|let)[ \t]+([A-Z0-9_]*GAME_NAME[A-Z0-9_]*)[ \t]*=[ \t]*(["\'`])(.*?)\2',
                             index_src, re.MULTILINE):
            if not m.group(3).isascii():
                problems.append(f"index.js {m.group(1)} has non-ASCII characters: {ascii(m.group(3))}")
    return problems


def normalize_game_name(s):
    """Lowercase + normalize punctuation for fuzzy title comparison.
    Strips right-quotes, colons, ' - ' separators, underscores, extra whitespace, and normalizes 40,000 -> 40K."""
    return (s.replace('40,000', '40K')
             .lower()
             .replace('\u2019', "'")
             .replace(':', '')
             .replace('_', ' ')
             .replace(' - ', ' ')
             .replace('  ', ' ')
             .strip())


# == Name processing ===========================================================

_ROMAN = [
    (r'\bXII\b', '12'), (r'\bVIII\b', '8'), (r'\bVII\b', '7'), (r'\bVI\b', '6'),
    (r'\bIX\b', '9'), (r'\bIV\b', '4'), (r'\bXI\b', '11'),
    (r'\bIII\b', '3'), (r'\bII\b', '2'), (r'\bX\b', '10'),
    (r'\bV\b', '5'),
]

_ARABIC_TO_ROMAN = [
    ('12', 'XII'), ('11', 'XI'), ('10', 'X'), ('9', 'IX'), ('8', 'VIII'),
    ('7', 'VII'), ('6', 'VI'), ('5', 'V'), ('4', 'IV'),
    ('3', 'III'), ('2', 'II'),
]

_EDITION_SUFFIXES = [
    ' Gold Edition', ' GOTY Edition', ' Game of the Year Edition',
    ' Definitive Edition', ' Complete Edition', ' Deluxe Edition',
    ' Ultimate Edition', ' Anniversary Edition', ' Remastered Edition',
    ' Edition REMASTERED', ' REMASTERED', ' Remastered',
    ' Gold', ' Plus Edition',
]

# Franchise/author prefixes that storefronts keep but Nexus Mods and
# PCGamingWiki often drop ("Tom Clancy's Ghost Recon Wildlands" is listed on
# Nexus as "Ghost Recon Wildlands"). Deliberately an explicit list rather than a
# possessive regex, which would maul titles whose first word is possessive
# ("Assassin's Creed" -> "Creed", "Baldur's Gate" -> "Gate").
_TITLE_PREFIXES = [
    "Tom Clancy's ",
    # Uncomment as each is confirmed against the Nexus game list:
    # "Sid Meier's ", "Disney's ", "Marvel's ",
    # "Peter Jackson's ", "Clive Barker's ", "American McGee's ",
    # "Tony Hawk's ", "Will Wright's ", "John Romero's ",
]


def roman_to_arabic(name):
    """Convert standalone Roman numeral words in a game title to Arabic digits."""
    for pattern, replacement in _ROMAN:
        name = re.sub(pattern, replacement, name)
    return name


def arabic_to_roman(name):
    """Convert standalone Arabic digit words in a game title to Roman numerals."""
    for arabic, roman in _ARABIC_TO_ROMAN:
        name = re.sub(rf'\b{arabic}\b', roman, name)
    return name


def name_lookup_variants(game_name):
    """
    Return a list of name strings to try for a direct title lookup (PCGamingWiki,
    Nexus Mods game list). Includes the original, title-cased (for all-caps names),
    roman<->arabic numeral alternates, edition-suffix-stripped variants of all the
    above, and finally the same set with a franchise prefix removed
    ("Tom Clancy's Ghost Recon Wildlands" -> "Ghost Recon Wildlands").

    Order is significant: the original name comes first and the loosest variants
    last, so callers that return the first hit prefer an exact match. Prefix
    stripping matches case-insensitively, since the title-cased variant renders
    the possessive as "Tom Clancy'S ".
    """
    candidates = [game_name]

    # Title-case variant: covers all-caps names ("FINAL FANTASY TACTICS") and
    # names with lowercase prepositions ("Escape from Duckov" -> "Escape From Duckov")
    titled = game_name.title()
    if titled != game_name:
        candidates.append(titled)

    # Arabic <-> Roman numeral alternates
    extra = []
    for c in candidates:
        r2a = roman_to_arabic(c)
        if r2a != c:
            extra.append(r2a)
        a2r = arabic_to_roman(c)
        if a2r != c:
            extra.append(a2r)
    candidates.extend(extra)

    # Edition-suffix-stripped variants
    stripped = []
    for c in candidates:
        for suffix in _EDITION_SUFFIXES:
            if c.endswith(suffix):
                stripped.append(c[: -len(suffix)].rstrip())
                break
    candidates.extend(stripped)

    # Franchise-prefix-stripped variants, appended last so they act as a fallback
    deprefixed = []
    for c in candidates:
        for prefix in _TITLE_PREFIXES:
            if c.lower().startswith(prefix.lower()):
                deprefixed.append(c[len(prefix):].lstrip())
                break
    candidates.extend(deprefixed)

    # Parenthetical-disambiguator-stripped variants ("God of War (2018)" -> "God
    # of War", "Wolfenstein (2009)" -> "Wolfenstein"). Extensions add these to
    # tell re-releases apart; no store listing carries them. Appended last, so a
    # game whose real title contains parentheses still tries the full form first.
    deparenthesized = []
    for c in candidates:
        bare = re.sub(r"\s*\([^)]*\)", " ", c)
        bare = re.sub(r"\s+", " ", bare).strip()
        if bare and bare != c:
            deparenthesized.append(bare)
    candidates.extend(deparenthesized)

    # Deduplicate while preserving order
    seen = set()
    result = []
    for c in candidates:
        if c not in seen:
            seen.add(c)
            result.append(c)
    return result


# == PCGamingWiki lookup =======================================================

def pcgw_get_json(url):
    """Fetch a PCGamingWiki api.php URL and return the parsed JSON response.

    Identical to http_get_json() except that it sends PCGW_USER_AGENT, which the
    site requires. Use this for every PCGamingWiki request rather than calling
    http_get()/http_get_json() directly."""
    return http_get_json(url, headers={"User-Agent": PCGW_USER_AGENT})


_pcgw_cache = {}

def lookup_pcgamingwiki(game_name, debug=False):
    """
    Return (page_url, page_title) for the game, or (None, None).
    Results are cached per game_name for the session.
    Stage 1: direct title lookup with redirect following for exact matches.
    Stage 2: title search fallback for disambiguation suffixes like "Keeper (video game)".

    Set debug=True to print raw search results and match status.
    """
    if game_name in _pcgw_cache and not debug:
        return _pcgw_cache[game_name]

    name_variants = name_lookup_variants(game_name)

    try:
        # Stage 1: direct title lookup (handles exact matches and redirects)
        for variant in name_variants:
            time.sleep(0.2)
            url = (
                f"{PCGW_API}?action=query&titles={urllib.parse.quote(variant)}"
                "&redirects=1&format=json"
            )
            data = pcgw_get_json(url)
            pages = data.get("query", {}).get("pages", {})
            for page_id, page in pages.items():
                if page_id != "-1" and "missing" not in page:
                    title = page["title"]
                    if debug:
                        print(f"    [debug] direct lookup: {repr(variant)} -> {repr(title)}")
                    slug = urllib.parse.quote(title.replace(" ", "_"))
                    page_url = f"https://www.pcgamingwiki.com/wiki/{slug}"
                    _pcgw_cache[game_name] = (page_url, title)
                    return page_url, title

        # Stage 2: title search fallback for disambiguation suffixes
        time.sleep(0.2)
        url = (
            f"{PCGW_API}?action=query&list=search&srsearch={urllib.parse.quote(game_name)}"
            "&srwhat=title&format=json&srlimit=20"
        )
        data = pcgw_get_json(url)
        results = data.get("query", {}).get("search", [])
        name_variants_norm = {normalize_game_name(v) for v in name_variants}

        if debug:
            print(f"    [debug] search fallback: {repr(game_name)} variants={name_variants_norm}")
            for result in results:
                t = normalize_game_name(result["title"])
                match = any(t.startswith(v + " (") for v in name_variants_norm)
                print(f"    [debug]   result: {repr(result['title'])}  match={match}")

        title = None
        for result in results:
            t = normalize_game_name(result["title"])
            if t in name_variants_norm or any(t.startswith(v + " (") for v in name_variants_norm):
                title = result["title"]
                break

        if not title:
            _pcgw_cache[game_name] = (None, None)
            return None, None

        # Fetch wikitext to check for redirect on disambiguation-matched pages
        time.sleep(0.2)
        wt_url = (
            f"{PCGW_API}?action=parse&page={urllib.parse.quote(title)}"
            "&prop=wikitext&format=json"
        )
        wt_data = pcgw_get_json(wt_url)
        wikitext = wt_data.get("parse", {}).get("wikitext", {}).get("*", "")
        redirect = re.search(r'#REDIRECT\s*\[\[(.+?)\]\]', wikitext)
        if redirect:
            title = redirect.group(1)

        slug = urllib.parse.quote(title.replace(" ", "_"))
        page_url = f"https://www.pcgamingwiki.com/wiki/{slug}"
        _pcgw_cache[game_name] = (page_url, title)
        return page_url, title

    except Exception as e:
        if debug:
            print(f"    [debug] PCGamingWiki lookup error: {e}")
        _pcgw_cache[game_name] = (None, None)
        return None, None


# == PCGamingWiki store availability ===========================================

# Template:Availability/row names the store in its first argument. Long display
# names and short aliases are both in use (Epic Games Store / EGS / Epic,
# Microsoft Store / MS Store). The second argument is the store's own id: a GOG or
# Epic slug, or a Microsoft Store product id.
_PCGW_AVAILABILITY_STORES = {
    "gog":  r"GOG\.com|GOG",
    "epic": r"Epic Games Store(?: subpage)?|EGS|Epic",
    "xbox": r"Microsoft Store|MS Store",
}


def pcgw_title_from_url(url_value):
    """Return the PCGamingWiki page title for a PCGAMINGWIKI_URL const value, or None.
    Accepts the raw (still quoted) RHS from const_value()."""
    m = re.search(r'pcgamingwiki\.com/wiki/([^"\'?#\s]+)', url_value or "")
    return urllib.parse.unquote(m.group(1)).replace("_", " ") if m else None


# PCGamingWiki asks for at most 30 requests/minute; callers that fetch one page per
# extension sleep this long between pages.
PCGW_FETCH_INTERVAL = 2.1


def pcgw_page_wikitext(page_title):
    """Return the wikitext of a PCGamingWiki page, following one #REDIRECT.
    Raises on network or parse failure; callers decide whether that is fatal."""
    wikitext = ""
    for _ in range(2):
        data = pcgw_get_json(
            f"{PCGW_API}?action=parse&page={urllib.parse.quote(page_title)}"
            "&prop=wikitext&format=json"
        )
        wikitext = data.get("parse", {}).get("wikitext", {}).get("*", "")
        m = re.match(r'\s*#REDIRECT\s*\[\[(.+?)\]\]', wikitext, re.IGNORECASE)
        if not m:
            break
        page_title = m.group(1).strip()
    return wikitext


def parse_pcgw_availability(wikitext):
    """Return {'gog': ..., 'epic': ..., 'xbox': ...}: the store id each Availability row
    lists in PCGamingWiki wikitext, or None when the page has no row for that store.

    The values are slugs / product ids, not the extension constants: GOG and Epic give a
    store-page slug (not the numeric GOGAPP_ID / catalog id), Microsoft Store gives the
    product id fetch_xbox_identity() takes. A row with an empty id reads as absent."""
    found = {}
    for store, names in _PCGW_AVAILABILITY_STORES.items():
        m = re.search(
            rf'\{{\{{Availability/row\|\s*(?:{names})\s*\|\s*([^|{{}}\n]+?)\s*\|',
            wikitext or "", re.IGNORECASE,
        )
        found[store] = m.group(1).strip() if m else None
    return found


def pcgw_epic_is_ubisoft_key(wikitext):
    """Return True when PCGamingWiki's Epic Games Store row shows the Epic copy is only a
    Ubisoft Connect key.

    Most Ubisoft games sold on Epic install and run through the Ubisoft launcher, so an
    EPICAPP_ID never applies to them. PCGW records this in the row's DRM column, which
    then names only Ubisoft ("Uplay" / "Ubisoft Connect"). Some Ubisoft releases also run
    through Epic (Anno 117 Pax Romana: "Epic Games Store, Uplay") and keep their Epic id,
    so the DRM column must name Ubisoft and not Epic. No Epic row -> False."""
    m = re.search(
        rf'\{{\{{Availability/row\|\s*(?:{_PCGW_AVAILABILITY_STORES["epic"]})\s*\|[^|\n]*\|([^|\n]*)\|',
        wikitext or "", re.IGNORECASE,
    )
    if not m:
        return False
    drm = m.group(1)
    return bool(re.search(r"uplay|ubisoft", drm, re.IGNORECASE)) and not re.search(r"epic", drm, re.IGNORECASE)


def is_ubisoft_extension(src):
    """Return True if an extension's index.js declares UPLAYAPP_ID, with any value but null.

    Only Ubisoft games (and the anvilengine / farcry / snowdropengine templates) carry the
    const, so its declaration is the extension-side signal that a game is Ubisoft's -
    used where no PCGamingWiki page is at hand to run pcgw_epic_is_ubisoft_key()."""
    value = const_value(src, "UPLAYAPP_ID")
    return value is not None and value != "null"


# == PCGamingWiki save/config path parsing =====================================

_PCGW_BASE_DISPLAY = {
    "DOCUMENTS":      r"%USERPROFILE%\Documents",
    "LOCALAPPDATA":   "%LOCALAPPDATA%",
    "ROAMINGAPPDATA": "%APPDATA%",
    "LOCALLOW":       r"%USERPROFILE%\AppData\LocalLow",
    "SAVED_GAMES":    r"%USERPROFILE%\Saved Games",
    "USER_HOME":      "%USERPROFILE%",
    "GAME_FOLDER":    "<game install folder>",
}


def classify_pcgw_path(path_str):
    """Classify one PCGamingWiki Windows save/config path string (the wikitext value out of a
    {{Game data/config|Windows|...}} or {{Game data/saves|Windows|...}} row) into a known Vortex
    base folder + remaining path segments.

    Recognizes the {{p|userprofile}}, {{p|localappdata}}, {{p|appdata}}, and {{p|game}} path
    tokens (per resources/PCGAMINGWIKI_API.md). Returns base 'UNSUPPORTED' for anything else -
    {{p|steam}} (Steam Cloud userdata) and {{p|hkcu}} (registry) point at locations this can't
    resolve from string parsing alone (need a Steam library scan / registry read), and a path
    with no recognized {{p|...}} token at all is equally unparseable.

    Returns {'base': KEY, 'segments': [...], 'raw': path_str}, or None if path_str is empty."""
    if not path_str:
        return None
    m = re.match(r"^\{\{p\|([a-z]+)\}\}\s*(.*)$", path_str.strip(), re.IGNORECASE)
    if not m:
        return {"base": "UNSUPPORTED", "segments": [], "raw": path_str}
    token = m.group(1).lower()
    rest = m.group(2)
    segments = [s.strip() for s in re.split(r"[\\/]+", rest) if s.strip()]

    if token == "localappdata":
        if segments and segments[0].lower() == "locallow":
            return {"base": "LOCALLOW", "segments": segments[1:], "raw": path_str}
        return {"base": "LOCALAPPDATA", "segments": segments, "raw": path_str}
    if token == "appdata":
        return {"base": "ROAMINGAPPDATA", "segments": segments, "raw": path_str}
    if token == "game":
        return {"base": "GAME_FOLDER", "segments": segments, "raw": path_str}
    if token == "userprofile":
        if segments and segments[0].lower() in ("documents", "my documents"):
            return {"base": "DOCUMENTS", "segments": segments[1:], "raw": path_str}
        if segments and segments[0].lower() == "saved games":
            return {"base": "SAVED_GAMES", "segments": segments[1:], "raw": path_str}
        if len(segments) >= 2 and segments[0].lower() == "appdata":
            sub = segments[1].lower()
            if sub == "locallow":
                return {"base": "LOCALLOW", "segments": segments[2:], "raw": path_str}
            if sub == "local":
                return {"base": "LOCALAPPDATA", "segments": segments[2:], "raw": path_str}
            if sub == "roaming":
                return {"base": "ROAMINGAPPDATA", "segments": segments[2:], "raw": path_str}
        return {"base": "USER_HOME", "segments": segments, "raw": path_str}
    # {{p|steam}}, {{p|hkcu}}, {{p|uid}} used as the leading token, or anything unrecognized
    return {"base": "UNSUPPORTED", "segments": segments, "raw": path_str}


def format_pcgw_path(info):
    """Render a classify_pcgw_path()/parse_pcgw_data_paths() result as a human-readable Windows
    path string, for use in review comments. UNSUPPORTED bases return the raw wikitext path
    with a note instead of a resolved path. Returns None for a falsy/missing info dict."""
    if not info:
        return None
    base = info.get("base")
    segments = info.get("segments") or []
    if base == "UNSUPPORTED":
        raw = (info.get("raw") or "?").replace("\n", " ").strip()
        return f"{raw} (unsupported base - set manually)"
    prefix = _PCGW_BASE_DISPLAY.get(base, base)
    return "\\".join([prefix, *segments]) if segments else prefix


def _pcgw_data_rows(wikitext, kind):
    """Yield (os_param, path_str) for every {{Game data/<kind>|OS|path}} row in wikitext.
    kind is 'config' or 'saves'. Brace-depth scan (same technique as the extractor inside
    fetch_pcgw_availability) handles nested {{p|...}} tokens inside the path argument, and
    collects EVERY top-level pipe argument so both the OS/store label and the path are kept -
    a page can carry several rows (Windows, Microsoft Store, Steam Cloud, ...)."""
    rows = []
    for start_m in re.finditer(rf"\{{{{Game data/{kind}\s*\|", wikitext, re.IGNORECASE):
        pos = start_m.end()
        depth = 1
        cut = pos
        args = []
        closed = False
        while pos < len(wikitext) and depth > 0:
            two = wikitext[pos:pos + 2]
            if two == "{{":
                depth += 1
                pos += 2
            elif two == "}}":
                depth -= 1
                if depth == 0:
                    args.append(wikitext[cut:pos])
                    pos += 2
                    closed = True
                    break
                pos += 2
            elif wikitext[pos] == "|" and depth == 1:
                args.append(wikitext[cut:pos])
                pos += 1
                cut = pos
            else:
                pos += 1
        if closed and len(args) >= 2:
            rows.append((args[0].strip(), args[-1].strip()))
    return rows


def parse_pcgw_data_paths(wikitext):
    """Parse {{Game data/config}} and {{Game data/saves}} rows out of PCGamingWiki wikitext,
    keeping only the row explicitly labeled 'Windows' (skips Mac/Linux rows and store-specific
    cloud-sync rows - those often point at a different structure entirely, e.g. Steam userdata).

    Returns {'config': classify_pcgw_path(...) result or None, 'save': same}."""
    result = {"config": None, "save": None}
    if not wikitext:
        return result
    for kind, key in (("config", "config"), ("saves", "save")):
        for os_param, path_str in _pcgw_data_rows(wikitext, kind):
            if os_param.strip().lower() == "windows":
                result[key] = classify_pcgw_path(path_str)
                break
    return result


def _pcgw_engine_rows(wikitext):
    """Yield {'engine': str, 'build': str or None, 'verified': bool} for every
    {{Infobox game/row/engine|...}} row in wikitext. Brace-depth scan (same technique as
    _pcgw_data_rows) so a |ref=<ref name="engineversion">{{Refcheck|...}}</ref> citation - which
    commonly sits BETWEEN the engine name and |build=, e.g.
    {{Infobox game/row/engine|Unreal Engine 5|ref=<ref...>{{Refcheck|...}}</ref>|build=5.3.2.0}} -
    doesn't get mistaken for the row's closing brace or split build= off as a separate row.
    'verified' is True when a |ref= argument is present (PCGamingWiki's community fact-check
    marker on the build= claim), a weak signal the version was checked against a real source."""
    rows = []
    for start_m in re.finditer(r"\{\{Infobox game/row/engine\s*\|", wikitext, re.IGNORECASE):
        pos = start_m.end()
        depth = 1
        cut = pos
        args = []
        closed = False
        while pos < len(wikitext) and depth > 0:
            two = wikitext[pos:pos + 2]
            if two == "{{":
                depth += 1
                pos += 2
            elif two == "}}":
                depth -= 1
                if depth == 0:
                    args.append(wikitext[cut:pos])
                    pos += 2
                    closed = True
                    break
                pos += 2
            elif wikitext[pos] == "|" and depth == 1:
                args.append(wikitext[cut:pos])
                pos += 1
                cut = pos
            else:
                pos += 1
        if not closed or not args:
            continue
        build = None
        verified = False
        for arg in args[1:]:
            arg_stripped = arg.strip()
            if arg_stripped.lower().startswith("build="):
                build = arg_stripped.split("=", 1)[1].strip()
            elif arg_stripped.lower().startswith("ref="):
                verified = True
        rows.append({"engine": args[0].strip(), "build": build, "verified": verified})
    return rows


def parse_ue_engine_version(wikitext):
    """Parse the Unreal Engine build version out of already-fetched PCGamingWiki wikitext (for a
    caller that already has the wikitext in hand, e.g. fetch_pcgw_availability - use
    get_ue_engine_version() instead for a fresh standalone lookup).

    Returns {'engine_version': '5.4.4.0' or None, 'engine_name': 'Unreal Engine 5' or None,
    'verified': bool, 'raw_build': '5.4.4' or None}. engine_version is raw_build normalized to
    the 4-segment 'X.X.X.X' shape template-ue4-5's ENGINE_VERSION constant expects (right-padded
    with '.0'), or None if no Unreal Engine row was found or it carries no build= at all.

    ADVISORY ONLY, like parse_pcgw_data_paths - PCGamingWiki's build= is community-maintained and
    can be stale or simply wrong (game-finalfantasy7rebirth ships ENGINE_VERSION 4.27.2.0; the
    wiki's build= said 4.26.0 as of 2026-09-21). Treat the result as a value to review, not one to
    write unquestioned - check 'verified' and cross-reference before trusting it over a value
    that's already shipping."""
    result = {"engine_version": None, "engine_name": None, "verified": False, "raw_build": None}
    if not wikitext:
        return result
    ue_rows = [r for r in _pcgw_engine_rows(wikitext) if "unreal engine" in r["engine"].lower()]
    if not ue_rows:
        return result
    row = ue_rows[0]
    result["engine_name"] = row["engine"]
    result["verified"] = row["verified"]
    result["raw_build"] = row["build"]
    if row["build"]:
        parts = row["build"].split(".")
        while len(parts) < 4:
            parts.append("0")
        result["engine_version"] = ".".join(parts[:4])
    return result


def get_ue_engine_version(game_name, debug=False):
    """Look up a game on PCGamingWiki and parse its Unreal Engine build version in one call -
    the standalone entry point for verifying/filling in a UE4-5 template port's ENGINE_VERSION
    constant (new_extension.py's own scaffolding flow already has the wikitext in hand from
    fetch_pcgw_availability and should call parse_ue_engine_version() on it directly instead, to
    avoid a redundant fetch).

    Returns the same shape as parse_ue_engine_version(), plus 'page_url' (str or None).
    Set debug=True to print the lookup and the engine row(s) found."""
    page_url, title = lookup_pcgamingwiki(game_name, debug=debug)
    result = {"engine_version": None, "engine_name": None, "verified": False,
              "raw_build": None, "page_url": page_url}
    if not title:
        return result
    time.sleep(0.2)
    url = f"{PCGW_API}?action=parse&page={urllib.parse.quote(title)}&prop=wikitext&format=json"
    try:
        data = pcgw_get_json(url)
    except Exception as e:
        if debug:
            print(f"    [debug] PCGamingWiki engine lookup error: {e}")
        return result
    wikitext = data.get("parse", {}).get("wikitext", {}).get("*", "")
    parsed = parse_ue_engine_version(wikitext)
    parsed["page_url"] = page_url
    if debug:
        print(f"    [debug] engine result: {parsed}")
    return parsed


# == egdata.app helpers ========================================================

def egdata_search_queries(game_name):
    """Return the ordered list of title strings to try against egdata's search.

    egdata's original search (the retired keyless POST /search) returned zero
    results for any query containing an apostrophe, hyphen, comma or underscore,
    so every name variant is also offered as bare words, with each run of
    punctuation replaced by a space. Later search routes, including the current
    keyed one (EGDATA_SEARCH_PATH), reversed that: punctuated titles hit,
    and some bare-word forms ("Warhammer 40 000 Rogue Trader") now miss. The
    exact form is tried first, so the bare-word variants only act as a fallback.
    Built on top of name_lookup_variants(), so franchise-prefix, numeral and
    edition-suffix alternates are covered too. Order runs exact-first,
    loosest-last.
    """
    queries = []
    for base in name_lookup_variants(game_name):
        for candidate in (base, re.sub(r"[\W_]+", " ", base)):
            candidate = re.sub(r"\s+", " ", candidate).strip()
            if candidate and candidate not in queries:
                queries.append(candidate)
    return queries


def normalize_title_for_match(title):
    """Fold a store/game title down to bare lowercase words for comparison.

    Drops trademark glyphs, apostrophes and all other punctuation, so
    "Assassin's Creed® Valhalla" and "Assassin s Creed Valhalla" both become
    "assassins creed valhalla".
    """
    folded = re.sub(r"['’]", "", title.lower())
    folded = re.sub(r"[^a-z0-9]+", " ", folded)
    return re.sub(r"\s+", " ", folded).strip()


_EGDATA_EDITION_SUFFIX = re.compile(
    r"\s*(?:standard|deluxe|ultimate|gold|complete|definitive|premium|special|"
    r"anniversary|enhanced|remastered|goty|game of the year)?\s*edition$"
)


def strip_edition_suffix(normalized_title):
    """Drop a trailing "... Edition" phrase from an already-normalized title.

    Store listings append edition names the game title lacks ("Far Cry 5
    Standard Edition"). Only a suffix ending in the word "edition" is removed,
    so a distinct product like "Assassin's Creed III Remastered" keeps its
    qualifier and stays distinguishable from the base game.
    """
    return _EGDATA_EDITION_SUFFIX.sub("", normalized_title).strip()


def store_title_matches(game_name, offer_title):
    """Return True if a store listing title names the same game.

    Store search is fuzzy everywhere and will happily return an unrelated title
    for a loose query (egdata: "Gate 3" -> "Realpolitiks 3: Earth and Beyond";
    gogdb: "Hades" -> "Grimshade Soundtrack"), so every hit is checked before
    its ID is trusted. Matching is exact after normalization,
    against every name_lookup_variants() alternate so numeral, edition and
    franchise-prefix spellings all count. Substring and fuzzy-ratio matching are
    deliberately NOT used - they cannot separate a game from its own sequel
    ("Europa Universalis V" vs "Europa Universalis IV") or from an unrelated
    title that happens to contain its name ("Borderlands" vs "Tales from the
    Borderlands"). Spaces are ignored on the final comparison so store spellings
    like "FARCRY 6" still match "Far Cry 6".
    """
    offer = normalize_title_for_match(offer_title or "")
    if not offer:
        return False
    forms = {offer, strip_edition_suffix(offer)}
    forms |= {form.replace(" ", "") for form in list(forms)}
    for variant in name_lookup_variants(game_name):
        normalized = normalize_title_for_match(variant)
        if normalized and (normalized in forms or normalized.replace(" ", "") in forms):
            return True
    return False


def fetch_epic_app_id(game_name):
    """Fetch the EPICAPP_ID for a game from egdata.app using a two-step chain.

    Step 1: search (EGDATA_SEARCH_PATH) with {"title": <query>, "offerType": "BASE_GAME",
            "limit": 5} for each query from egdata_search_queries(game_name), taking the
            first offer whose title passes store_title_matches() -> its id (offer ID)
    Step 2: GET /offers/{offer_id}/items
            -> find item with entitlementType == "EXECUTABLE"
            -> return releaseInfo[0].appId

    Returns (app_id, offer_id) tuple, or (None, None) if the game is not found.
    Network and HTTP errors propagate: swallowing them made a retired endpoint
    look like "no Epic version" for every game, so callers decide how to report.
    """
    offer_id = None
    for query in egdata_search_queries(game_name):
        for offer in _egdata_search(query, "BASE_GAME"):
            if offer.get("id") and store_title_matches(game_name, offer.get("title")):
                offer_id = offer["id"]
                break
        if offer_id:
            break
    if not offer_id:
        return None, None

    for item in _egdata_offer_items(offer_id):
        if item.get("entitlementType") == "EXECUTABLE":
            for release in item.get("releaseInfo", []):
                app_id = release.get("appId")
                if app_id:
                    return app_id, offer_id

    return None, None


# Most offers verify_epic_app_id's loose tier fetches items for before giving up.
EGDATA_LOOSE_OFFER_CAP = 40


# egdata pacing and bot-mitigation handling. Past roughly 90 requests in a few
# minutes egdata "tarpits" a client: HTTP 204, empty body, header
# x-egdata-mitigation: tarpit, each reply held back 3-5 s. Under load it can
# also answer 200 with a JSON object that is not the requested data (a search
# reply without its offers list, an object where the items list belongs). urllib reads
# both as success, so before this check they surfaced as parse errors or, worse,
# as an empty search - which verify_epic_app_id reported as an unverified id.
EGDATA_REQUEST_INTERVAL = 1.0  # seconds before every egdata request
EGDATA_TARPIT_WAIT = 30        # seconds to back off after a tarpit reply
EGDATA_TARPIT_RETRIES = 3


class EgdataTarpitError(RuntimeError):
    """egdata kept answering with its bot-mitigation tarpit after every retry."""


def _egdata_json(path, valid=None):
    """GET an egdata path (query string included) and return parsed JSON.

    Every call waits EGDATA_REQUEST_INTERVAL first. A tarpit reply (HTTP 204, an
    empty body, or parsed JSON that fails the caller's valid(obj) check) waits
    EGDATA_TARPIT_WAIT seconds and retries, up to EGDATA_TARPIT_RETRIES times,
    then raises EgdataTarpitError quoting the last body. An HTTP 429 that outlasts
    the short _execute_with_retry back-off gets the same long wait: egdata's
    search throttle trips after a few dozen requests even at 1 s pacing and sends
    no Retry-After. Network errors and 5xx keep the shared _execute_with_retry
    handling.

    The API key (EGDATA_API_KEY_NAME) goes in the X-API-Key header. A missing key
    raises RuntimeError naming the variable, and a rejected one surfaces as HTTP
    401, so neither can pass for "not on Epic".
    """
    key = get_api_key(EGDATA_API_KEY_NAME)
    if not key:
        raise RuntimeError(
            f"{EGDATA_API_KEY_NAME} is not set (environment or HKCU registry). "
            f"Get a key at https://devs.egdata.app"
        )
    url = f"{EGDATA_API}{path}"
    headers = {"User-Agent": "Mozilla/5.0", "X-API-Key": key}

    def _do():
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=_HTTP_TIMEOUT) as resp:
            return resp.status, resp.read()

    for attempt in range(EGDATA_TARPIT_RETRIES + 1):
        time.sleep(EGDATA_TARPIT_WAIT if attempt else EGDATA_REQUEST_INTERVAL)
        try:
            status, raw = _execute_with_retry(_do)
        except urllib.error.HTTPError as err:
            if err.code != 429:
                raise
            status, raw = 429, b""
            continue
        if status == 204 or not raw.strip():
            continue
        obj = json.loads(raw.decode("utf-8"))
        if valid is None or valid(obj):
            return obj
    raise EgdataTarpitError(
        f"egdata bot-mitigation on {path} after {EGDATA_TARPIT_RETRIES} retries "
        f"(HTTP {status}, body {raw[:200]!r})"
    )


def _egdata_search(title, offer_type=None, limit=5):
    """GET the search and return its offers list. No offerType = every offer type."""
    params = {"country": EGDATA_SEARCH_COUNTRY, "limit": limit, "title": title}
    if offer_type:
        params["offerType"] = offer_type
    # A zero-hit search still carries "data": []. A reply without it, or one whose
    # meta.result says the search timed out, is not an answer and is retried.
    reply = _egdata_json(
        f"{EGDATA_SEARCH_PATH}?{urllib.parse.urlencode(params)}",
        valid=lambda obj: (isinstance(obj, dict) and isinstance(obj.get("data"), list)
                           and not ((obj.get("meta") or {}).get("result") or {}).get("timedOut")),
    )
    return reply["data"]


def _egdata_offer_items(offer_id):
    """Return an offer's items list (GET /offers/{id}/items)."""
    reply = _egdata_json(
        f"/offers/{offer_id}/items",
        valid=lambda obj: isinstance(obj, dict) and isinstance(obj.get("data"), list),
    )
    return reply["data"]


def _egdata_offer_app_ids(offer_id):
    """Return [(appId, is_executable)] for every release on an offer's items."""
    return [
        (release["appId"], item.get("entitlementType") == "EXECUTABLE")
        for item in _egdata_offer_items(offer_id)
        for release in item.get("releaseInfo", [])
        if release.get("appId")
    ]


def verify_epic_app_id(game_name, app_id, base_game=True):
    """Check an EPICAPP_ID that is already filled in against egdata.app.

    Returns (status, detail):
      "ok"         the id is on a BASE_GAME offer whose title names the game
                   (detail = that offer's title)
      "ok-loose"   no title-matched offer, but the id is on an offer the loose
                   title search returned (detail = its title; eyeball it)
      "mismatch"   a title-matched offer exists and does not carry the id
                   (detail = the executable appIds it does list)
      "unverified" no offer egdata returned carries the id
      "error"      network/parse failure (detail = the message)

    Two tiers, because store titles rarely equal ours ("Director's Cut",
    "Final Cut"), so title-matching alone leaves valid ids unchecked - while the
    loose tier alone would accept a wrong id that belongs to a sibling game
    (God of War carried Ragnarok's id, and a plain "God of War" search returns
    Ragnarok offers). So a title-matched offer that lacks the id is a hard
    mismatch with no loose fallback. base_game=False (EPICAPP_ID_DEMO, _MCE,
    _SPACERS...) skips the strict tier: those ids sit on a demo or edition
    offer, not the base game's.
    """
    try:
        queries = egdata_search_queries(game_name)
        if base_game:
            offers = {}
            for query in queries:
                for element in _egdata_search(query, "BASE_GAME"):
                    if element.get("id") and store_title_matches(game_name, element.get("title")):
                        offers[element["id"]] = element["title"]
                if offers:
                    break
            listed = set()
            for offer_id, title in offers.items():
                releases = _egdata_offer_app_ids(offer_id)
                if any(found == app_id for found, _ in releases):
                    return "ok", title
                listed.update(found for found, is_exec in releases if is_exec)
            if offers:
                return "mismatch", ", ".join(sorted(listed)) or "no executable item"
        # Base games first (a plain title search is buried in DLC and add-ons), then any
        # offer type for demo/edition ids. The cap stops one hopeless id stalling a run.
        seen = set()
        for offer_type in ("BASE_GAME", None):
            for query in queries:
                for element in _egdata_search(query, offer_type, limit=25):
                    offer_id = element.get("id")
                    if not offer_id or offer_id in seen:
                        continue
                    if len(seen) >= EGDATA_LOOSE_OFFER_CAP:
                        return "unverified", ""
                    seen.add(offer_id)
                    if any(found == app_id for found, _ in _egdata_offer_app_ids(offer_id)):
                        return "ok-loose", element.get("title", "")
        return "unverified", ""
    except Exception as err:  # network/parse failures must not abort the pass
        return "error", str(err)


# == gogdb.org helpers =========================================================

# gogdb's product search is an HTML page, not an API. Its behaviour differs from
# egdata's in ways that matter:
#   - it matches a space-insensitive SUBSTRING, so it is fuzzy in a different
#     way: "Hades" returns "Grimshade Soundtrack" and "Warhammer Underworlds -
#     Shadespire Edition" (both contain "hades" once spaces are dropped)
#   - apostrophes do NOT break it - "Baldur's Gate 3" and "Baldurs Gate 3"
#     return identical rows, so no apostrophe workaround is needed here
#   - results paginate; the real match can sit on page 2
#   - titles come HTML-escaped (&#39;, &amp;)
#   - the listing carries a type column, so type filtering costs no extra request
GOGDB_BASE = "https://www.gogdb.org"

_GOGDB_ROW = re.compile(
    r'<a href="/product/(\d+)" class="hoveronly">\s*([^<]+?)\s*</a>\s*</td>\s*'
    r'<td class="col-type">([^<]*)</td>'
)
_GOGDB_PAGES = re.compile(r"(\d+) of (\d+)")
# Vortex's gamestore-gog matches the registry gameID, which is the installable
# game product - so a Game row is always preferred over the Package that bundles
# it, and a DLC row is never the answer.
_GOGDB_TYPE_RANK = {"game": 0, "package": 1, "dlc": 2}

# Words that may trail a game name in a store listing without making it a
# different product ("Painkiller Black Edition"). A whitelist, not free text:
# allowing arbitrary words before "edition" matches "RAGE" to "Rage in Peace
# Collector's Edition".
_EDITION_QUALIFIER_WORDS = {
    "edition", "editions", "goty", "game", "of", "the", "year", "standard",
    "deluxe", "ultimate", "gold", "black", "complete", "definitive", "premium",
    "special", "anniversary", "enhanced", "remaster", "remastered", "redux",
    "collector", "collectors", "collection", "editor", "editors", "choice",
    "digital", "extended", "director", "directors", "cut", "classic", "classics",
    "hd", "plus", "bundle", "anthology", "legacy", "pack", "s",
}
# The tail has to actually mark an edition, not just be filler words.
_EDITION_QUALIFIER_ANCHORS = {
    "edition", "editions", "goty", "remaster", "remastered", "redux",
    "collection", "cut", "anthology",
}


def gogdb_search(query, max_pages=4):
    """Search gogdb.org and return [(product_id, title, type)] across all pages.

    Titles are HTML-unescaped. Type is the listing's own label ("Game",
    "Package", "DLC"). Returns [] on any error.
    """
    rows = []
    page, total = 1, 1
    while page <= min(total, max_pages):
        url = f"{GOGDB_BASE}/products?search={urllib.parse.quote(query)}"
        if page > 1:
            url += f"&page={page}"
            time.sleep(0.3)
        try:
            page_html = http_get(url)
        except Exception:
            break
        m = _GOGDB_PAGES.search(page_html)
        if m:
            total = int(m.group(2))
        for pid, title, typ in _GOGDB_ROW.findall(page_html):
            rows.append((pid, html.unescape(title).strip(), typ.strip()))
        page += 1
    return rows


def is_edition_variant_title(game_name, offer_title):
    """Return True if a store title is the game name plus an edition qualifier.

    "Painkiller" -> "Painkiller Black Edition" is the same product; "RAGE" ->
    "Rage of Mages II" is not. A prefix test alone cannot tell those apart, so
    the trailing words must all come from _EDITION_QUALIFIER_WORDS and must
    include an anchor word. Weaker than store_title_matches() - a caller should
    treat a hit as needing human confirmation, not as a resolved ID.
    """
    offer = normalize_title_for_match(offer_title or "")
    for variant in name_lookup_variants(game_name):
        base = normalize_title_for_match(variant)
        if not base or not offer.startswith(base + " "):
            continue
        tail = offer[len(base):].split()
        if tail and _EDITION_QUALIFIER_ANCHORS & set(tail) \
                and all(w in _EDITION_QUALIFIER_WORDS for w in tail):
            return True
    return False


def _gogdb_resolve_to_game(product_id):
    """Map a gogdb Package product to the game product it bundles.

    Vortex matches the installable game's ID, so a Package ID must not be
    written as a GOGAPP_ID. Returns the game product ID, or None.
    """
    try:
        data = http_get_json(f"{GOGDB_BASE}/data/products/{product_id}/product.json")
    except Exception:
        return None
    if (data.get("type") or "").lower() == "game":
        return product_id
    included = data.get("includes_games") or []
    return str(included[0]) if included else None


def fetch_gog_app_id(game_name, accept_edition_variant=False):
    """Resolve GOGAPP_ID for a game from gogdb.org. Returns (product_id, title).

    Walks name_lookup_variants() as search queries and keeps the first row whose
    title passes store_title_matches(), preferring a Game row over the Package
    that bundles it. A Package-only hit is resolved through includes_games,
    because Vortex's gamestore-gog matches the registry gameID of the
    installable game.

    accept_edition_variant additionally accepts an is_edition_variant_title()
    hit ("Painkiller" -> "Painkiller Black Edition"). Off by default: those need
    a human to confirm the store product is the same game the extension targets,
    not an earlier release with a similar name.

    Returns (None, None) if nothing matched - which for gogdb reliably means the
    game is absent from GOG, since its search matches on plain substrings.
    """
    seen = {}
    for i, query in enumerate(name_lookup_variants(game_name)):
        if i:
            time.sleep(0.2)
        for pid, title, typ in gogdb_search(query):
            seen.setdefault(pid, (title, typ))
        if any(store_title_matches(game_name, t) for t, _ in seen.values()):
            break

    rows = sorted(
        ((pid, t, typ) for pid, (t, typ) in seen.items()),
        key=lambda r: _GOGDB_TYPE_RANK.get(r[2].lower(), 3),
    )
    tests = [store_title_matches]
    if accept_edition_variant:
        tests.append(is_edition_variant_title)
    for test in tests:
        for pid, title, typ in rows:
            if typ.lower() == "dlc" or not test(game_name, title):
                continue
            resolved = pid if typ.lower() == "game" else _gogdb_resolve_to_game(pid)
            if resolved:
                return resolved, title
    return None, None


GOG_PRODUCT_API = "https://api.gog.com/products"


def verify_gog_app_id(game_name, product_id, base_game=True):
    """Check a GOGAPP_ID that already holds a value against api.gog.com.

    Unlike egdata, GOG answers a direct lookup by id, so this is one request.
    Returns (status, detail):
      "ok"         the product exists, is an installable game, and its title names
                   the game (detail = title). With base_game=False it only has to
                   exist and be a game: GOGAPP_ID_CLASSIC / _BFG / _MCE... name a
                   different product than game_name by design
      "title"      the product exists and is a game, but its title does not name
                   the game (detail = title) - a wrong-game id, or just GOG naming
                   ("The Witcher 3: Wild Hunt - Complete Edition"); read the title
      "not-game"   the product is a pack or DLC (detail = "<type>: <title>"). Vortex's
                   gamestore-gog matches the registry gameID of the installable game,
                   so a package id never matches an install
      "not-found"  GOG has no such product (HTTP 404)
      "error"      network/parse failure (detail = the message)
    """
    try:
        data = http_get_json(f"{GOG_PRODUCT_API}/{product_id}?locale=en_US")
    except urllib.error.HTTPError as err:
        if err.code == 404:
            return "not-found", ""
        return "error", str(err)
    except Exception as err:  # network/parse failures must not abort the pass
        return "error", str(err)
    title = data.get("title") or ""
    kind = (data.get("game_type") or "").lower()
    if kind != "game":
        return "not-game", f"{kind or 'unknown type'}: {title}"
    if not base_game or store_title_matches(game_name, title) or is_edition_variant_title(game_name, title):
        return "ok", title
    return "title", title


# == Steam appinfo (steamcmd.net) helpers ======================================

# JSON mirror of Steam's per-app product info (launch entries, install folder,
# Steam Cloud paths). No key. steamdb.info shows the same data but answers
# scripted requests with 403. See resources/STEAMCMD_API.md.
STEAMCMD_INFO_API = "https://api.steamcmd.net/v1/info"


def fetch_steam_appinfo(appid):
    """Fetch the appinfo record for one Steam App ID from steamcmd.net.
    Returns the app's dict (keys like "common", "config", "ufs", "depots"), or {}
    when the request fails or the app is unknown (the API answers an unknown ID
    with an empty object, not an error). Messages go to stderr so a caller's
    stdout (audit_steam_appinfo.py --json) stays parseable."""
    try:
        data = http_get_json(f"{STEAMCMD_INFO_API}/{appid}")
        info = (data.get("data") or {}).get(str(appid)) or {}
    except Exception as e:
        print(f"    steamcmd.net appinfo error: {e}", file=sys.stderr)
        return {}
    if info.get("_missing_token") and "config" not in info:
        # Steam hides the record behind an access token (usually unreleased or
        # restricted apps): only "common" comes back, no launch or cloud data.
        print(f"    steamcmd.net: appinfo for {appid} is token-restricted (common fields only)",
              file=sys.stderr)
    return info


def _steam_launch_rank(entry):
    """Sort key for appinfo launch entries: public branch first, then entries not
    gated on owning a DLC, then type "default". Entries carrying config.betakey
    only show up on that (usually private dev/QA) branch."""
    config = entry.get("config") or {}
    branches = [b for b in re.split(r"[\s,]+", config.get("betakey") or "") if b]
    return (
        1 if branches and "public" not in branches else 0,
        1 if config.get("ownsdlc") else 0,
        0 if entry.get("type") == "default" else 1,
    )


def steam_launch_exes(appinfo):
    """Windows launch executables from an appinfo record, best candidate first:
    public-branch entries before beta-branch ones (config.betakey), then entries not
    gated on DLC ownership, then type "default". Branch entries are kept at the end,
    not dropped: some apps list their only launch path, or the only <X>/Binaries/
    path, under a branch. Returns a list of forward-slash relative paths
    ("steam/PBZ.exe"). Entries whose config.oslist excludes windows (macOS .app
    bundles, Linux binaries) are skipped."""
    entries = list(((appinfo or {}).get("config") or {}).get("launch", {}).values())
    entries.sort(key=_steam_launch_rank)
    exes = []
    for entry in entries:
        oslist = (entry.get("config") or {}).get("oslist", "windows")
        exe = (entry.get("executable") or "").replace("\\", "/").lstrip("./")
        if "windows" in oslist and exe.lower().endswith(".exe") and exe not in exes:
            exes.append(exe)
    return exes


def steam_cloud_saves(appinfo):
    """Windows Steam Cloud save entries from an appinfo record, with the Windows
    ufs.rootoverrides already applied. Returns a list of {"root", "path"} dicts,
    path forward-slashed (e.g. {"root": "gameinstall",
    "path": "ProjectPBZ/Saved/SaveGames/Steam/{64BitSteamID}"}). Roots are Steam's
    names: gameinstall, WinAppDataLocal, WinAppDataLocalLow, WinAppDataRoaming,
    WinMyDocuments, WinSavedGames, WindowsHome."""
    ufs = (appinfo or {}).get("ufs") or {}
    # os is usually "Windows" but appinfo also carries lowercase spellings ("macos", "linux")
    overrides = [o for o in (ufs.get("rootoverrides") or {}).values()
                 if (o.get("os") or "").lower() == "windows"]
    saves = []
    for entry in (ufs.get("savefiles") or {}).values():
        platforms = list((entry.get("platforms") or {}).values())
        if platforms and not any(p in ("Windows", "all") for p in platforms):
            continue
        root = entry.get("root") or ""
        path = (entry.get("path") or "").replace("\\", "/")
        for o in overrides:
            if o.get("root") != root:
                continue
            for t in (o.get("pathtransforms") or {}).values():
                if t.get("find") and path.startswith(t["find"]):
                    path = t.get("replace", "") + path[len(t["find"]):]
            root = o.get("useinstead") or root
            if o.get("addpath"):
                path = f'{o["addpath"].rstrip("/")}/{path}'
            break
        if not root.startswith("Win") and root != "gameinstall":
            continue
        entry_out = {"root": root, "path": path}
        if entry_out not in saves:
            saves.append(entry_out)
    return saves


# Launch entries that start a launcher, anti-cheat wrapper or bootstrapper instead of the
# game itself. Valid for Steam, wrong as EXEC and useless as a project-name hint.
STEAM_LAUNCHER_EXE_RE = re.compile(
    r"(^|/)(start_protected_game|easyanticheat[^/]*|launcher|[^/]*_launcher|gamebootstrapper"
    r"|epiconlineservices[^/]*)\.exe$",
    re.IGNORECASE,
)

# Store layer some games put between the project folder and Saved/, or under SaveGames/.
STEAM_CLOUD_STORE_FOLDERS = {"steam", "epic", "egs", "gog", "wingdk"}

# steam_ue_code_name() sources that matched the hand-set EPIC_CODE_NAME every time
# they were present across the repo's UE4-5 extensions.
STEAM_CODE_NAME_SURE_SOURCES = ("launch path", "Steam Cloud gameinstall path")


def steam_game_exe(launch_exes):
    """Pick the game executable from steam_launch_exes() output, skipping launchers and
    anti-cheat wrappers. Returns (exec_filename, dir_parts) or (None, [])."""
    for exe in launch_exes:
        if STEAM_LAUNCHER_EXE_RE.search(exe):
            continue
        parts = exe.split("/")
        return parts[-1], parts[:-1]
    return None, []


def steam_cloud_folder(entry):
    """Folder chain before Saved/ in a steam_cloud_saves() entry, store folders removed
    ("11bitstudios/Frostpunk2" from "11bitstudios/Frostpunk2/Steam/Saved/SaveGames").
    None when the path has no Saved/ segment (not an Unreal-style save path)."""
    segs = [s for s in entry["path"].split("/") if s]
    if "Saved" not in segs:
        return None
    folder = [s for s in segs[:segs.index("Saved")] if s.lower() not in STEAM_CLOUD_STORE_FOLDERS]
    return "/".join(folder) or None


def steam_ue_code_name(launch_exes, cloud_saves):
    """Infer the Unreal Engine project folder (the one holding Binaries/ and Content/).
    Returns (code_name, source) or (None, None). Sources, most precise first:
      1. <X>/Binaries/ in a launch path
      2. Steam Cloud save path inside the game folder, last folder before Saved/
      3. any Steam Cloud save path, last folder before Saved/
      4. launch exe name without .exe (non-launcher entries only)
    installdir is deliberately not used: it matched the project folder about a third of
    the time. Precision per source: resources/STEAMCMD_API.md."""
    for exe in launch_exes:
        m = re.match(r"([^/]+)/Binaries/", exe, re.IGNORECASE)
        if m:
            return m.group(1), "launch path"
    for wanted_root in ("gameinstall", None):
        for entry in cloud_saves:
            if wanted_root and entry["root"] != wanted_root:
                continue
            folder = steam_cloud_folder(entry)
            if folder:
                return folder.split("/")[-1], f"Steam Cloud {entry['root']} path"
    exec_filename, _ = steam_game_exe(launch_exes)
    if exec_filename:
        return re.sub(r"\.exe$", "", exec_filename, flags=re.IGNORECASE), "launch exe name"
    return None, None


def describe_steam_cloud_saves(cloud_saves):
    """One-line summary of steam_cloud_saves() entries ("root/path; root/path")."""
    return "; ".join(f"{e['root']}/{e['path']}" for e in cloud_saves)


# == Microsoft Store (Xbox) catalog helpers ====================================

MS_STORE_CATALOG_API = "https://displaycatalog.mp.microsoft.com/v7.0/products"
MS_STORE_EDGE_API = "https://storeedgefd.dsx.mp.microsoft.com/v9.0/products"

_MS_STORE_PRODUCT_ID_RE = re.compile(r'([0-9A-Za-z]{10,14})/?(?:\?.*)?$')


def _parse_catalog_product(data):
    """Extract (xbox_app_id, xbox_exec_name, xbox_pub_id) from a v7.0/products
    response. Returns (None, None, None) if the product carries no package
    identity."""
    props = data["Product"]["Properties"]
    xbox_app_id = props.get("PackageIdentityName")
    if not xbox_app_id:
        return None, None, None
    family_name = props.get("PackageFamilyName") or ""
    xbox_pub_id = family_name.rsplit("_", 1)[1] if "_" in family_name else None
    xbox_exec_name = None
    for sku in data["Product"].get("DisplaySkuAvailabilities", []):
        for pkg in sku.get("Sku", {}).get("Properties", {}).get("Packages", []):
            apps = pkg.get("Applications") or []
            if apps and apps[0].get("ApplicationId"):
                xbox_exec_name = apps[0]["ApplicationId"]
                break
        if xbox_exec_name:
            break
    return xbox_app_id, xbox_exec_name, xbox_pub_id


def fetch_xbox_identity(xbox_url_or_id):
    """Resolve Xbox package identity from a Microsoft Store product ID or URL.

    Accepts either a bare Store product ID ("9P402RWR63H4") or a full
    apps.microsoft.com/detail/<id> URL - what fetch_pcgw_availability()'s
    xbox_url already returns - and calls Microsoft's public product catalog
    API. This is the same identity data a live appxmanifest.xml would show,
    resolved without needing an installed Game Pass copy. See
    resources/MICROSOFT_STORE_CATALOG_API.md for the endpoint and response
    shape this was reverse-engineered from.

    Returns (xbox_app_id, xbox_exec_name, xbox_pub_id):
      - xbox_app_id    = Product.Properties.PackageIdentityName (XBOXAPP_ID)
      - xbox_exec_name = ApplicationId of the first package whose Applications
                         array is non-empty (XBOXEXECNAME). A title's package
                         list routinely includes a framework/redistributable
                         entry with an empty Applications array ahead of the
                         real game package, so every package across every SKU
                         is scanned rather than trusting index 0.
      - xbox_pub_id    = the publisher-hash suffix on PackageFamilyName,
                         after the last "_" (XBOX_PUB_ID / Packages folder
                         suffix; '8wekyb3d8bbwe' for Microsoft-published titles)

    For several AAA titles the apps.microsoft.com/detail/<id> URL is a
    listing-page ID distinct from the base game's own catalog product ID, and
    the primary lookup comes back with no package identity at all, or an
    identity with no packages on any SKU (Onimusha: Way of the Sword, The Blood
    of Dawnwalker, Crimson Desert - found 2026-09-17). When that happens this
    falls back to storeedgefd.dsx.mp.microsoft.com, which resolves the real
    product ID via Payload.PrimaryPackageIdentity.ProductId, and retries the
    catalog lookup against that ID. With no redirect, the primary result stands.

    xbox_exec_name is routinely None (or a placeholder like "GDKStubGame") for
    Ubisoft and EA titles. Game Pass subscribers get access to a limited slice of
    those publishers' libraries, so the games are listed in the Xbox library but are
    run through the publisher's own launcher; that is expected, not a lookup failure.

    Returns (None, None, None) if the product ID can't be parsed, the lookup
    fails, or the product carries no package identity even after the
    redirect fallback. This is store-metadata resolution, not a live read -
    treat the result as static-verified-only until a real Xbox/Game Pass
    install confirms it (precedent: hellisus and rvthereyet both needed a
    live install for these values before this endpoint was known).
    """
    data = _xbox_product(xbox_url_or_id)
    if not data:
        return None, None, None
    try:
        return _parse_catalog_product(data)
    except Exception:
        return None, None, None


# PackageFormat values of an encrypted / UWP-style package: installed under the protected
# WindowsApps folder, so the game files are not writable and can never be modded. The GDK
# formats (MSIXVC, XVC) install under XboxGames and are writable. Lowercased for comparison.
XBOX_PROTECTED_FORMATS = frozenset({"eappx", "eappxbundle", "appx", "appxbundle"})


def _catalog_has_packages(data):
    """True if any SKU in a v7.0/products response lists at least one package."""
    return any(
        (sku.get("Sku", {}).get("Properties", {}).get("Packages") or [])
        for sku in data["Product"].get("DisplaySkuAvailabilities", [])
    )


@functools.lru_cache(maxsize=None)
def _fetch_catalog_product(product_id):
    """v7.0/products response for an uppercase Store product ID, or None if the lookup
    fails. When the listing-page ID carries no package identity, or an identity with no
    packages on any SKU, the real product ID is resolved through storeedgefd and that
    product is returned instead; if no redirect exists the original response is returned
    as-is (it may still hold an identity, or none). Cached: identity and package-format
    callers share one network round trip per product."""
    try:
        data = http_get_json(f"{MS_STORE_CATALOG_API}/{product_id}?market=US&languages=en-us")
        if _parse_catalog_product(data)[0] and _catalog_has_packages(data):
            return data
    except Exception:
        return None
    try:
        edge_url = (f"{MS_STORE_EDGE_API}/{product_id}"
                    "?market=US&locale=en-us&deviceFamily=Windows.Desktop")
        identity = (http_get_json(edge_url).get("Payload") or {}).get("PrimaryPackageIdentity")
        real_id = identity.get("ProductId") if identity else None
        if real_id and real_id.upper() != product_id:
            return http_get_json(f"{MS_STORE_CATALOG_API}/{real_id}?market=US&languages=en-us")
    except Exception:
        pass
    return data


def _xbox_product(xbox_url_or_id):
    """Catalog response for a Store product ID or apps.microsoft.com/detail URL, or None."""
    m = _MS_STORE_PRODUCT_ID_RE.search((xbox_url_or_id or "").strip())
    return _fetch_catalog_product(m.group(1).upper()) if m else None


def fetch_xbox_package_formats(xbox_url_or_id):
    """PackageFormat values of the PC-launchable packages of a Microsoft Store product.

    Takes the same input as fetch_xbox_identity() and shares its redirect fallback.
    Only packages with a non-empty Applications array count: those are the ones that
    launch a game. A console-only XVC package alongside the PC one carries no
    Applications and is left out (middleearthshadowofwar lists EAppxBundle + a
    console XVC; only the EAppxBundle is the PC build).

    The format predicts moddability - see xbox_formats_protected(). Returns a set of
    format strings (e.g. {"MSIXVC"}); empty when the lookup failed or the product has
    no PC-launchable package (console-only, or none uploaded yet)."""
    data = _xbox_product(xbox_url_or_id)
    if not data:
        return set()
    try:
        return {
            pkg["PackageFormat"]
            for sku in data["Product"].get("DisplaySkuAvailabilities", [])
            for pkg in (sku.get("Sku", {}).get("Properties", {}).get("Packages") or [])
            if pkg.get("Applications") and pkg.get("PackageFormat")
        }
    except Exception:
        return set()


def xbox_formats_protected(formats):
    """True if every format in a fetch_xbox_package_formats() result is an encrypted /
    UWP-style one (XBOX_PROTECTED_FORMATS): the install lands in the protected
    WindowsApps folder and the game is unmoddable. False for an empty set - an unknown
    is surfaced, never silently ignored."""
    return bool(formats) and all(f.lower() in XBOX_PROTECTED_FORMATS for f in formats)


def _xbox_exec_key(app_id_or_path):
    """Fold an ApplicationId for comparison: path separators, dots and spaces are one
    separator, case ignored."""
    return re.sub(r"[\\/.\s]+", ".", app_id_or_path).lower()


def _xbox_product_by_family(family_name):
    """(Store product ID, title) for a package family name (`<identity>_<pubhash>`),
    or (None, None) when the catalog has no such package."""
    data = http_get_json(
        f"{MS_STORE_CATALOG_API}/lookup?market=US&languages=en-US"
        f"&alternateId=PackageFamilyName&value={urllib.parse.quote(family_name)}"
    )
    for product in data.get("Products") or []:
        titles = product.get("LocalizedProperties") or [{}]
        return product.get("ProductId"), titles[0].get("ProductTitle") or ""
    return None, None


def verify_xbox_identity(game_name, app_id, exec_name=None, pub_id=None, pcgw_title=None, base_game=True):
    """Check an XBOXAPP_ID (and its XBOXEXECNAME / XBOX_PUB_ID, when given) that is
    already filled in against the Microsoft Store catalog.

    Two routes to the Store product, because many extensions carry no XBOX_PUB_ID:
      1. pub_id given: look up the package family `<app_id>_<pub_id>` directly. That
         product's title is also compared with game_name, which is what catches an id
         copied from a sibling game.
      2. no pub_id, or route 1 found nothing: the Microsoft Store row of the game's
         PCGamingWiki page (pcgw_title) names the product. Sleeps PCGW_FETCH_INTERVAL
         first, since callers loop over many extensions.
    Either way the product's identity comes back through fetch_xbox_identity() and is
    compared field by field. base_game=False (XBOXAPP_ID_DEMO, _BFG, _MCE...) skips
    route 2 and the title comparison: a variant names a different product than the
    game's own PCGW page and title.

    Returns (status, detail):
      "ok"         the identity name matches, and the ApplicationId matches or cannot
                   be compared (Ubisoft/EA titles carry none, or the GDKStubGame
                   placeholder). detail = how it was found, "family" or "PCGW"
      "title"      route 1 only: identity resolves but the product title does not name
                   the game (detail = the title) - a copied id, or just Store naming
      "mismatch"   the product resolved but its identity name differs (detail = it)
      "pub"        identity matches, publisher hash differs (detail = the catalog's)
      "exec"       identity matches, ApplicationId differs (detail = the catalog's).
                   Separators are folded first: the catalog often lists the executable
                   path (`x64\\Game`) where the manifest Id has dots (`x64.Game`)
      "not-found"  pub_id was given but the family is not in the catalog and no PCGW
                   row names a product - the id or hash is probably wrong
      "unverifiable"  nothing to check against: no pub_id and no PCGW Microsoft Store
                   row, or the product carries no package identity (protected or
                   not-yet-uploaded titles)
      "error"      network/parse failure (detail = the message)
    """
    try:
        product_id, title, via = None, None, "family"
        if pub_id:
            product_id, title = _xbox_product_by_family(f"{app_id}_{pub_id}")
        if not product_id and pcgw_title and base_game:
            time.sleep(PCGW_FETCH_INTERVAL)
            product_id = parse_pcgw_availability(pcgw_page_wikitext(pcgw_title))["xbox"]
            title, via = None, "PCGW"
        if not product_id:
            return ("not-found", "") if pub_id else ("unverifiable", "")
        found_app, found_exec, found_pub = fetch_xbox_identity(product_id)
        if not found_app:
            return "unverifiable", "the catalog product carries no package identity"
        if found_app != app_id:
            return "mismatch", found_app
        if pub_id and found_pub and found_pub != pub_id:
            return "pub", found_pub
        if (found_exec and found_exec != "GDKStubGame" and exec_name
                and _xbox_exec_key(found_exec) != _xbox_exec_key(exec_name)):
            return "exec", found_exec
        if base_game and title is not None and not (
            store_title_matches(game_name, title) or is_edition_variant_title(game_name, title)
        ):
            return "title", title
        return "ok", via
    except Exception as err:  # network/parse failures must not abort the pass
        return "error", str(err)


# == JS source helpers =========================================================

def const_value(src, var_name):
    """Return the raw RHS of a const/let declaration, or None if absent.
    E.g. returns '"XXX"', 'null', '"https://..."'."""
    m = re.search(
        rf'(?:const|let)\s+{re.escape(var_name)}\s*=\s*(.+?)(?:\s*;|\s+//|$)',
        src, re.MULTILINE,
    )
    return m.group(1).strip() if m else None


def is_unset(value_str):
    """Return True if a const RHS value is "XXX" or 'XXX' (needs filling in)."""
    return value_str is not None and bool(re.match(r'^["\']XXX["\']$', value_str))


def is_missing(src, var_name):
    """Return True if no const/let declaration for var_name exists in src."""
    return not re.search(rf'(?:const|let)\s+{re.escape(var_name)}\s*=', src)


def set_or_insert(src, var_name, value, comment=None):
    """Set var_name to the string value: replace the literal on its existing
    const/let declaration (an "XXX" placeholder, null, or an earlier real value),
    or insert the declaration before `const spec = {` if no declaration line
    exists. value is a Python string (will be JSON-quoted in the output). comment
    is an optional trailing // comment, used only on an insert.

    Never adds a second declaration of a name that is already declared. Whether
    overwriting a real value is allowed is the caller's call (patch_extensions
    gates on --force / --force-pcgw first)."""
    literal = js_string_literal(value)
    if re.search(rf'^[ \t]*(?:const|let)\s+{re.escape(var_name)}\s*=', src, re.MULTILINE):
        return replace_const_rhs(src, var_name, literal)
    comment_str = f" //{comment}" if comment else ""
    new_line = f'const {var_name} = {literal};{comment_str}'
    insert_marker = re.search(r'^const\s+spec\s*=\s*\{', src, re.MULTILINE)
    if insert_marker:
        pos = insert_marker.start()
        return src[:pos] + new_line + "\n" + src[pos:]
    return src + "\n" + new_line + "\n"


def get_discovery_ids(src):
    """Parse the variable names referenced in the spec's discovery.ids array.
    Returns a list of variable name strings (e.g. ["STEAMAPP_ID", "EAAPP_ID"]).
    Falls back to ["STEAMAPP_ID"] if the block cannot be parsed.
    Strips JS comments so commented-out IDs are excluded.
    Matches both quoted ("discovery": {"ids": [...]}) and unquoted-key
    (discovery: {ids: [...]}) spellings. `ids:` may hold an inline array or a
    bare const name (`ids: DISCOVERY_IDS_ACTIVE`, the form most extensions use);
    a const name is resolved to that const's array."""
    m = re.search(
        r'"?discovery"?\s*:\s*\{.*?"?ids"?\s*:\s*(?:\[([^\]]*)\]|([A-Za-z_]\w*))',
        src, re.DOTALL,
    )
    if not m:
        return ['STEAMAPP_ID']
    ids_block = m.group(1)
    if ids_block is None:
        ids_block = const_array_value(src, m.group(2))
        if ids_block is None:
            return ['STEAMAPP_ID']
    ids_block = re.sub(r'/\*.*?\*/', '', ids_block, flags=re.DOTALL)
    ids_block = re.sub(r'//[^\n]*', '', ids_block)
    names = re.findall(r'\b([A-Z_][A-Z0-9_]+)\b', ids_block)
    return names if names else ['STEAMAPP_ID']


# Canonical order for store IDs added to DISCOVERY_IDS_ACTIVE: Steam (the scaffold
# base) first, then GOG, Epic, Xbox, then the Demo/other tail. A fresh scaffold
# starts as [STEAMAPP_ID], so appending the resolved IDs in this order yields the
# canonical array. Pre-existing out-of-order arrays are left alone here - that is
# a separate audit/cleanup concern, not something to churn on every scaffold run.
DISCOVERY_ID_APPEND_ORDER = (
    "GOGAPP_ID", "EPICAPP_ID", "XBOXAPP_ID", "STEAMAPP_ID_DEMO", "UPLAYAPP_ID", "EAAPP_ID",
)


def add_to_discovery_ids(src):
    """Add store ID variables to DISCOVERY_IDS_ACTIVE as needed.

    Reads each store ID constant directly from src. A variable is added only
    if its current value is a real resolved ID (not null, '', or 'XXX') and
    it is not already present in the array (a commented-out entry counts as
    present, so a deliberately parked store stays parked). A constant parked by
    a store-id audit-skip marker is never added either, so a port or hand edit
    that drops the commented entry cannot bring the store back on the next
    release (release_extension.py runs this on every release).

    Handled variables are appended in DISCOVERY_ID_APPEND_ORDER: GOGAPP_ID,
    EPICAPP_ID, XBOXAPP_ID, then the Demo/other tail STEAMAPP_ID_DEMO,
    UPLAYAPP_ID, EAAPP_ID. Applied to a fresh [STEAMAPP_ID] scaffold this gives
    the canonical order Steam, GOG, Epic, Xbox, Demo/other.

    Returns the updated source string.
    """
    def _append(s, var_name):
        m = re.search(r'const\s+DISCOVERY_IDS_ACTIVE\s*=\s*\[', s)
        if not m:
            return s
        open_pos = m.end() - 1
        masked = mask_comments_and_strings(s)
        close_pos = find_matching_bracket(masked, open_pos)
        if close_pos is None or re.search(rf'\b{re.escape(var_name)}\b', s[open_pos + 1:close_pos]):
            return s
        # Splice after the last real element, found on the comment-masked copy, so
        # a trailing comma and a trailing `// note` both stay where they are. An
        # empty array takes the name alone: appending ", NAME" to "[]" yields
        # "[, NAME]", a sparse array whose first element is a hole - valid JS that
        # survives node --check while feeding undefined to discovery. A trailing
        # comma kept after the last element is why this is not a plain
        # "insert before ]".
        pieces = split_top_level_masked(masked, open_pos + 1, close_pos)
        if not pieces:
            return s[:open_pos + 1] + var_name + s[open_pos + 1:]
        last_end = pieces[-1][1]
        return s[:last_end] + ", " + var_name + s[last_end:]

    def _has_real_value(s, var_name):
        v = const_value(s, var_name)
        return is_real_value(v)

    for var in DISCOVERY_ID_APPEND_ORDER:
        if _has_real_value(src, var) and not is_store_id_parked(src, var):
            src = _append(src, var)

    return src


def find_fn_end(src, fn_match_end):
    """Return index just past the closing '}' of the JS function whose opening
    '{' is at fn_match_end - 1. Returns -1 if the brace is never closed."""
    brace_depth = 0
    idx = fn_match_end - 1  # position of the opening '{'
    while idx < len(src):
        if src[idx] == '{':
            brace_depth += 1
        elif src[idx] == '}':
            brace_depth -= 1
            if brace_depth == 0:
                return idx + 1
        idx += 1
    return -1


# Standard context.registerAction entries injected by new_template.py and patch_extensions.py.
# Each tuple: (label, commented_out: bool, code: str[, detect_key: str])
# detect_key overrides the default exact-label check used to decide whether the action already exists.
REGISTER_ACTIONS = [
    (
        'Open Config Folder',
        True,  # commented out by default
        "  /*context.registerAction('mod-icons', 300, 'open-ext', {}, 'Open Config Folder', () => {\n"
        "    try {\n"
        "      window.api.shell.openFile(CONFIG_PATH);\n"
        "    } catch (err) {\n"
        "      context.api.showErrorNotification('Failed to open the file or folder', err, { allowReport: false });\n"
        "    }\n"
        "    }, () => {\n"
        "      const state = context.api.getState();\n"
        "      const gameId = selectors.activeGameId(state);\n"
        "      return gameId === GAME_ID;\n"
        "  }); //*/\n",
        'Open Config',  # match any 'Open Config ...' variant
    ),
    (
        'Open Save Folder',
        True,  # commented out by default
        "  /*context.registerAction('mod-icons', 300, 'open-ext', {}, 'Open Save Folder', () => {\n"
        "    try {\n"
        "      window.api.shell.openFile(SAVE_PATH);\n"
        "    } catch (err) {\n"
        "      context.api.showErrorNotification('Failed to open the file or folder', err, { allowReport: false });\n"
        "    }\n"
        "    }, () => {\n"
        "      const state = context.api.getState();\n"
        "      const gameId = selectors.activeGameId(state);\n"
        "      return gameId === GAME_ID;\n"
        "  }); //*/\n",
        'Open Save',  # match any 'Open Save ...' variant
    ),
    (
        'Open PCGamingWiki Page',
        False,
        "  context.registerAction('mod-icons', 300, 'open-ext', {}, 'Open PCGamingWiki Page', () => {\n"
        "    try {\n"
        "      window.api.shell.openUrl(PCGAMINGWIKI_URL);\n"
        "    } catch (err) {\n"
        "      context.api.showErrorNotification('Failed to open the URL', err, { allowReport: false });\n"
        "    }\n"
        "  }, () => {\n"
        "    const state = context.api.getState();\n"
        "    const gameId = selectors.activeGameId(state);\n"
        "    return gameId === GAME_ID;\n"
        "  });\n",
    ),
    (
        'Open Nexus Mods Page',
        False,
        "  context.registerAction('mod-icons', 300, 'open-ext', {}, 'Open Nexus Mods Page', () => {\n"
        "    try {\n"
        "      window.api.shell.openUrl(`https://www.nexusmods.com/${GAME_ID}/mods`);\n"
        "    } catch (err) {\n"
        "      context.api.showErrorNotification('Failed to open the URL', err, { allowReport: false });\n"
        "    }\n"
        "  }, () => {\n"
        "    const state = context.api.getState();\n"
        "    const gameId = selectors.activeGameId(state);\n"
        "    return gameId === GAME_ID;\n"
        "  });\n",
        'Open Nexus Mods Page',  # match the per-domain variants too (gzdoom's "Open Nexus Mods Page (Doom)")
    ),
    (
        'Open SteamDB Page',
        False,
        "  context.registerAction('mod-icons', 300, 'open-ext', {}, 'Open SteamDB Page', () => {\n"
        "    try {\n"
        "      window.api.shell.openUrl(STEAMDB_URL);\n"
        "    } catch (err) {\n"
        "      context.api.showErrorNotification('Failed to open the URL', err, { allowReport: false });\n"
        "    }\n"
        "  }, () => {\n"
        "    const state = context.api.getState();\n"
        "    const gameId = selectors.activeGameId(state);\n"
        "    return gameId === GAME_ID;\n"
        "  });\n",
    ),
    (
        'View Changelog',
        False,
        "  context.registerAction('mod-icons', 300, 'open-ext', {}, 'View Changelog', () => {\n"
        "    const openPath = path.join(__dirname, 'CHANGELOG.md');\n"
        "    try {\n"
        "      window.api.shell.openFile(openPath);\n"
        "    } catch (err) {\n"
        "      context.api.showErrorNotification('Failed to open the file or folder', err, { allowReport: false });\n"
        "    }\n"
        "    }, () => {\n"
        "      const state = context.api.getState();\n"
        "      const gameId = selectors.activeGameId(state);\n"
        "      return gameId === GAME_ID;\n"
        "  });\n",
    ),
    (
        'Submit Bug Report',
        False,
        "  context.registerAction('mod-icons', 300, 'open-ext', {}, 'Submit Bug Report', () => {\n"
        "    try {\n"
        "      window.api.shell.openUrl(`${EXTENSION_URL}?tab=bugs`);\n"
        "    } catch (err) {\n"
        "      context.api.showErrorNotification('Failed to open the URL', err, { allowReport: false });\n"
        "    }\n"
        "  }, () => {\n"
        "    const state = context.api.getState();\n"
        "    const gameId = selectors.activeGameId(state);\n"
        "    return gameId === GAME_ID;\n"
        "  });\n",
    ),
    (
        'Open Downloads Folder',
        False,
        "  context.registerAction('mod-icons', 300, 'open-ext', {}, 'Open Downloads Folder', () => {\n"
        "    try {\n"
        "      window.api.shell.openFile(DOWNLOAD_FOLDER);\n"
        "    } catch (err) {\n"
        "      context.api.showErrorNotification('Failed to open the file or folder', err, { allowReport: false });\n"
        "    }\n"
        "  }, () => {\n"
        "    const state = context.api.getState();\n"
        "    const gameId = selectors.activeGameId(state);\n"
        "    return gameId === GAME_ID;\n"
        "  });\n",
    ),
]


def find_fn_body(src, func_start):
    """Return (body_start, body_end) where src[body_start:body_end] is the function
    body content between braces (exclusive). func_start is the index of the function
    declaration keyword. Returns (None, None) on failure."""
    brace_pos = src.find('{', func_start)
    if brace_pos == -1:
        return None, None
    depth = 0
    for i in range(brace_pos, len(src)):
        if src[i] == '{':
            depth += 1
        elif src[i] == '}':
            depth -= 1
            if depth == 0:
                return brace_pos + 1, i
    return None, None


# == Extended JS source helpers ================================================

# Canonical placeholder pattern: "XXX", 'XXX', "XXX.exe", "XXX_Demo", etc.
XXX_PATTERN = re.compile(r"""^["']XXX(?:[._][A-Za-z0-9]+)*["']$""")


def is_placeholder_value(rhs):
    """Return True if rhs is a placeholder value ("XXX", "XXX.exe", "XXX_Demo", etc.)."""
    if rhs is None:
        return False
    return bool(XXX_PATTERN.match(rhs.strip()))


def is_real_value(v):
    """Return True if v is a filled-in, non-empty, non-placeholder value.

    Returns False for: None, empty string, quoted empty string, 'XXX*' placeholders,
    'null', 'N/A', and JS template refs like '${...}'."""
    if v is None:
        return False
    s = str(v).strip()
    if not s or s in ("null", "N/A"):
        return False
    if re.match(r'^["\']["\']$', s):
        return False
    if is_placeholder_value(s):
        return False
    if s.startswith('${'):
        return False
    return True


def find_placeholder_vars(src):
    """Return a list of const/let variable names whose RHS is a placeholder value.

    A placeholder is any value matched by is_placeholder_value (XXX*, N/A, etc.)
    or is_unset. Useful for reporting leftover unset fields after extension creation."""
    found = []
    for m in re.finditer(
        r'^[ \t]*(?:const|let)\s+(\w+)\s*=\s*(["\'][^"\']*["\'])',
        src, re.MULTILINE,
    ):
        rhs = m.group(2)
        if is_placeholder_value(rhs) or is_unset(rhs):
            found.append(m.group(1))
    return found


def const_decl_match(src, name):
    """Return the re.Match for the const/let declaration line of name, or None.

    Useful for line-position edits — m.start()/m.end() give the declaration bounds."""
    return re.search(
        rf'^[ \t]*(?:const|let)\s+{re.escape(name)}\s*=\s*.+?(?:\s*;|\s+//|$)',
        src, re.MULTILINE,
    )


def _scan_to_close(src, open_pos, open_ch, close_ch):
    """Return content between open_ch and close_ch starting at open_pos using depth tracking.
    Returns None if unbalanced."""
    depth = 0
    start = None
    for i in range(open_pos, len(src)):
        if src[i] == open_ch:
            depth += 1
            if start is None:
                start = i + 1
        elif src[i] == close_ch:
            depth -= 1
            if depth == 0:
                return src[start:i]
    return None


def const_array_value(src, name):
    """Return the raw array content (between [ and ]) for `const NAME = [...]`.
    Uses bracket-depth scanning to handle nested arrays. Returns None if not found."""
    m = re.search(rf'(?:const|let)\s+{re.escape(name)}\s*=\s*\[', src)
    if not m:
        return None
    return _scan_to_close(src, m.end() - 1, '[', ']')



def find_js_function(src, name):
    """Return (fn_start, body_start, body_end) for the named JS function.

    fn_start: start of the function keyword (or const/let for arrow functions).
    body_start: index just after the opening '{'.
    body_end: index of the closing '}'.
    Returns (None, None, None) if not found."""
    m = re.search(rf'(?:async\s+)?function\s+{re.escape(name)}\s*\(', src)
    if not m:
        m = re.search(
            rf'(?:const|let)\s+{re.escape(name)}\s*=\s*(?:async\s+)?(?:\([^)]*\)|\w+)\s*=>\s*\{{',
            src,
        )
        if not m:
            return None, None, None
    fn_start = m.start()
    body_start, body_end = find_fn_body(src, m.start())
    return fn_start, body_start, body_end


def extract_index_header(src):
    """Read Name, Version, and Date fields from an index.js header comment block.
    Returns a dict with any of 'name', 'version', 'date' present in src (missing
    fields are simply absent from the dict, never set to None)."""
    fields = {}
    m = re.search(r'^[/*\s]*Name:\s*(.+?)\s+Vortex Extension', src, flags=re.MULTILINE)
    if m:
        fields['name'] = m.group(1)
    m = re.search(r'^[/*\s]*Version:\s*(\S+)', src, flags=re.MULTILINE)
    if m:
        fields['version'] = m.group(1)
    m = re.search(r'^[/*\s]*Date:\s*(\S+)', src, flags=re.MULTILINE)
    if m:
        fields['date'] = m.group(1)
    return fields


def update_index_header(src, *, name=None, version=None, date=None):
    """Update Name, Version, and/or Date fields in the index.js header comment block.
    Pass None to leave a field unchanged. Returns updated source string."""
    if name is not None:
        src = re.sub(
            r'^([/*\s]*Name:\s*).+?(\s+Vortex Extension)',
            rf'\g<1>{name}\g<2>', src, flags=re.MULTILINE,
        )
    if version is not None:
        src = re.sub(r'^([/*\s]*Version:\s*)\S+', rf'\g<1>{version}', src, flags=re.MULTILINE)
    if date is not None:
        src = re.sub(r'^([/*\s]*Date:\s*)\S+', rf'\g<1>{date}', src, flags=re.MULTILINE)
    return src


def inject_register_actions(src):
    """Inject missing standard context.registerAction calls into applyGame().
    Returns (new_src, missing_labels) where missing_labels is a list of the
    injected action label strings (empty list if nothing was injected)."""
    m = re.search(r'\nfunction applyGame\b[^{]*\{|\nasync function applyGame\b[^{]*\{', src)
    if not m:
        return src, []
    fn_end = find_fn_end(src, m.end())
    if fn_end == -1:
        return src, []
    has_combined = 'Open Config/Save' in src
    live_src = strip_js_comments(src)
    missing_code = []
    missing_labels = []
    for label, commented, code, *rest in REGISTER_ACTIONS:
        # A live button whose *_URL constant the extension never declares (no STEAMDB_URL
        # in a game that is not on Steam) would throw on click - leave it out. A declaration
        # that is commented out does not count.
        if not commented and any(
            not re.search(rf'\b(?:const|let)\s+{c}\b', live_src)
            for c in set(re.findall(r'\b[A-Z][A-Z0-9_]*_URL\b', code))
        ):
            continue
        if rest:
            present = rest[0] in src
        else:
            # Quote-agnostic: games are oxfmt double-quoted, the snippets above single-quoted
            present = re.search(r'''["'`]''' + re.escape(label) + r'''["'`]''', src) is not None
        if not present:
            if has_combined and label in ('Open Config Folder', 'Open Save Folder'):
                continue
            missing_code.append(code)
            missing_labels.append(label)
    if not missing_labels:
        return src, []
    block = '\n'
    if '//register actions' not in src:
        block += '  //register actions\n'
    block += ''.join(missing_code)
    return src[:fn_end - 1] + block + src[fn_end - 1:], missing_labels


# == JS symbol table ===========================================================

def build_js_symbol_table(src):
    """Build a simple {name: value} dict of resolved string constants from index.js source.

    Handles:
      - String literals:   const FOO = "bar"  or  const FOO = 'bar'
      - Template literals: const FOO = `${OTHER}suffix`
      - path.join():       const FOO = path.join("a", "b")  -> "a/b"
      - Variable refs:     const FOO = OTHER_VAR
    Multi-pass to resolve chained references.
    """
    table = {}

    # Pass 1: collect all literal string constants (trailing semicolon optional)
    for m in re.finditer(
        r'^(?:const|let)\s+(\w+)\s*=\s*(["`\'])(.*?)\2\s*;?',
        src, re.MULTILINE
    ):
        table[m.group(1)] = m.group(3)

    # Pass 2: resolve template literals `${VAR}suffix` or `prefix${VAR}`
    for m in re.finditer(
        r'^(?:const|let)\s+(\w+)\s*=\s*`(.*?)`\s*;?',
        src, re.MULTILINE
    ):
        name = m.group(1)
        template = m.group(2)
        resolved = re.sub(
            r'\$\{(\w+)\}',
            lambda r: table.get(r.group(1), r.group(0)),
            template
        )
        if '${' not in resolved:
            table[name] = resolved

    # Pass 3: collect path.join(...) constants, resolving variable refs from table
    for m in re.finditer(
        r'^(?:const|let)\s+(\w+)\s*=\s*path\.join\((.+?)\)\s*;?',
        src, re.MULTILINE
    ):
        name = m.group(1)
        args_str = m.group(2)
        parts = []
        for arg in re.split(r',', args_str):
            arg = arg.strip()
            qm = re.match(r'^["\']([^"\']*)["\']$', arg)
            if qm:
                parts.append(qm.group(1))
                continue
            tm = re.match(r'^`(.*)`$', arg)
            if tm:
                resolved = re.sub(
                    r'\$\{(\w+)\}',
                    lambda r: table.get(r.group(1), r.group(0)),
                    tm.group(1)
                )
                if '${' not in resolved:
                    parts.append(resolved)
                continue
            if re.match(r'^\w+$', arg) and arg in table:
                parts.append(table[arg])
                continue
            parts = None
            break
        if parts:
            table[name] = "/".join(parts)

    # Pass 4: resolve variable-to-variable refs
    for m in re.finditer(
        r'^(?:const|let)\s+(\w+)\s*=\s*(\w+)\s*;?',
        src, re.MULTILINE
    ):
        name, ref = m.group(1), m.group(2)
        if name not in table and ref in table:
            table[name] = table[ref]

    return table


# == Image download helpers ====================================================

def _steam_icon_search(appid, game_name):
    """Return the Steam CDN icon URL for exec.png fetching, or None."""
    try:
        data = json.loads(http_get(
            f"https://store.steampowered.com/api/appdetails?appids={appid}"
        ))
        if data.get(str(appid), {}).get("success"):
            game_name = data[str(appid)]["data"]["name"]
    except Exception:
        pass

    clean = game_name.encode("ascii", "ignore").decode()
    clean = re.sub(r"[:\-]", " ", clean)
    clean = re.sub(
        r"\b(Deluxe|Gold|Complete|Definitive|Enhanced|Remastered|Ultimate|"
        r"Standard|Premium|Legendary|Anniversary|Director.s Cut|"
        r"Game of the Year|GOTY|Edition|Collection|Bundle)\b.*",
        "", clean, flags=re.IGNORECASE,
    ).strip()

    try:
        url = "https://steamcommunity.com/actions/SearchApps/{}".format(
            urllib.parse.quote(clean)
        )
        results = json.loads(http_get(url))
        for r in results:
            if str(r.get("appid")) == str(appid):
                return r.get("icon")
    except Exception:
        pass
    return None


def download_exec_icon(appid, game_name, out_path):
    """Download and save a 64x64 exec.png.

    Tries in order:
    1. Steam CDN icon via exact appid match in SearchApps results
    2. SteamGridDB icons endpoint (requires STEAMGRIDDB_API_KEY env var)
    """
    from io import BytesIO
    from PIL import Image

    icon_url = _steam_icon_search(appid, game_name)
    if icon_url:
        try:
            try:
                data = http_get_bytes(icon_url.replace(".jpg", "_full.jpg"))
                source = "Steam CDN 184x184"
            except Exception:
                data = http_get_bytes(icon_url)
                source = "Steam CDN 32x32"
            img = Image.open(BytesIO(data)).convert("RGB")
            img = img.resize((64, 64), Image.LANCZOS)
            img.save(out_path, "PNG")
            return True, source
        except Exception as e:
            print(f"    Steam CDN error: {e}")

    sgdb_key = get_api_key("STEAMGRIDDB_API_KEY")
    if sgdb_key:
        try:
            url = f"https://www.steamgriddb.com/api/v2/icons/steam/{appid}"
            resp = json.loads(http_get(url, {"Authorization": f"Bearer {sgdb_key}"}))
            icons = resp.get("data", [])
            if icons:
                img_data = http_get_bytes(icons[0]["url"])
                img = Image.open(BytesIO(img_data)).convert("RGB")
                img = img.resize((64, 64), Image.LANCZOS)
                img.save(out_path, "PNG")
                return True, "SteamGridDB icon"
        except Exception as e:
            print(f"    SteamGridDB icon error: {e}")

    return False, None


def _crop_resize(img, w_out, h_out):
    """Center-crop img to the target aspect ratio, then resize to (w_out, h_out) with LANCZOS."""
    from PIL import Image
    w, h = img.size
    target_ratio = w_out / h_out
    current_ratio = w / h
    if current_ratio > target_ratio:
        new_w = int(h * target_ratio)
        left = (w - new_w) // 2
        img = img.crop((left, 0, left + new_w, h))
    elif current_ratio < target_ratio:
        new_h = int(w / target_ratio)
        top = (h - new_h) // 2
        img = img.crop((0, top, w, top + new_h))
    return img.resize((w_out, h_out), Image.LANCZOS)


def download_cover_art(appid, game_name, out_path, sgdb_key=None):
    """Download and save a 640x360 cover art JPG with no title text.

    All sources used are strictly title-free. Sources with baked-in title text
    (Steam capsule, Steam header, SteamGridDB alternate/white_logo grids) are
    never used.

    Priority order:
    1. SteamGridDB 920x430 grid, no_logo style only -native aspect ratio, no text
    2. SteamGridDB heroes -title-free wide art, center-cropped from 3:1 to 16:9
    3. Steam library_hero.jpg -title-free wide art, center-cropped from 3:1 to 16:9
    """
    from io import BytesIO
    from PIL import Image

    img_data = None
    source = None

    if sgdb_key:
        try:
            url = f"https://www.steamgriddb.com/api/v2/grids/steam/{appid}?dimensions=920x430&styles=no_logo"
            resp = json.loads(http_get(url, {"Authorization": f"Bearer {sgdb_key}"}))
            grids = resp.get("data", [])
            if grids:
                best = sorted(grids, key=lambda x: x.get("width", 0), reverse=True)[0]
                img_data = http_get_bytes(best["url"])
                source = "SteamGridDB grid 920x430 no_logo"
        except Exception as e:
            print(f"    SteamGridDB grid error: {e}")

    if not img_data and sgdb_key:
        try:
            url = f"https://www.steamgriddb.com/api/v2/heroes/steam/{appid}"
            resp = json.loads(http_get(url, {"Authorization": f"Bearer {sgdb_key}"}))
            heroes = resp.get("data", [])
            if heroes:
                best = sorted(heroes, key=lambda x: x.get("width", 0), reverse=True)[0]
                img_data = http_get_bytes(best["url"])
                source = f"SteamGridDB hero ({best.get('width')}x{best.get('height')}) [cropped]"
        except Exception as e:
            print(f"    SteamGridDB hero error: {e}")

    if not img_data:
        try:
            url = f"https://cdn.fastly.steamstatic.com/steam/apps/{appid}/library_hero.jpg"
            img_data = http_get_bytes(url)
            source = "Steam library_hero.jpg [cropped]"
        except Exception as e:
            print(f"    Steam library_hero error: {e}")

    if not img_data:
        return False, None

    img = Image.open(BytesIO(img_data)).convert("RGB")
    img = _crop_resize(img, 640, 360)
    img.save(out_path, "JPEG", quality=92)
    return True, source


def download_title_image(appid, game_name, out_path, sgdb_key=None,
                         hero_id=None, logo_id=None):
    """Download and save a 1920x1080 title image (with game logo/title text).

    Priority order:
    1. SteamGridDB hero + logo composite -hero as background, logo centered in
       the lower portion (Steam library convention). Requires STEAMGRIDDB_API_KEY.
       Heroes and logos prefer is_official=True; logos exclude white/black styles.
    2. SteamGridDB 920x430 grid (no style filter -usually has title text baked in).
       Prefers is_official=True, sorted by score. Requires STEAMGRIDDB_API_KEY.
    3. Steam capsule_616x353.jpg -official art, always has title text. No key needed.

    hero_id: if given, use that specific SteamGridDB hero asset
        (https://www.steamgriddb.com/hero/<id>) as the background instead of the
        best hero auto-picked for appid.
    logo_id: if given, use that specific SteamGridDB logo asset
        (https://www.steamgriddb.com/logo/<id>) instead of the best auto-picked
        logo for appid.
    A pinned hero_id or logo_id never falls back to the grid/capsule art: if the composite
    cannot be built the call returns (False, None) and out_path is left untouched, rather
    than overwriting a deliberately chosen image with unrelated art.
    """
    from io import BytesIO
    from PIL import Image

    result_img = None
    source = None

    def _en(items):
        en = [i for i in items if i.get("language", "en") in ("en", "all")]
        return en if en else items

    def _pick(items, sort_key="score"):
        official = [i for i in items if i.get("is_official", False)]
        pool = official if official else items
        return sorted(pool, key=lambda x: x.get(sort_key, 0), reverse=True)[0]

    if sgdb_key:
        hero_data = None
        logo_data = None

        try:
            if hero_id:
                url = f"https://www.steamgriddb.com/api/v2/heroes/{hero_id}"
                resp = json.loads(http_get(url, {"Authorization": f"Bearer {sgdb_key}"}))
                hero = resp.get("data")
                if hero:
                    hero_data = http_get_bytes(hero["url"])
            else:
                url = f"https://www.steamgriddb.com/api/v2/heroes/steam/{appid}"
                resp = json.loads(http_get(url, {"Authorization": f"Bearer {sgdb_key}"}))
                heroes = resp.get("data", [])
                if heroes:
                    hero_data = http_get_bytes(_pick(_en(heroes), "width")["url"])
        except Exception as e:
            print(f"    SteamGridDB hero error: {e}")

        try:
            if logo_id:
                url = f"https://www.steamgriddb.com/api/v2/logos/{logo_id}"
                resp = json.loads(http_get(url, {"Authorization": f"Bearer {sgdb_key}"}))
                logo = resp.get("data")
                if logo:
                    logo_data = http_get_bytes(logo["url"])
            else:
                url = f"https://www.steamgriddb.com/api/v2/logos/steam/{appid}"
                resp = json.loads(http_get(url, {"Authorization": f"Bearer {sgdb_key}"}))
                logos = resp.get("data", [])
                if logos:
                    colored = [l for l in _en(logos) if l.get("style", "") not in ("white", "black")]
                    pool = colored if colored else _en(logos)
                    logo_data = http_get_bytes(_pick(pool, "score")["url"])
        except Exception as e:
            print(f"    SteamGridDB logo error: {e}")

        if hero_data and logo_data:
            try:
                hero = _crop_resize(Image.open(BytesIO(hero_data)).convert("RGB"), 1920, 1080)

                logo = Image.open(BytesIO(logo_data)).convert("RGBA")
                # Scale logo to a target fraction of the image width (upscaling
                # small native logos too), capped by a max height fraction so
                # tall/square logos don't dominate. thumbnail() only shrinks, so
                # small logos stayed tiny -- use an explicit resize instead.
                lw, lh = logo.size
                scale = min(1920 * TITLE_LOGO_WIDTH_FRAC / lw,
                            1080 * TITLE_LOGO_HEIGHT_FRAC / lh)
                lw, lh = int(lw * scale), int(lh * scale)
                logo = logo.resize((lw, lh), Image.LANCZOS)

                x = (1920 - lw) // 2
                y = int(1080 * 0.88) - lh

                hero.paste(logo, (x, y), mask=logo.split()[3])
                result_img = hero
                source = "SteamGridDB hero + logo composite"
            except Exception as e:
                print(f"    Composite error: {e}")

    if result_img is None and (hero_id or logo_id):
        return False, None

    if result_img is None and sgdb_key:
        try:
            url = f"https://www.steamgriddb.com/api/v2/grids/steam/{appid}?dimensions=920x430"
            resp = json.loads(http_get(url, {"Authorization": f"Bearer {sgdb_key}"}))
            grids = resp.get("data", [])
            if grids:
                raw = http_get_bytes(_pick(_en(grids), "score")["url"])
                result_img = Image.open(BytesIO(raw)).convert("RGB")
                source = "SteamGridDB grid 920x430 [upscaled]"
        except Exception as e:
            print(f"    SteamGridDB grid error: {e}")

    if result_img is None:
        try:
            url = f"https://cdn.fastly.steamstatic.com/steam/apps/{appid}/capsule_616x353.jpg"
            raw = http_get_bytes(url)
            result_img = Image.open(BytesIO(raw)).convert("RGB")
            source = "Steam capsule_616x353.jpg [upscaled]"
        except Exception as e:
            print(f"    Steam capsule error: {e}")

    if result_img is None:
        return False, None

    if source != "SteamGridDB hero + logo composite":
        result_img = _crop_resize(result_img, 1920, 1080)

    result_img.save(out_path, "JPEG", quality=92)
    return True, source


def download_banner_image(appid, game_id, out_path, sgdb_key):
    """Download the official SteamGridDB hero at full size. No crop or resize.

    Prefers is_official=True heroes, sorted by resolution. Returns (ok, source)."""
    from io import BytesIO
    from PIL import Image

    try:
        url = f"https://www.steamgriddb.com/api/v2/heroes/steam/{appid}"
        resp = json.loads(http_get(url, {"Authorization": f"Bearer {sgdb_key}"}))
        heroes = resp.get("data", [])
        if not heroes:
            return False, None
        official = [h for h in heroes if h.get("is_official", False)]
        pool = official if official else heroes
        best = sorted(pool, key=lambda x: x.get("width", 0), reverse=True)[0]
        img_data = http_get_bytes(best["url"])
    except Exception as e:
        print(f"    SteamGridDB hero error: {e}")
        return False, None

    img = Image.open(BytesIO(img_data)).convert("RGB")
    img.save(out_path, "JPEG", quality=95)
    hero_id = best.get("id", "unknown")
    w, h = img.size
    source = f"SteamGridDB hero ({w}x{h}) - https://www.steamgriddb.com/hero/{hero_id}"
    return True, source


# == SVG path data =============================================================

# Tokenizers for SVG path data ("M12 2L2 22h20z"), shared by render_svg.py (draws a path) and
# svg_to_mdi.py (rescales one into a 24x24 viewBox). COMMAND_RE yields (command, raw argument
# text) pairs; NUMBER_RE splits the argument text, including compact forms such as ".5.5" and
# "1e-3". Arc flags written without separators ("a1 1 0 011 1") are not split - neither consumer
# has met them in a vendor SVG.
SVG_PATH_NUMBER_RE = re.compile(r"[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?")
SVG_PATH_COMMAND_RE = re.compile(r"([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)")


# == Image resize helpers ======================================================

def resize_images_to(paths_and_labels, target_wh, *, fmt='JPEG', quality=95, dry_run=False):
    """Resize images that don't match the target dimensions.

    paths_and_labels: iterable of (img_path, label) tuples.
    target_wh: (width, height) tuple.
    fmt: 'JPEG' or 'PNG'.
    quality: JPEG quality (ignored for PNG).
    dry_run: if True, print what would be done without writing files.

    Returns (resized, already_correct, missing) counts.
    Raises ImportError if Pillow is not installed (caller should catch)."""
    from PIL import Image
    target = tuple(target_wh)
    tw, th = target
    resized = already = missing = 0
    for img_path, label in paths_and_labels:
        if not os.path.isfile(img_path):
            missing += 1
            continue
        try:
            with Image.open(img_path) as img:
                size = img.size
                if size == target:
                    already += 1
                    continue
                prefix = '[DRY RUN] ' if dry_run else ''
                print(f"  {prefix}[{label}] {size[0]}x{size[1]} -> {tw}x{th}")
                if not dry_run:
                    mode = 'RGB' if fmt == 'JPEG' else 'RGBA'
                    resized_img = img.convert(mode).resize(target, Image.LANCZOS)
                    kw = {'quality': quality} if fmt == 'JPEG' else {}
                    resized_img.save(img_path, fmt, **kw)
        except Exception as e:
            print(f"  [{label}] SKIP - could not process: {e}")
            continue
        resized += 1
    return resized, already, missing


def resize_pngs_in_dirs(folders, dry_run=False):
    """Resize all non-64x64 PNGs in the given folders to 64x64 using Pillow.
    Skips folders that do not exist. Prints a summary line."""
    try:
        from PIL import Image  # noqa: F401 — import check only; resize_images_to imports again
    except ImportError:
        print("PNG resize skipped -- Pillow not installed (pip install Pillow)\n")
        return
    pairs = []
    for folder in folders:
        if not os.path.isdir(folder):
            continue
        folder_name = os.path.basename(folder)
        for png in sorted(f for f in os.listdir(folder) if f.lower().endswith('.png')):
            pairs.append((os.path.join(folder, png), f"{folder_name}/{png}"))
    if not pairs:
        return
    r, a, _ = resize_images_to(pairs, (64, 64), fmt='PNG', dry_run=dry_run)
    print(f"\nPNG resize: {r} resized, {a} already 64x64.\n")


# == Node / repo helpers =======================================================

def _run_node_generator(script, args):
    """Run a Node doc generator from the repo root. Returns (ok: bool, detail: str).

    detail is the generator's stderr; when that is empty on a failure it falls back to the
    generator's own per-folder ERR/ERROR/SKIP lines, which both generators print on STDOUT
    (only a bad id or a crash reaches stderr), so a failed run is never reported with no
    reason."""
    result = subprocess.run(
        ["node", script] + list(args),
        cwd=REPO_ROOT, capture_output=True, text=True,
        encoding="utf-8", errors="replace",
    )
    detail = result.stderr.strip()
    if not detail and result.returncode != 0:
        detail = "\n".join(
            line.strip() for line in result.stdout.splitlines()
            if line.strip().startswith(("ERR", "SKIP"))
        )
    return result.returncode == 0, detail


def run_generate_explained(game_id):
    """Run generate_explained.js for game_id. Returns (ok: bool, detail: str)."""
    return _run_node_generator("generate_explained.js", [game_id])


def run_generate_explained_batch(game_ids):
    """Run generate_explained.js for multiple game IDs in a single node invocation.
    Returns (ok: bool, detail: str). No-op (ok=True) for empty input."""
    if not game_ids:
        return True, ""
    return _run_node_generator("generate_explained.js", game_ids)


def run_generate_notes(game_id):
    """Run generate_notes.js for game_id. Returns (ok: bool, detail: str)."""
    return _run_node_generator("generate_notes.js", [game_id])


def run_generate_notes_batch(game_ids):
    """Run generate_notes.js for multiple game IDs in a single node invocation.
    Returns (ok: bool, detail: str). No-op (ok=True) for empty input."""
    if not game_ids:
        return True, ""
    return _run_node_generator("generate_notes.js", game_ids)


def run_generate_description_batch(game_ids):
    """Run generate_notes.js --description for multiple game IDs in a single node
    invocation, refreshing the "Mod Installation Notes" and "Supported Versions" lists
    inside each extension's DESCRIPTION.bbcode (the Nexus mod page description) and
    scaffolding that file for extensions that do not have one yet. Everything else on an
    existing page is left as the author wrote it.
    Returns (ok: bool, detail: str). No-op (ok=True) for empty input."""
    if not game_ids:
        return True, ""
    return _run_node_generator("generate_notes.js", ["--description"] + list(game_ids))


def node_check(path):
    """Run `node --check` on a JS file. Returns (ok: bool, stderr: str)."""
    result = subprocess.run(
        ["node", "--check", path],
        capture_output=True, text=True,
        encoding="utf-8", errors="replace",
    )
    return result.returncode == 0, result.stderr.strip()


def lint_check(path):
    """Run `npx oxlint` on a JS file. Returns (ok: bool, output: str).
    Runs from REPO_ROOT so .oxlintrc.json is picked up automatically.
    ok is False only for errors; warnings (e.g. no-unused-vars) keep ok True."""
    result = subprocess.run(
        ["npx", "--no-install", "oxlint", path],
        capture_output=True, text=True, cwd=REPO_ROOT, shell=True,
        encoding="utf-8", errors="replace",
    )
    output = (result.stdout + result.stderr).strip()
    return result.returncode == 0, output


def node_check_source(src):
    """Run `node --check` on an in-memory JS string. Returns (ok, error_msg).
    Returns (None, msg) if node is not on PATH."""
    try:
        with tempfile.NamedTemporaryFile(suffix='.js', delete=False,
                                         mode='w', encoding='utf-8') as f:
            f.write(src)
            tmp = f.name
        try:
            result = subprocess.run(
                ['node', '--check', tmp],
                capture_output=True, text=True,
                encoding="utf-8", errors="replace",
            )
        finally:
            os.unlink(tmp)
        return result.returncode == 0, result.stderr.strip() or None
    except FileNotFoundError:
        return None, 'node not found on PATH -- skipping JS validation'


def run_script(script_name, *args, capture=True):
    """Run a Python script from REPO_ROOT using sys.executable.

    Returns a CompletedProcess with .returncode, .stdout, .stderr when
    capture=True (default). Returns a CompletedProcess with only .returncode
    when capture=False (output goes to the terminal)."""
    cmd = [sys.executable, script_name] + [str(a) for a in args]
    return subprocess.run(
        cmd, cwd=REPO_ROOT,
        capture_output=capture, text=capture,
        encoding="utf-8" if capture else None,
        errors="replace" if capture else None,
    )


def iter_game_folders(target_game_ids=None):
    """Yield (folder, game_id, src) for every game-* extension folder.
    If target_game_ids is a non-empty collection, only those game IDs are yielded."""
    for entry in sorted(os.listdir(REPO_ROOT)):
        folder = os.path.join(REPO_ROOT, entry)
        if not os.path.isdir(folder):
            continue
        if not entry.startswith("game-"):
            continue
        src = read_index_js(folder)
        if not src:
            continue
        game_id = extract_game_id(src)
        if not game_id:
            continue
        if target_game_ids and game_id not in target_game_ids:
            continue
        yield folder, game_id, src


def releasable_game_ids(exclude=()):
    """Sorted ids of the game-* extensions that can be uploaded to Nexus.

    A game qualifies when EXTENSION_URL holds a real Nexus page and it is not in
    NEVER_UPLOAD_GAMES (test beds, personal-use), DEPRECATED_GAMES, or `exclude` (for
    example an extension blocked on an external tool). The URL const is a hand-kept signal,
    weak in both directions (see is_unreleased_extension), so confirm the list before a
    bulk upload."""
    skip = NEVER_UPLOAD_GAMES | DEPRECATED_GAMES | set(exclude)
    return sorted(gid for _folder, gid, src in iter_game_folders()
                  if gid not in skip and not is_unreleased_extension(src))


def iter_helper_folders(target_ids=None):
    """Yield (folder, helper_id, src) for every helper-* extension folder.
    If target_ids is a non-empty collection, only those helper IDs are yielded.

    helper_id is the folder suffix (e.g. "falloutlondonsetup"), NEVER extract_game_id() --
    a companion helper's GAME_ID const (when present at all) names its target game,
    not itself, and would collide with that game's own game-* folder
    (helper-falloutlondonsetup sets GAME_ID = "fallout4", same id as game-fallout4)."""
    for entry in sorted(os.listdir(REPO_ROOT)):
        folder = os.path.join(REPO_ROOT, entry)
        if not os.path.isdir(folder):
            continue
        if not entry.startswith(HELPER_PREFIX):
            continue
        src = read_index_js(folder)
        if not src:
            continue
        helper_id = entry[len(HELPER_PREFIX):]
        if target_ids and helper_id not in target_ids:
            continue
        yield folder, helper_id, src


def iter_steam_image_targets(target_game_ids=None, force=False, target_path_fn=None):
    """Yield (folder, game_id, steamapp_id, game_name) for extensions to process.

    Skips games that already have their target image (unless force=True) and games
    without a real STEAMAPP_ID (Xbox/Epic-only). Deduplicates identical game_ids.

    target_path_fn: callable(folder, game_id) -> str target path. If None, yields
    all Steam-resolvable games (caller computes path)."""
    seen = set()
    for folder, game_id, src in iter_game_folders(target_game_ids):
        if game_id in seen:
            continue
        seen.add(game_id)
        if not has_real_steamapp_id(src):
            continue
        if target_path_fn is not None:
            target_path = target_path_fn(folder, game_id)
            if os.path.isfile(target_path) and not force:
                continue
        steamapp_id = extract_steamapp_id(src)
        game_name = extract_game_name(src)
        yield folder, game_id, steamapp_id, game_name


def run_concurrent_batch(items, worker_fn, max_workers=8):
    """Run worker_fn over items in a thread pool; return {key: result_tuple}.

    worker_fn(item) must return a tuple whose first element is the result key,
    and must catch its own per-item exceptions (an uncaught exception aborts
    the batch). KeyboardInterrupt prints an "Interrupted." notice, cancels every queued
    item (only downloads already running finish) and returns the partial batch collected
    so far."""
    batch = {}
    pool = ThreadPoolExecutor(max_workers=max_workers)
    interrupted = False
    try:
        for f in as_completed({pool.submit(worker_fn, item): item for item in items}):
            r = f.result()
            batch[r[0]] = r
    except KeyboardInterrupt:
        interrupted = True
        print("\n\n  Interrupted.")
    finally:
        # Not `with ThreadPoolExecutor(...)`: its __exit__ waits for every queued item, so
        # Ctrl-C would sit there until the whole remaining batch had downloaded.
        pool.shutdown(wait=not interrupted, cancel_futures=interrupted)
    return batch


def report_download_results(targets, results, label_fn, saved, failed, skipped):
    """Classify and print results from run_concurrent_batch for download workers.

    Worker results must be (game_id, status, source_or_none, msg_or_none) where:
      status  : "ok" (saved), "fail" (soft fail, shows msg), "error" (exception, shows msg), "skip"
      source_or_none : description string for "ok"
      msg_or_none    : fail/error message, or None
    label_fn(game_id) : callable returning the display label string.
    saved / failed / skipped : lists updated in-place."""
    for item in targets:
        game_id = item[1]
        if game_id not in results:
            continue
        result = results[game_id]
        status = result[1]
        source = result[2] if len(result) > 2 else None
        msg = result[3] if len(result) > 3 else None
        label = label_fn(game_id)
        if status == "skip":
            print(f"\n{label}\n  SKIP -- no STEAMAPP_ID in index.js")
            skipped.append(game_id)
        elif status == "ok":
            print(f"\n{label}\n  Saved: {source}")
            saved.append(game_id)
        elif status == "fail":
            print(f"\n{label}\n  FAILED -- {msg}")
            failed.append(game_id)
        elif status == "error":
            print(f"\n{label}\n  ERROR - {msg}")
            failed.append(game_id)


def retry_failed_downloads(targets, failed, worker_fn, concurrency, saved, skipped):
    """Retry failed downloads once using worker_fn; updates saved/failed/skipped in-place.

    Clears the failed list, re-runs failed items through run_concurrent_batch, then
    re-classifies results (ok → saved, fail/error → failed, skip → skipped)."""
    print(f"\n  Retrying {len(failed)} failed download(s)...")
    retry_ids = set(failed)
    retry_targets = [t for t in targets if t[1] in retry_ids]
    failed.clear()
    retry_results = run_concurrent_batch(retry_targets, worker_fn, max_workers=concurrency)
    for item in retry_targets:
        game_id = item[1]
        if game_id not in retry_results:
            continue
        result = retry_results[game_id]
        status = result[1]
        if status == "ok":
            saved.append(game_id)
        elif status in ("fail", "error"):
            failed.append(game_id)
        elif status == "skip":
            skipped.append(game_id)


def list_game_ids():
    """Return a sorted list of game IDs for all game-* folders in the repo."""
    return sorted(
        entry[len('game-'):]
        for entry in os.listdir(REPO_ROOT)
        if entry.startswith('game-') and os.path.isdir(os.path.join(REPO_ROOT, entry))
    )


def resolve_extension_folder(ext_id):
    """Resolve ext_id to (folder, kind) by trying game-<id> first, then helper-<id>.

    kind is "game" or "helper". Returns (None, None) if neither folder exists.
    Shared by every script that takes a single "give me either kind of
    extension id" argument (deploy_to_vortex.py, release_extension.py) --
    a bare id can only ever resolve to one or the other."""
    game_folder = os.path.join(REPO_ROOT, f"{GAME_PREFIX}{ext_id}")
    if os.path.isdir(game_folder):
        return game_folder, "game"
    helper_folder = os.path.join(REPO_ROOT, f"{HELPER_PREFIX}{ext_id}")
    if os.path.isdir(helper_folder):
        return helper_folder, "helper"
    return None, None


def extension_prefix(kind):
    """Return the folder-name prefix ("game-" / "helper-") for a resolve_extension_folder kind."""
    return GAME_PREFIX if kind == "game" else HELPER_PREFIX


def extension_display_name(folder, kind, src=None):
    """Best-effort display name for an extension folder.

    GAME_NAME for a game. For a helper, EXTENSION_NAME (falling back to
    info.json "name") -- a helper's own GAME_NAME, when present at all,
    names its companion game, not the helper extension itself."""
    if src is None:
        src = read_index_js(folder)
    if kind == "game":
        return extract_game_name(src) if src else None
    name = extract_extension_name(src) if src else None
    if not name:
        name = (read_info_json(folder) or {}).get("name")
    return name


def list_helper_ids():
    """Return a sorted list of helper IDs for all helper-* folders in the repo."""
    return sorted(
        entry[len(HELPER_PREFIX):]
        for entry in os.listdir(REPO_ROOT)
        if entry.startswith(HELPER_PREFIX) and os.path.isdir(os.path.join(REPO_ROOT, entry))
    )


def list_template_names():
    """Return a sorted list of template name suffixes (e.g. ['basic', 'ue4-5', ...])."""
    return sorted(
        entry[len(TEMPLATE_PREFIX):]
        for entry in os.listdir(REPO_ROOT)
        if entry.startswith(TEMPLATE_PREFIX) and os.path.isdir(os.path.join(REPO_ROOT, entry))
    )


def resolve_template_folder(name):
    """Return the on-disk template folder name for a short ("ue4-5") or full
    ("template-ue4-5") name, or None when no such template exists.

    Matched case-insensitively and returned in the folder's real spelling, so
    "cobraengineacse" -> "template-cobraengineACSE"."""
    if not name:
        return None
    short = name[len(TEMPLATE_PREFIX):] if name.startswith(TEMPLATE_PREFIX) else name
    for existing in list_template_names():
        if existing.lower() == short.lower():
            return TEMPLATE_PREFIX + existing
    return None


def iter_extension_folders(*, include_templates=False):
    """Yield (folder, game_id, src) for game-* and optionally template-* folders.

    Like iter_game_folders() but can also include templates. Template game_id
    falls back to the folder entry name when GAME_ID is absent from source."""
    for entry in sorted(os.listdir(REPO_ROOT)):
        folder = os.path.join(REPO_ROOT, entry)
        if not os.path.isdir(folder):
            continue
        if entry.startswith(GAME_PREFIX):
            pass
        elif include_templates and entry.startswith(TEMPLATE_PREFIX):
            pass
        else:
            continue
        src = read_index_js(folder)
        if not src:
            continue
        game_id = extract_game_id(src) or entry
        yield folder, game_id, src


def iter_repo_scripts():
    """Yield absolute paths of all scripts listed in scripts.txt.
    Blank lines and # comment lines are skipped."""
    scripts_txt = os.path.join(REPO_ROOT, "scripts.txt")
    with open(scripts_txt, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith('#'):
                continue
            yield os.path.join(REPO_ROOT, line)


def git_show_text(ref, rel_path):
    """Text of repo-relative `rel_path` at git `ref`, or None when it does not exist there.

    Read from git's object store, never the working tree: it answers "what did HEAD (or a
    past commit) hold". UTF-8 decoded, CRLF folded to LF. compare_to_head.py keeps its own
    copy on purpose: it must run without importing the (working-tree) vortex_utils it compares."""
    shown = subprocess.run(["git", "-C", REPO_ROOT, "show", f"{ref}:{rel_path}"], capture_output=True)
    if shown.returncode != 0:
        return None
    return shown.stdout.decode("utf-8").replace("\r\n", "\n")


# == Extension metadata helpers ================================================

def read_info_json(folder):
    """Return the parsed info.json dict for a game folder, or None if missing/invalid."""
    path = os.path.join(folder, "info.json")
    if not os.path.isfile(path):
        return None
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, OSError):
        return None


def set_info_mod_id(folder, mod_id, dry_run=False):
    """Set info.json "modId" to mod_id, the trailing number of the extension's Nexus page URL.

    mod_id is that number (int), or the string "XXX" for an extension with no Nexus page yet.
    Edits the file text in place, so key order, indentation, line endings and every other byte
    stay as they were: an existing "modId" line (a real id or the "XXX" placeholder) gets its
    value replaced, otherwise a new line goes in right after "gameId" ("id" when there is no
    gameId). The result is parsed back before anything is written.
    Returns "added", "updated" or "unchanged", or None when info.json is missing or its text
    cannot take the key (nothing is written). dry_run reports the outcome without writing."""
    path = os.path.join(folder, "info.json")
    try:
        with open(path, encoding="utf-8", newline="") as f:
            text = f.read()
    except OSError:
        return None

    value = json.dumps(mod_id)
    existing = re.search(r'^([ \t]*)"modId"[ \t]*:[ \t]*[^,\r\n]*', text, re.MULTILINE)
    if existing:
        new_text = text[:existing.start()] + f'{existing.group(1)}"modId": {value}' + text[existing.end():]
        status = "updated"
    else:
        anchor = None
        for key in ("gameId", "id"):
            anchor = re.search(rf'^([ \t]*)"{key}"[ \t]*:[^\r\n]*,[ \t]*(\r?\n)', text, re.MULTILINE)
            if anchor:
                break
        if not anchor:
            return None
        new_text = text[:anchor.end()] + f'{anchor.group(1)}"modId": {value},{anchor.group(2)}' + text[anchor.end():]
        status = "added"

    try:
        if json.loads(new_text).get("modId") != mod_id:
            return None
    except ValueError:
        return None
    if new_text == text:
        return "unchanged"
    if not dry_run:
        write_text_atomic(path, new_text)
    return status


CB1_NEXUS_USER_ID = "3263034"
_NEXUS_GAMELIST_PATH = os.path.join(os.environ.get("APPDATA", ""), "Vortex", "temp", "nexus_gamelist.json")


def load_nexus_gamelist():
    """Return {domain_name: numeric game id} from Vortex's cached
    %APPDATA%\\Vortex\\temp\\nexus_gamelist.json (run Vortex once to create it).
    Raises OSError / ValueError / KeyError when the file is missing or malformed."""
    with open(_NEXUS_GAMELIST_PATH, encoding="utf-8") as f:
        return {g["domain_name"]: g["id"] for g in json.load(f)}


def load_vortex_manifest(entries=None):
    """Return {game_id: mod_id} for ChemBoy1's game extensions on Nexus Mods.

    Reads the public v3 /vortex/extensions feed (the extension catalog Vortex 2.7+
    uses; no API key needed). The feed keys games by numeric id, so domains come from
    Vortex's cached %APPDATA%\\Vortex\\temp\\nexus_gamelist.json (run Vortex once to
    create it). The feed lists one extension per game, so a game whose slot belongs to
    another author is absent from the result.
    entries: an already-fetched `data.extensions` list; the feed is fetched live when omitted.
    Returns {} and prints a warning on any error."""
    try:
        domains = {game_id: domain for domain, game_id in load_nexus_gamelist().items()}
        if entries is None:
            entries = fetch_vortex_extensions_feed()["data"]["extensions"]
        result = {}
        for e in entries:
            if e.get("type") != "game" or e.get("author_user_id") != CB1_NEXUS_USER_ID:
                continue
            domain = domains.get(int(e.get("game_id") or 0))
            if domain and e.get("mod_id"):
                result[domain] = e["mod_id"]
        print(f"  Extension feed loaded: {len(result)} games with modId.")
        return result
    except Exception as ex:
        print(f"  Warning: could not load extension feed ({ex}). EXTENSION_URL patch will be skipped.")
        return {}


INFO_JSON_SCHEMA_URL = "https://unpkg.com/@nexusmods/vortex-api/schemas/info.schema.json"

# Reserved by Vortex for games it manages without an extension.
_TIER_ZERO_PREFIX = "tier-0-"


def _join_game_names(names):
    """Join game names "A", "A and B", "A, B and C"."""
    names = list(names)
    return names[0] if len(names) == 1 else ", ".join(names[:-1]) + " and " + names[-1]


def expected_info_description(names):
    """The info.json "description" a game extension must carry: "Vortex support for " plus
    its "contributes.games" names in order, joined "A", "A and B", "A, B and C"."""
    return f"Vortex support for {_join_game_names(names)}"


def expected_info_name(names):
    """The info.json "name" a game extension must carry: "Game: " plus its
    "contributes.games" names in order, joined like expected_info_description."""
    return f"Game: {_join_game_names(names)}"


def validate_info_contributes(info, index_src=None, require_games=True):
    """Check info.json "contributes" against Vortex's value rules (resources/REGISTER_GAME.md).

    Vortex loads an extension whose "contributes" breaks a rule in legacy mode (no manifest),
    with only a log warning, and treats a registerGame id missing from "contributes.games" as
    an error -- so this catches both before release.

    require_games: a game extension must declare at least one game; helpers pass False.
    index_src: when given, every "contributes.games" key must appear in it as a string
    literal (catches a typo in a key), and the registerGame call count is compared with the
    number of keys (warning only: a loop or helper could register several games per call).
    Returns (errors, warnings), two lists of message strings."""
    errors, warnings = [], []
    contrib = info.get("contributes")
    if contrib is None:
        if require_games:
            errors.append('info.json has no "contributes" - declare every registerGame id in "contributes.games"')
        return errors, warnings
    if not isinstance(contrib, dict):
        return [f'info.json "contributes" must be an object, found {type(contrib).__name__}'], warnings

    games = contrib.get("games")
    if games is None:
        if require_games:
            errors.append('info.json "contributes.games" is missing')
        games = {}
    elif not isinstance(games, dict):
        errors.append('info.json "contributes.games" must be an object keyed by registerGame id')
        games = {}
    elif require_games and not games:
        errors.append('info.json "contributes.games" is empty')

    for key, game in games.items():
        where = f'"contributes.games.{key}"'
        if not key or key.startswith(_TIER_ZERO_PREFIX):
            errors.append(f'info.json game key {key!r} is empty or uses the reserved "{_TIER_ZERO_PREFIX}" prefix')
        if not isinstance(game, dict):
            errors.append(f"info.json {where} must be an object")
            continue
        if "nexusGameId" not in game:
            warnings.append(f'info.json {where} has no "nexusGameId" - Vortex then skips its Nexus lookups for this game')
        elif not is_valid_nexus_game_id(game["nexusGameId"]):
            errors.append(f'info.json {where} "nexusGameId" must be a positive integer, found {game["nexusGameId"]!r}')
        if "name" not in game:
            warnings.append(f'info.json {where} has no "name"')
        elif not isinstance(game["name"], str) or not game["name"]:
            errors.append(f'info.json {where} "name" must be a non-empty string')
        if "gameUid" in game and (not isinstance(game["gameUid"], str) or not game["gameUid"]):
            errors.append(f'info.json {where} "gameUid" must be a non-empty string')
        if index_src is not None and key and not re.search(rf'["\']{re.escape(key)}["\']', index_src):
            errors.append(f'info.json {where}: no "{key}" string in index.js - is it a registerGame id?')

    enh = contrib.get("gameEnhancements")
    if enh is not None:
        if not isinstance(enh, list):
            errors.append('info.json "contributes.gameEnhancements" must be an array')
        else:
            for i, entry in enumerate(enh):
                has_uid = isinstance(entry, dict) and "gameUid" in entry
                has_nid = isinstance(entry, dict) and "nexusGameId" in entry
                if has_uid == has_nid:
                    errors.append(f"info.json gameEnhancements[{i}] must set exactly one of gameUid and nexusGameId")
                elif has_nid and not is_valid_nexus_game_id(entry["nexusGameId"]):
                    errors.append(f"info.json gameEnhancements[{i}] nexusGameId must be a positive integer")
                elif has_uid and (not isinstance(entry["gameUid"], str) or not entry["gameUid"]):
                    errors.append(f"info.json gameEnhancements[{i}] gameUid must be a non-empty string")

    if require_games and games:
        names = [g.get("name") for g in games.values() if isinstance(g, dict)]
        if all(isinstance(n, str) and n for n in names):
            for key, want in (("name", expected_info_name(names)),
                              ("description", expected_info_description(names))):
                if info.get(key) != want:
                    errors.append(f'info.json "{key}" must be {want!r} (from "contributes.games" names), '
                                  f'found {info.get(key)!r}')

    if index_src is not None and games:
        calls = len(re.findall(r"\bregisterGame\s*\(", index_src))
        if calls != len(games):
            warnings.append(f'index.js has {calls} registerGame call(s) but info.json "contributes.games" lists {len(games)}')
    if "gameId" in info and games and is_valid_nexus_game_id(info["gameId"]):
        if not any(isinstance(g, dict) and g.get("nexusGameId") == info["gameId"] for g in games.values()):
            warnings.append(f'info.json "gameId" {info["gameId"]} matches no "contributes.games" nexusGameId')
    return errors, warnings


def make_info_json():
    """Return a fresh info.json template string for a new extension.

    "contributes.games" declares every id the extension passes to registerGame (Vortex
    treats an unlisted id as an error), each with its numeric Nexus game id and display name.
    "gameId" is deprecated by Vortex but still read by the Nexus data platform, so it stays.
    The nested block is laid out exactly as json.dump(indent=2) writes it, so a later
    bump_version.py round-trip leaves it byte-identical."""
    return (
        '{\n'
        f'  "$schema": "{INFO_JSON_SCHEMA_URL}",\n'
        '  "id": "XXX",\n'
        '  "gameId": "XXX",\n'
        '  "modId": "XXX",\n'
        '  "name": "Game: XXX",\n'
        '  "author": "ChemBoy1",\n'
        f'  "version": "{NEW_EXTENSION_VERSION}",\n'
        '  "description": "Vortex support for XXX",\n'
        '  "contributes": {\n'
        '    "games": {\n'
        '      "XXX": {\n'
        '        "nexusGameId": "XXX",\n'
        '        "name": "XXX"\n'
        '      }\n'
        '    }\n'
        '  }\n'
        '}\n'
    )


def make_changelog():
    """Return a fresh CHANGELOG.md template string for a new extension.

    No "Planned Improvements" section: an extension is pre-release when scaffolded, and
    pre-release changes are not changelogged. The section is added only when a released
    extension gains an unreleased change (add_planned_improvement)."""
    return (
        "# Changelog\n"
        "\n"
        f"## [{NEW_EXTENSION_VERSION}] - 2026-XX-XX\n"
        "\n"
        "- Initial Release\n"
    )


IGNORE_DOC_STEMS = {"changelog": "change?([-_ ])log", "readme": "read?([-_ ])me"}


def ignore_doc_glob_calls(name, quote='"'):
    """The two JS path.join() expressions that ignore one document name (readme, changelog,
    license) in an IGNORE_CONFLICTS/IGNORE_DEPLOY array, using the given JS quote character:
    the name followed by anything without a dot, and the name followed by anything ending in
    a document extension. Unlike a bare 'name*' glob, these leave mod files that only begin
    with the name (License_Plates.dds) alone. Two-word names also accept a hyphen, underscore
    or space between the words (READ_ME.txt, Change Log.md), per IGNORE_DOC_STEMS."""
    q = quote
    stem = IGNORE_DOC_STEMS.get(name, name)
    return [
        f"path.join({q}**{q}, {q}{stem}!(*.*){q})",
        f"path.join({q}**{q}, {q}{stem}*.{{txt,md,rtf,pdf,html,htm}}{q})",
    ]


def add_planned_improvement(folder, bullet):
    """Append a bullet under CHANGELOG.md's '## Planned Improvements (Not Yet Released)'
    section, creating the section right after the '# Changelog' header if it is
    missing. bullet is the line text without a leading '- '. A pre-existing
    '- None Planned' or '- None' placeholder line is dropped. Returns True if written, False if
    CHANGELOG.md is missing or the exact bullet line is already in the Planned
    Improvements section (a longer bullet containing the text, or the same text
    in a released section, does not count)."""
    path = os.path.join(folder, "CHANGELOG.md")
    if not os.path.isfile(path):
        return False
    with open(path, encoding="utf-8") as f:
        content = f.read()
    line = f"- {bullet}"

    heading = "## Planned Improvements (Not Yet Released)"
    if heading in content:
        body_start = content.index(heading) + len(heading)
        next_heading_m = re.search(r'^## ', content[body_start:], re.MULTILINE)
        section_end = body_start + next_heading_m.start() if next_heading_m else len(content)
        if any(row.rstrip() == line for row in content[body_start:section_end].splitlines()):
            return False
        section = re.sub(r'^- None(?: Planned)?[ \t]*(?:\n|\Z)', '',
                         content[body_start:section_end], count=1, flags=re.MULTILINE)
        existing_bullets = section.strip('\n')
        new_section = "\n\n" + (existing_bullets + f"\n{line}" if existing_bullets else line) + "\n\n"
        new_content = content[:body_start] + new_section + content[section_end:]
    else:
        m = re.search(r'^# Changelog[ \t]*\n', content, re.MULTILINE)
        pos = m.end() if m else 0
        rest = content[pos:].lstrip('\n')
        new_content = content[:pos] + f"\n{heading}\n\n{line}\n\n" + rest

    write_text_atomic(path, new_content)
    return True


def parse_changelog_latest(folder):
    """Return (version, date) from the most recent ## [X.Y.Z] - YYYY-MM-DD entry
    in CHANGELOG.md, or (None, None) if the file is missing or has no dated entry."""
    path = os.path.join(folder, "CHANGELOG.md")
    if not os.path.isfile(path):
        return None, None
    try:
        with open(path, encoding="utf-8") as f:
            content = f.read()
        m = re.search(r'^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})', content, re.MULTILINE)
        return (m.group(1), m.group(2)) if m else (None, None)
    except OSError:
        return None, None


def detect_engine(src):
    """Return a short engine/framework label for a game extension based on its index.js source.

    Same detection logic as categorize_games.py; both share this function.
    Returns one of the ENGINE_LABELS strings (e.g. 'UE4-5', 'RE Engine', etc.).
    """
    head = re.sub(r'\s+', ' ', '\n'.join(src.splitlines()[:20]))
    if 'UNREALDATA' in src:
        return 'UE4-5'
    if 'const TFC_ID =' in src or 'Structure: UE2/3' in head or 'TFC Installer' in head:
        return 'UE2-3'
    if 'MelonLoader' in head or 'Hybrid' in head:
        return 'Unity+Mel/Bep'
    if re.search(r"""requireExtension\(['"]modtype-umm['"]\)""", src) or 'UMM' in head:
        return 'Unity+UMM'
    if 'Far Cry' in head or 'Dunia' in head:
        return 'Dunia'
    if 'RPGMaker' in head or 'RPG Maker' in head:
        return 'RPG Maker'
    if 'Snowdrop' in head:
        return 'Snowdrop'
    if 'Godot' in head:
        return 'Godot'
    if 'const ACSE_ID =' in src or 'Cobra' in head or 'ACSE' in head:
        return 'Cobra/ACSE'
    if 'REFramework' in head or 'RE Engine' in head or 'Fluffy' in head:
        return 'RE/Fluffy'
    if 'const RELOADED_ID =' in src or 'Reloaded' in head:
        return 'Reloaded-II'
    if 'AnvilToolkit' in head or 'const ATK_ID =' in src or 'ReForge' in src:
        return 'Anvil'
    if 'SRMM' in head or 'shinryumodmanager' in src:
        return 'SRMM'
    if 'Frostbite' in head or 'const FROSTY_EXEC =' in src:
        return 'Frostbite'
    return 'Basic'


def validate_index_js(src: str, is_helper: bool = False) -> list[str]:
    """Return a list of issue strings found in an index.js source.

    Checks: leftover XXX placeholders outside comments, missing applyGame(),
    missing context.registerGame(), and missing main() function. The
    applyGame()/registerGame() checks are skipped for a helper extension --
    a helper by definition registers no game of its own (a global patcher
    registers none at all; a single-game companion only reaches into a game
    another extension already registered via util.getGame()).
    """
    issues = []
    stripped = re.sub(r'/\*.*?\*/', '', src, flags=re.DOTALL)
    stripped = re.sub(r'//[^\n]*', '', stripped)
    stripped = re.sub(r'"[^"\n]*"|\'[^\'\n]*\'|`[^`]*`', '', stripped)
    if re.search(r'\bXXX\b', stripped):
        issues.append("leftover XXX placeholder(s)")
    if not is_helper:
        if 'applyGame' not in src:
            issues.append("missing applyGame()")
        if 'context.registerGame' not in src:
            issues.append("missing context.registerGame()")
    if not re.search(r'\bfunction\s+main\s*\(|\bconst\s+main\s*=', src):
        issues.append("missing main()")
    return issues


_REGISTER_INSTALLER_RE = re.compile(
    r'\bcontext\.registerInstaller\(\s*([^,]+?)\s*,\s*(\d+)\s*,'
)


def find_registerinstaller_calls(src):
    """Return (lineno, installer_id, priority) for every LIVE context.registerInstaller
    call in src. 1-indexed lineno of the line the call opens on, priority as int.

    Scans a comment-stripped copy (strip_js_comments, which also resolves the
    `/* ... //*/` block-toggle idiom), so a disabled/example installer's priority
    literal can never collide with a live one. Every extension carries at least
    one commented-out sample registerInstaller line (the template's disabled
    CONFIG_ID installer) -- scanning without this guard false-positives a
    "duplicate priority" the moment a live priority matches it.

    The pattern is not line-anchored and may span lines, so a call split over
    several lines (`context.registerInstaller(` alone on its line) or sitting
    behind an inline `if (cond)` is found as well. A call whose priority is not
    a numeric literal is not reported."""
    clean = strip_js_comments(src)
    return [
        (clean.count("\n", 0, m.start()) + 1, m.group(1).strip(), int(m.group(2)))
        for m in _REGISTER_INSTALLER_RE.finditer(clean)
    ]


def detect_stores(src: str) -> str:
    """Return space-separated store badges present in DISCOVERY_IDS_ACTIVE.

    Parses the array literal and maps known constant names to abbreviated badges:
    STEAMAPP_ID -> S, GOGAPP_ID -> G, EPICAPP_ID -> E, XBOXAPP_ID -> X,
    UBI*_ID -> U, EA_APP_ID/ORIGIN_ID -> EA.
    """
    m = re.search(r'DISCOVERY_IDS_ACTIVE\s*=\s*\[([^\]]*)\]', src, re.DOTALL)
    if not m:
        return ""
    active = m.group(1)
    badges = []
    if re.search(r'\bSTEAMAPP_ID\b', active):
        badges.append("S")
    if re.search(r'\bGOGAPP_ID\b', active):
        badges.append("G")
    if re.search(r'\bEPICAPP_ID\b', active):
        badges.append("E")
    if re.search(r'\bXBOXAPP_ID\b', active):
        badges.append("X")
    if re.search(r'\bUBI(?:APP)?_ID\b', active):
        badges.append("U")
    if re.search(r'\bEA_APP_ID\b|\bORIGIN_ID\b', active):
        badges.append("EA")
    return " ".join(badges)


# == CLI helpers ===============================================================

def dry_prefix(dry_run):
    """Return '[DRY RUN] ' when dry_run is True, else ''."""
    return '[DRY RUN] ' if dry_run else ''


def build_arg_parser(desc, *, with_force=True, with_dry_run=True, ids_required=True, dest="game_ids"):
    """Return an ArgumentParser with standard GAME_ID positional arg and common flags.

    with_dry_run: add --dry-run flag (default True)
    with_force: add --force flag (default True)
    ids_required: nargs='+' when True, nargs='*' when False
    dest: parsed-namespace attribute name (default 'game_ids'; pass 'game' for args.game)"""
    p = argparse.ArgumentParser(description=desc)
    p.add_argument(
        dest, metavar="GAME_ID",
        nargs="+" if ids_required else "*",
        help="Game ID(s) to process",
    )
    if with_dry_run:
        p.add_argument("--dry-run", action="store_true",
                       help="Show what would be done without making changes")
    if with_force:
        p.add_argument("--force", action="store_true",
                       help="Overwrite existing files without prompting")
    return p


def normalize_target_ids(arg):
    """Convert a list of game IDs from argparse to a set, or None for 'all games'.

    arg: the parsed positional list (may be [] or None when nargs='*').
    Returns set(arg) when non-empty, else None."""
    return set(arg) or None


def assert_is_game_id(game_id):
    """Raise ValueError with a clear message if game_id is a template name."""
    if game_id.startswith(TEMPLATE_PREFIX):
        raise ValueError(
            f"Expected a game ID but got template name '{game_id}'. "
            f"Pass the game ID without the '{TEMPLATE_PREFIX}' prefix."
        )


def report_node_check(game_id, ok, err):
    """Print node --check result in standard format. No-op when ok and no error."""
    if not ok:
        log_warn(game_id, f"node --check failed: {err}")


def mutate_index_js(folder, game_id, mutator_fn, *,
                    dry_run=False,
                    changed_msg="Updated index.js",
                    unchanged_msg="index.js already up to date",
                    dry_run_msg="Would update index.js"):
    """Read index.js, apply mutator_fn(src) -> new_src, write back if changed.

    Returns True if changed (or would be in dry_run). Handles all error
    printing so callers do not need try/except boilerplate.
    Pass unchanged_msg=None to suppress the no-change print."""
    index_path = os.path.join(folder, "index.js")
    if not os.path.isfile(index_path):
        print(f"  [{game_id}] WARNING - index.js not found")
        return False
    try:
        with open(index_path, encoding="utf-8") as f:
            src = f.read()
    except OSError as e:
        print(f"  [{game_id}] WARNING - could not read index.js: {e}")
        return False
    new_src = mutator_fn(src)
    if new_src == src:
        if unchanged_msg:
            print(f"  [{game_id}] {unchanged_msg}")
        return False
    if dry_run:
        print(f"  [{game_id}] [DRY RUN] {dry_run_msg}")
        return True
    try:
        write_index_js(folder, new_src)
        print(f"  [{game_id}] {changed_msg}")
        return True
    except OSError as e:
        print(f"  [{game_id}] ERROR - could not write index.js: {e}")
        return False


def mutate_text_file(path, fn, *, dry_run=False, atomic=True,
                     changed_msg="Updated", unchanged_msg="Already up to date",
                     dry_run_msg="Would update"):
    """Read a text file, apply fn(src) -> new_src, write back if changed.

    Sibling to mutate_index_js for non-index.js files. Returns True if changed.
    Uses write_text_atomic when atomic=True (default)."""
    label = os.path.basename(path)
    if not os.path.isfile(path):
        print(f"  WARNING - {label} not found")
        return False
    try:
        with open(path, encoding="utf-8") as f:
            src = f.read()
    except OSError as e:
        print(f"  WARNING - could not read {label}: {e}")
        return False
    new_src = fn(src)
    if new_src == src:
        if unchanged_msg:
            print(f"  {unchanged_msg}: {label}")
        return False
    if dry_run:
        print(f"  [DRY RUN] {dry_run_msg}: {label}")
        return True
    try:
        if atomic:
            write_text_atomic(path, new_src)
        else:
            with open(path, "w", encoding="utf-8", newline="\n") as f:
                f.write(new_src)
        print(f"  {changed_msg}: {label}")
        return True
    except OSError as e:
        print(f"  ERROR - could not write {label}: {e}")
        return False


def detect_eol(src):
    """Return the line ending a text blob actually uses: CRLF if any is present, else LF.

    Worktree endings are NOT uniform here: a file git checked out is CRLF
    (core.autocrlf=true) while a file any tooling has rewritten since is LF, and
    the memory tree under %USERPROFILE%\\.claude is a genuine mix. Sniff, never
    assume."""
    return "\r\n" if "\r\n" in src else "\n"


def patch_text_file(path, replacements, *, count=1, dry_run=False):
    """Apply literal (old, new) replacements to a text file, line-ending aware.

    Write anchors with plain "\\n" regardless of the target. Both sides of every
    replacement are normalized to LF and then translated to the file's OWN
    ending before matching, so one anchor works against an LF file and a CRLF
    file alike -- the failure this exists to prevent is a multi-line anchor
    built with "\\n" matching zero times against a CRLF file and the patch
    silently doing nothing.

    replacements: iterable of (old, new) string pairs, applied in order.
    count: required hit count per anchor; None means "one or more". A mismatch
    raises AssertionError naming the anchor and the file's ending, so a scripted
    multi-file pass fails loudly on the first file that drifted instead of
    reporting success over a no-op.

    Returns True if the file changed. Reads and writes with newline="" so the
    file's own endings survive the round trip -- mutate_text_file cannot be
    reused here because it reads in universal-newline mode, which collapses
    CRLF to LF before anything can detect it and rewrites the whole file."""
    label = os.path.basename(path)
    if not os.path.isfile(path):
        print(f"  WARNING - {label} not found")
        return False
    with open(path, encoding="utf-8", newline="") as f:
        src = f.read()

    eol = detect_eol(src)
    out = src
    for old, new in replacements:
        old_t = old.replace("\r\n", "\n")
        new_t = new.replace("\r\n", "\n")
        if eol != "\n":
            old_t = old_t.replace("\n", eol)
            new_t = new_t.replace("\n", eol)
        hits = out.count(old_t)
        if hits < 1 if count is None else hits != count:
            anchor = old.strip().splitlines()[0][:60] if old.strip() else old[:60]
            raise AssertionError(
                "%s: anchor %r matched %d time(s), expected %s (file is %s)"
                % (label, anchor, hits,
                   "1 or more" if count is None else count,
                   "CRLF" if eol != "\n" else "LF"))
        out = out.replace(old_t, new_t)

    if out == src:
        return False
    if dry_run:
        print(f"  [DRY RUN] Would patch: {label}")
        return True
    tmp = str(path) + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="") as f:
        f.write(out)
    os.replace(tmp, path)
    print(f"  Patched: {label}")
    return True


def read_json(path, default=None):
    """Read and parse a JSON file. Returns default (empty dict by default) on missing/corrupt file."""
    if default is None:
        default = {}
    if not os.path.isfile(path):
        return default
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def write_json_atomic(path, data, *, indent=2, sort_keys=False):
    """Write data as JSON to path atomically (tmp file + os.replace).

    Both newline="\n" and the trailing newline exist to match the repo's own config:
    .editorconfig declares end_of_line = lf and insert_final_newline = true, and
    .gitattributes declares eol=lf. A bare open(..., "w") plus json.dump honours
    neither -- it emits CRLF on Windows and no final newline, which is why opening a
    written file in an editor and saving it produced a spurious diff."""
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, indent=indent, sort_keys=sort_keys)
        f.write("\n")
    os.replace(tmp, path)


def write_text_atomic(path, entries, encoding="utf-8"):
    """Write entries to path atomically via a .tmp file + os.replace.

    entries may be a list of strings (each written in order) or a single string.
    path may be a str or pathlib.Path.

    newline="\n" keeps the repo's declared line endings (.editorconfig end_of_line = lf);
    endings already present in entries are passed through untouched."""
    tmp = str(path) + ".tmp"
    if isinstance(entries, str):
        entries = [entries]
    with open(tmp, "w", encoding=encoding, newline="\n") as f:
        for entry in entries:
            f.write(entry)
    os.replace(tmp, path)


def read_gui_stats():
    """Read the shared GUI nexus-stats JSON ({game_id: stats_dict}). Returns {} on error.

    Both vortex_gui.py and fetch_nexus_stats.py must use this instead of reading
    GUI_STATS_PATH directly to keep their I/O behaviour in sync."""
    return read_json(GUI_STATS_PATH, default={})


def write_gui_stats(data):
    """Write stats dict to GUI_STATS_PATH atomically with sort_keys=True.

    Both vortex_gui.py and fetch_nexus_stats.py must use this so the file is always
    written consistently (sort_keys guarantees a stable diff for version control)."""
    write_json_atomic(GUI_STATS_PATH, data, sort_keys=True)


def print_run_summary(saved, failed, skipped, *, skip_label="no Steam ID"):
    """Print a standardized saved/failed/skipped run summary block."""
    print(f"\n{'-' * 50}")
    print(f"Saved : {len(saved)}")
    if failed:
        print(f"Failed: {len(failed)}")
        for g in failed:
            print(f"  - {g}")
    if skipped:
        print(f"Skipped ({skip_label}): {len(skipped)}")
        for g in skipped:
            print(f"  - {g}")


def print_count_summary(counters):
    """Print a one-line 'Done. N label, ...' summary from an ordered {label: count} dict."""
    parts = ", ".join(f"{v} {k}" for k, v in counters.items())
    print(f"\nDone. {parts}.")


def replace_const_rhs(src, name, new_rhs, *, count=1):
    """Replace the literal RHS of a const/let declaration with new_rhs.

    new_rhs is the literal replacement string, e.g. '"value"' or 'null'.
    Anchored with ^[ \\t]* and MULTILINE so only the first top-level
    declaration is targeted when count=1 (default).

    Handles a quoted string or a bare literal (null/undefined/true/false/number)
    - store ID consts sit at `= null` until they are resolved, so a
    quoted-only pattern silently no-ops on exactly the case a store sweep needs.
    The trailing lookahead keeps the bare-literal branch from eating the first
    operand of an expression like `= 2 + OFFSET`.

    The quoted branch closes on the SAME quote it opened with (backreference)
    and steps over backslash escapes, so `"Assassin's Creed"` is one literal
    rather than `"Assassin'` plus a stray tail. new_rhs is spliced in through a
    callable, not a replacement template: a template would collapse every `\\\\`
    in a Windows-path value to `\\`."""
    pattern = (
        rf'^([ \t]*(?:const|let)\s+{re.escape(name)}\s*=\s*)'
        rf'''(?:(["'])(?:\\.|(?!\2)[^\\\n])*\2|(?:null|undefined|true|false|\d+(?:\.\d+)?)(?=\s*(?:;|//|$)))'''
    )
    return re.sub(pattern, lambda m: m.group(1) + new_rhs, src, count=count, flags=re.MULTILINE)


def js_string_literal(value):
    """Return value as a double-quoted JavaScript string literal.

    Escapes backslashes first, then double quotes. Game names sourced from store
    pages routinely contain both -- an unescaped quote produces
    `const GAME_NAME = "Foo "Bar" Baz";`, a syntax error that only surfaces later
    as a wall of lint parse errors."""
    escaped = str(value).replace("\\", "\\\\").replace('"', '\\"')
    return f'"{escaped}"'


SEMVER_PATTERN = re.compile(r'^\d+\.\d+\.\d+$')
"""Compiled regex matching strict X.Y.Z semver (no pre-release suffix).
Use is_valid_semver() for a boolean check."""


def is_valid_semver(s):
    """Return True if s is a strict X.Y.Z semver string (no pre-release suffix)."""
    return bool(SEMVER_PATTERN.match(s))


def bump_semver(version, kind):
    """Bump a semver string by standard MAJOR.MINOR.PATCH rules.

    kind='major' -> 1.2.3 -> 2.0.0, kind='minor' -> 1.2.3 -> 1.3.0,
    kind='patch' -> 1.2.3 -> 1.2.4.

    Raises ValueError for malformed version strings and unknown kinds."""
    parts = version.split(".")
    if len(parts) != 3:
        raise ValueError(f"Unexpected version format: {version!r}")
    major, minor, patch = int(parts[0]), int(parts[1]), int(parts[2])
    if kind == "major":
        major += 1
        minor = 0
        patch = 0
    elif kind == "minor":
        minor += 1
        patch = 0
    elif kind == "patch":
        patch += 1
    else:
        raise ValueError(f"Unknown bump kind: {kind!r} (expected 'major', 'minor', or 'patch')")
    return f"{major}.{minor}.{patch}"


def changelog_has_version_section(folder, version):
    """Return True if CHANGELOG.md in folder already has a "## [version]" section.

    False (not just "no section") when CHANGELOG.md itself is missing. Single
    source for this check -- prepend_changelog_entry and bump_version.py's
    dry-run preview both call it instead of each keeping their own copy of the
    anchor regex."""
    changelog_path = os.path.join(folder, "CHANGELOG.md")
    if not os.path.exists(changelog_path):
        return False
    with open(changelog_path, "r", encoding="utf-8") as f:
        content = f.read()
    return bool(re.search(r"^## \[" + re.escape(version) + r"\]", content, re.MULTILINE))


def open_planned_improvements(folder):
    """Real bullet lines under CHANGELOG.md's '## Planned Improvements (Not Yet
    Released)' (the '- None Planned' placeholder excluded), or [] when the file
    or section is missing. Read-only: whether an item actually got done this
    round is a human call, so nothing here ever moves a bullet."""
    path = os.path.join(folder, "CHANGELOG.md")
    if not os.path.isfile(path):
        return []
    with open(path, encoding="utf-8") as f:
        content = f.read()
    m = re.search(r"^## Planned Improvements \(Not Yet Released\)[^\n]*\n(.*?)(?=^## |\Z)",
                  content, re.MULTILINE | re.DOTALL)
    if not m:
        return []
    return [ln.strip() for ln in m.group(1).splitlines()
            if re.match(r"\s*[-*]\s+\S", ln) and "None Planned" not in ln]


# A bullet that reads as a finished change: "Fixed: ...", "Added: ...", "Changed: ...",
# "Removed: ...", "Improved: ..." or "Added <thing>". Anything else under Planned
# Improvements ("? handle x?", "Xbox support - waiting on ...", "Changed launcher settings
# ...") is treated as an open plan.
_DONE_BULLET = re.compile(r"^[-*]\s+(?:(?:Fixed|Added|Changed|Removed|Improved)\s*:|Added\s)")
_PLANNED_PLACEHOLDER = re.compile(r"^[-*]\s+None(?:\s+Planned)?\.?\s*$", re.IGNORECASE)
_PLANNED_RE = re.compile(r"^## Planned Improvements \(Not Yet Released\)[^\n]*\n(.*?)(?=^## |\Z)",
                         re.MULTILINE | re.DOTALL)


def _planned_groups(body):
    """Split a Planned Improvements body into ([prose lines], [bullet groups]).

    A bullet group is a bullet line plus any indented continuation lines under it, as one
    string with the original line breaks, so a wrapped bullet moves or stays as a unit."""
    prose, groups = [], []
    for line in body.splitlines():
        if not line.strip():
            continue
        if re.match(r"\s*[-*]\s+\S", line):
            groups.append([line.strip()])
        elif groups:
            groups[-1].append(line.rstrip())
        else:
            prose.append(line)
    return prose, ["\n".join(g) for g in groups]


def split_planned_bullets(folder, move_all=False):
    """(shipped, left) bullets of CHANGELOG.md's Planned Improvements, in file order.

    shipped = bullets that read as done (_DONE_BULLET), or every bullet except the
    "None" / "None Planned" placeholder when move_all. Read-only; ([], []) when the file
    or section is missing."""
    path = os.path.join(folder, "CHANGELOG.md")
    if not os.path.isfile(path):
        return [], []
    with open(path, encoding="utf-8") as f:
        m = _PLANNED_RE.search(f.read())
    if not m:
        return [], []
    shipped, left = [], []
    for g in _planned_groups(m.group(1))[1]:
        first = g.split("\n", 1)[0]
        if _PLANNED_PLACEHOLDER.match(first):
            left.append(g)
        elif move_all or _DONE_BULLET.match(first):
            shipped.append(g)
        else:
            left.append(g)
    return shipped, left


def move_planned_to_version(folder, version, move_all=False):
    """Move the shipped Planned Improvements bullets into the (bare) ## [version] stub.

    Returns (moved, left), or None when nothing could be done: no CHANGELOG, no Planned
    section, no such version section, or that section already carries note text (it is
    never overwritten). The Planned section is deleted when nothing is left in it. Open
    plans stay exactly where they are; split_planned_bullets decides which is which."""
    path = os.path.join(folder, "CHANGELOG.md")
    if not os.path.isfile(path):
        return None
    with open(path, encoding="utf-8") as f:
        content = f.read()
    pm = _PLANNED_RE.search(content)
    vm = re.search(r"^## \[" + re.escape(version) + r"\][^\n]*\n(.*?)(?=^## |\Z)",
                   content, re.MULTILINE | re.DOTALL)
    if not pm or not vm:
        return None
    if not changelog_entry_is_empty(vm.group(1)):
        log_warn(os.path.basename(folder),
                 f"CHANGELOG.md [{version}] already has note text - not moving Planned bullets into it")
        return None
    shipped, left = split_planned_bullets(folder, move_all)
    if not shipped:
        return [], left
    prose, _groups = _planned_groups(pm.group(1))
    if prose or left:
        kept = "\n".join(prose + left)
        planned_new = "## Planned Improvements (Not Yet Released)\n\n" + kept + "\n\n"
    else:
        planned_new = ""
    stub_new = "\n" + "\n".join(shipped) + "\n\n"
    # Apply the later span first so the earlier span's offsets stay valid.
    spans = sorted([(pm.start(), pm.end(), planned_new), (vm.start(1), vm.end(1), stub_new)], reverse=True)
    for start, end, text in spans:
        content = content[:start] + text + content[end:]
    write_text_atomic(path, content)
    return shipped, left


def add_changelog_note(folder, version, note):
    """Add one bullet to CHANGELOG.md's ## [version] section.

    A bare stub ("- ") is replaced by the bullet; a section that already has note text (for
    example after bump_version.py --move-planned) gets it appended after the last bullet.
    `note` is the text without the leading "- " (one is stripped if given). Returns True if
    written, False when CHANGELOG.md or the section is missing or the bullet is already there."""
    path = os.path.join(folder, "CHANGELOG.md")
    if not os.path.isfile(path):
        return False
    bullet = "- " + re.sub(r"^\s*[-*]\s+", "", note.strip())
    with open(path, encoding="utf-8") as f:
        content = f.read()
    m = re.search(r"^## \[" + re.escape(version) + r"\][^\n]*\n(.*?)(?=^## |\Z)",
                  content, re.MULTILINE | re.DOTALL)
    if not m:
        return False
    body = m.group(1)
    if bullet in (line.strip() for line in body.splitlines()):
        return False
    if changelog_entry_is_empty(body):
        new_body = "\n" + bullet + "\n"
    else:
        new_body = "\n" + body.strip("\n") + "\n" + bullet + "\n"
    if m.end(1) < len(content):
        new_body += "\n"  # blank line before the next section; the last section ends with one newline
    write_text_atomic(path, content[:m.start(1)] + new_body + content[m.end(1):])
    return True


def changelog_entry_is_empty(entry):
    """True when a CHANGELOG entry (as returned by nexus_upload.extract_changelog_entry)
    carries no note text: only a date line and bare "-" / "*" bullets, which is
    what the stub bump_version.py prepends looks like until it is filled in.
    Releasing it would publish blank release notes."""
    for line in entry.splitlines():
        s = line.strip()
        if s in ("", "-", "*") or re.fullmatch(r"\d{4}-\d{2}-\d{2}", s):
            continue
        return False
    return True


def unreleased_intermediate_sections(changelog_src, marker_version, version):
    """Dated CHANGELOG sections strictly between the <version>.txt marker and the
    version being released, newest first, as [(ver, body_text)].

    release_extension.py uploads only the current version's section, so notes
    parked under a bumped-but-never-uploaded intermediate version are silently
    dropped from the Nexus changelog. The marker is NOT a reliable "last
    uploaded" signal -- a packaging-only run moves it, a manual upload leaves it
    stale -- so callers should warn and let a human fold, not auto-fold."""
    def key(v):
        return tuple(int(p) for p in v.split("."))

    out = []
    for m in re.finditer(r"^## \[(\d+\.\d+\.\d+)\][^\n]*\n(.*?)(?=^## |\Z)",
                         changelog_src, re.MULTILINE | re.DOTALL):
        ver = m.group(1)
        if key(marker_version) < key(ver) < key(version):
            out.append((ver, m.group(2).strip()))
    return sorted(out, key=lambda t: key(t[0]), reverse=True)


def prepend_changelog_entry(folder, version, date):
    """Prepend a new ## [version] - date section to CHANGELOG.md in folder.

    No-op if CHANGELOG.md does not exist. Inserts before the first existing
    ## [ heading, or appends after trailing content if none found.

    No-op if a ## [version] section for this exact version is already present:
    that means the entry was hand-written first, or bump_version already ran,
    and prepending a second empty stub buries the real notes and ships blank
    release notes (seen ~6 times). Does NOT catch notes parked under a
    differently-named heading (e.g. "Planned Improvements") -- that still needs
    a manual check."""
    changelog_path = os.path.join(folder, "CHANGELOG.md")
    if not os.path.exists(changelog_path):
        return
    if changelog_has_version_section(folder, version):
        log_warn(os.path.basename(folder),
                 f"CHANGELOG.md already has a [{version}] section - "
                 f"not prepending a stub; write notes into the existing one")
        return
    with open(changelog_path, "r", encoding="utf-8") as f:
        content = f.read()
    new_section = f"## [{version}] - {date}\n\n- \n\n"
    m = re.search(r"^## \[", content, re.MULTILINE)
    if m:
        content = content[: m.start()] + new_section + content[m.start():]
    else:
        content = content.rstrip("\n") + "\n\n" + new_section
    write_text_atomic(changelog_path, content)


# == Nexus Mods API helpers ====================================================

def parse_nexus_mod_url(url):
    """Parse a Nexus Mods URL into (domain, mod_id) or None.

    Handles: https://www.nexusmods.com/<domain>/mods/<mod_id>[?...][#...]
    Returns (domain: str, mod_id: int) or None."""
    m = re.search(r'nexusmods\.com/([^/]+)/mods/(\d+)', url)
    if not m:
        return None
    return m.group(1), int(m.group(2))


_NEXUS_HEADERS = {
    "User-Agent": NEXUS_USER_AGENT,
    "Accept": "application/json",
}

_nexus_games_cache = None


def nexus_list_games(api_key):
    """Fetch all Nexus Mods games (approved only). Caches result for the process lifetime.
    Returns a list of game dicts with at least 'name' and 'domain_name'. Returns [] on error."""
    global _nexus_games_cache
    if not api_key:
        return []
    if _nexus_games_cache is None:
        try:
            req = urllib.request.Request(
                "https://api.nexusmods.com/v1/games.json?include_unapproved=false",
                headers={"apikey": api_key, **_NEXUS_HEADERS},
            )
            with urllib.request.urlopen(req, timeout=_HTTP_TIMEOUT) as resp:
                _nexus_games_cache = json.loads(resp.read())
        except Exception as e:
            print(f"  Nexus games fetch error: {e}")
            return []
    return _nexus_games_cache


def is_valid_nexus_game_id(value):
    """True for a numeric Nexus game id: a positive int (bool excluded). The info.json "gameId" rule."""
    return isinstance(value, int) and not isinstance(value, bool) and value > 0


def nexus_game_id_for_domain(domain, api_key=None):
    """Return the numeric Nexus game id for a domain (the slug in nexusmods.com/<domain>), or None.

    Tries the full v1 games list first (one cached call), then a direct
    GET /v1/games/{domain}.json for a game that list leaves out, then Vortex's cached
    nexus_gamelist.json. Without api_key only the cache is tried. Returns an int."""
    _valid = is_valid_nexus_game_id

    if api_key:
        for game in nexus_list_games(api_key):
            if game.get("domain_name") == domain and _valid(game.get("id")):
                return game["id"]

        def _do():
            req = urllib.request.Request(
                f"https://api.nexusmods.com/v1/games/{urllib.parse.quote(domain)}.json",
                headers={"apikey": api_key, **_NEXUS_HEADERS},
            )
            with urllib.request.urlopen(req, timeout=_HTTP_TIMEOUT) as resp:
                return json.loads(resp.read()).get("id")

        try:
            gid = _execute_with_retry(_do, respect_retry_after=True)
            if _valid(gid):
                return gid
        except Exception:
            pass  # 404 = no such domain; fall through to the cache
    try:
        gid = load_nexus_gamelist().get(domain)
    except (OSError, ValueError, KeyError):
        return None
    return gid if _valid(gid) else None


def nexus_get_mod(domain, mod_id, api_key):
    """Fetch mod details from the Nexus v1 API.

    Returns (data_dict, rate_remaining_str_or_None). Retries up to 2 times on
    429 / 5xx / network errors (2 s, 4 s delays), honoring Retry-After on 429.
    Raises immediately on 404 or non-retryable 4xx errors."""
    req = urllib.request.Request(
        f"https://api.nexusmods.com/v1/games/{domain}/mods/{mod_id}.json",
        headers={"apikey": api_key, **_NEXUS_HEADERS},
    )
    result = {}

    def _do():
        with urllib.request.urlopen(req, timeout=_HTTP_TIMEOUT) as resp:
            result["data"] = json.loads(resp.read())
            result["remaining"] = resp.headers.get("X-RL-Daily-Remaining")

    _execute_with_retry(_do, respect_retry_after=True)
    return result["data"], result.get("remaining")


_NEXUS_V3 = "https://api.nexusmods.com/v3"
_NEXUS_V3_HEADERS = {"Accept": "application/json", "User-Agent": NEXUS_USER_AGENT}


def nexus_v3_get(path, api_key):
    """GET a Nexus Mods v3 endpoint.

    Uses certifi SSL context; retries up to 2 times on 429/5xx (honoring Retry-After).
    Returns the parsed JSON response body (the full dict, not just 'data' -- v3 shapes vary).
    Raises RuntimeError on persistent HTTP errors."""
    url = f"{_NEXUS_V3}{path}"
    headers = {"apikey": api_key, **_NEXUS_V3_HEADERS}

    def _do():
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=30, context=_SSL_CTX_NEXUS) as resp:
            return json.loads(resp.read())

    try:
        result = {}
        result["r"] = _execute_with_retry(_do, respect_retry_after=True)
    except urllib.error.HTTPError as e:
        body = ""
        try:
            body = e.read().decode("utf-8", errors="replace")
        except Exception:
            pass
        raise RuntimeError(f"nexus_v3_get {path}: HTTP {e.code} {e.reason} - {body[:200]}") from None
    return result["r"]


def fetch_vortex_extensions_feed():
    """GET the public v3 /vortex/extensions feed (no API key) and return the parsed response,
    {"data": {"extensions": [...], "themes": [...], "translations": [...]}}.

    One call lists every extension on Nexus with its published `version`, `mod_id` and (for a
    game extension) numeric `game_id`. Raises on a network error or an unexpected shape."""
    req = urllib.request.Request(f"{_NEXUS_V3}/vortex/extensions", headers=_NEXUS_V3_HEADERS)
    with urllib.request.urlopen(req, timeout=60) as resp:
        payload = json.loads(resp.read())
    data = payload["data"]
    for key in ("extensions", "themes", "translations"):
        if not isinstance(data[key], list):
            raise ValueError(f"data.{key} is not a list")
    return payload


def nexus_v3_post_json(path, body, api_key):
    """POST JSON to a Nexus Mods v3 endpoint.

    Uses certifi SSL context. Returns the parsed JSON response body.
    Not retried (POST is not idempotent). Raises RuntimeError on HTTP errors."""
    url = f"{_NEXUS_V3}{path}"
    payload = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={"apikey": api_key, "Content-Type": "application/json", **_NEXUS_V3_HEADERS},
    )
    try:
        with urllib.request.urlopen(req, timeout=60, context=_SSL_CTX_NEXUS) as resp:
            return json.loads(resp.read())
    except urllib.error.HTTPError as e:
        body_txt = ""
        try:
            body_txt = e.read().decode("utf-8", errors="replace")
        except Exception:
            pass
        raise RuntimeError(f"nexus_v3_post_json {path}: HTTP {e.code} {e.reason} - {body_txt[:400]}") from None


def nexus_v3_patch_json(path, body, api_key):
    """PATCH JSON to a Nexus Mods v3 endpoint (e.g. `/mods/{uid}`, editMod).

    Uses certifi SSL context. Returns the parsed JSON response body, or {} when the response is
    empty: the edit routes answer 204 No Content, which nexus_v3_post_json would fail to parse.
    Not retried (a failed PATCH may or may not have applied). Raises RuntimeError on HTTP errors."""
    url = f"{_NEXUS_V3}{path}"
    payload = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        method="PATCH",
        headers={"apikey": api_key, "Content-Type": "application/json", **_NEXUS_V3_HEADERS},
    )
    try:
        with urllib.request.urlopen(req, timeout=60, context=_SSL_CTX_NEXUS) as resp:
            raw = resp.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        body_txt = ""
        try:
            body_txt = e.read().decode("utf-8", errors="replace")
        except Exception:
            pass
        raise RuntimeError(f"nexus_v3_patch_json {path}: HTTP {e.code} {e.reason} - {body_txt[:400]}") from None


def nexus_get_mod_files(domain, mod_id, api_key):
    """Fetch the file list for a mod page from the Nexus v1 API.

    Returns the list of file dicts (file_id, name, category_name, version,
    uploaded_time, size_in_bytes, etc.) from the 'files' array. Retries up to
    2 times on 429 / 5xx / network errors."""
    req = urllib.request.Request(
        f"https://api.nexusmods.com/v1/games/{domain}/mods/{mod_id}/files.json",
        headers={"apikey": api_key, **_NEXUS_HEADERS},
    )

    def _do():
        with urllib.request.urlopen(req, timeout=_HTTP_TIMEOUT) as resp:
            return json.loads(resp.read())

    data = _execute_with_retry(_do, respect_retry_after=True)
    return data.get("files", [])


def nexus_get_file_download_link(domain, mod_id, file_id, api_key):
    """Get CDN download links for one mod file from the Nexus v1 API.

    Only works for Premium accounts (or a non-premium account with a valid
    nxm key/expires pair from an in-progress site download, not supported
    here). Returns a list of {name, short_name, URI} dicts, one per mirror,
    or raises RuntimeError on HTTP error (e.g. 403 for non-Premium)."""
    req = urllib.request.Request(
        f"https://api.nexusmods.com/v1/games/{domain}/mods/{mod_id}/files/{file_id}/download_link.json",
        headers={"apikey": api_key, **_NEXUS_HEADERS},
    )
    try:
        def _do():
            with urllib.request.urlopen(req, timeout=_HTTP_TIMEOUT) as resp:
                return json.loads(resp.read())
        return _execute_with_retry(_do, respect_retry_after=True)
    except urllib.error.HTTPError as e:
        body = ""
        try:
            body = e.read().decode("utf-8", errors="replace")
        except Exception:
            pass
        raise RuntimeError(
            f"nexus_get_file_download_link {domain}/{mod_id}/{file_id}: HTTP {e.code} {e.reason} - {body[:200]}"
        ) from None


def nexus_download_file(domain, mod_id, file_id, api_key, dest_path):
    """Download one mod file (by file_id) to dest_path via the first CDN mirror.

    Requires Premium (see nexus_get_file_download_link). Streams to disk
    rather than buffering in memory, so it's fine for large archives.
    Returns dest_path."""
    links = nexus_get_file_download_link(domain, mod_id, file_id, api_key)
    if not links:
        raise RuntimeError(f"nexus_download_file {domain}/{mod_id}/{file_id}: no download mirrors returned")
    # The CDN hands back file names unencoded, and urllib rejects a URL with a space in it.
    uri = urllib.parse.quote(links[0]["URI"], safe="%/:=&?~#+!$,;'@()*[]")
    req = urllib.request.Request(uri, headers={"User-Agent": NEXUS_USER_AGENT})
    os.makedirs(os.path.dirname(dest_path) or ".", exist_ok=True)
    with urllib.request.urlopen(req, timeout=60) as resp, open(dest_path, "wb") as out:
        shutil.copyfileobj(resp, out)
    return dest_path


_NEXUS_GRAPHQL_URL = "https://api.nexusmods.com/v2/graphql"


def nexus_graphql(query, api_key=None, variables=None):
    """POST a query/mutation to the Nexus Mods v2 GraphQL API.

    Most read fields need no auth (api_key may be None); pass it anyway when available,
    since a few fields (preferences, personalApiKey) require it. Returns the parsed
    response body ({'data': ..., 'errors': [...]}) -- v2 puts errors in a top-level
    'errors' array with HTTP 200, so callers must check that too, not just catch
    exceptions. Not retried, mirroring nexus_v3_post_json's POST-is-not-idempotent
    stance (this helper can also carry mutations, even though the audit scripts only
    ever send read-only queries through it). v2 has no rate-limit headers -- no adaptive
    backoff possible; batch multi-mod reads via query aliasing (~30 aliases/request is
    safe) and sleep between requests instead."""
    payload = {"query": query}
    if variables:
        payload["variables"] = variables
    headers = {"Content-Type": "application/json", **_NEXUS_HEADERS}
    if api_key:
        headers["apikey"] = api_key
    req = urllib.request.Request(
        _NEXUS_GRAPHQL_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30, context=_SSL_CTX_NEXUS) as resp:
            return json.loads(resp.read())
    except urllib.error.HTTPError as e:
        body = ""
        try:
            body = e.read().decode("utf-8", errors="replace")
        except Exception:
            pass
        raise RuntimeError(f"nexus_graphql: HTTP {e.code} {e.reason} - {body[:400]}") from None


_NEXUS_CONTENTS_PAGE = 80  # modFileContents caps count at 80 server-side
_NEXUS_CONTENTS_ALIASES = 25  # pages fetched per request once the total is known


def _nexus_preview_paths(preview):
    """Return the archive's file paths from a content preview.

    Nexus serves two shapes: a flat manifest with a "files" list of {"file_path"},
    and an older tree of {"name", "type", "children"} nodes."""
    if isinstance(preview.get("files"), list):
        return [entry.get("file_path", "") for entry in preview["files"]]
    paths = []

    def walk(node, prefix):
        name = node.get("name", "")
        full = f"{prefix}/{name}" if prefix else name
        if node.get("type") == "directory":
            for child in node.get("children") or []:
                walk(child, full)
        else:
            paths.append(full)

    for child in preview.get("children") or []:
        walk(child, "")
    return paths


def _nexus_quote_link(link):
    """Percent-encode a content preview link. Nexus builds it from the archive name
    unescaped, so a name with spaces or non-ASCII characters is not a valid URL as given.
    Existing %XX escapes and the URL's structural characters are kept."""
    return urllib.parse.quote(link, safe=":/?&=#%")


def _nexus_contents_field(alias, game_num, file_id, offset):
    return (
        f"{alias}: modFileContents(filter: {{ gameId: [{{ value: {game_num}, op: EQUALS }}], "
        f"fileId: [{{ value: {int(file_id)}, op: EQUALS }}] }}, "
        f"count: {_NEXUS_CONTENTS_PAGE}, offset: {offset}) {{ totalCount nodes {{ filePath }} }}"
    )


def _nexus_graphql_data(query, api_key):
    response = nexus_graphql(query, api_key)
    if response.get("errors"):
        raise RuntimeError(response["errors"][0].get("message", "GraphQL error"))
    return response.get("data") or {}


def nexus_file_contents(game_num, file_id, api_key):
    """Return one archive's file paths from the v2 GraphQL file index (modFileContents).

    An empty list means the index has no entries for the file, which happens for some
    recent uploads, so it must not be read as an empty archive."""
    first = _nexus_graphql_data("{ " + _nexus_contents_field("p0", game_num, file_id, 0) + " }", api_key)["p0"]
    paths = [node["filePath"] for node in first["nodes"]]
    offsets = list(range(_NEXUS_CONTENTS_PAGE, first["totalCount"], _NEXUS_CONTENTS_PAGE))
    for start in range(0, len(offsets), _NEXUS_CONTENTS_ALIASES):
        batch = offsets[start : start + _NEXUS_CONTENTS_ALIASES]
        fields = " ".join(_nexus_contents_field(f"p{off}", game_num, file_id, off) for off in batch)
        data = _nexus_graphql_data("{ " + fields + " }", api_key)
        for off in batch:
            paths += [node["filePath"] for node in data[f"p{off}"]["nodes"]]
    return paths


def nexus_archive_paths(entry, game_num, api_key):
    """Return (paths, note) for one v1 file entry (from nexus_get_mod_files): the archive's
    file paths, "/"-separated, read from Nexus's content preview, else from the GraphQL file
    index. Nothing is downloaded. paths is None when no listing was found; note says where
    the listing came from or why there is none (None for a plain content preview)."""
    link = entry.get("content_preview_link")
    if link:
        try:
            return _nexus_preview_paths(http_get_json(_nexus_quote_link(link))), None
        except Exception as err:
            reason = f"content preview failed: {err}"
    else:
        reason = "no content preview"
    if not game_num:
        return None, f"{reason}; numeric game id unknown, GraphQL fallback skipped"
    try:
        paths = nexus_file_contents(game_num, entry.get("file_id"), api_key)
    except Exception as err:
        return None, f"{reason}; GraphQL fallback failed: {err}"
    if not paths:
        return None, f"no listing: {reason}; GraphQL file index has no entries either"
    return paths, f"{reason}; listing from GraphQL file index"


def nexus_get_current_user(api_key):
    """Fetch the authenticated account's identity via v1 GET /v1/users/validate.json.
    Returns the parsed dict (user_id, key_id, name, email, is_premium, ...). Retries up
    to 2 times on 429/5xx/network errors."""
    req = urllib.request.Request(
        "https://api.nexusmods.com/v1/users/validate.json",
        headers={"apikey": api_key, **_NEXUS_HEADERS},
    )

    def _do():
        with urllib.request.urlopen(req, timeout=_HTTP_TIMEOUT) as resp:
            return json.loads(resp.read())

    return _execute_with_retry(_do, respect_retry_after=True)


# == Platform / filesystem helpers =============================================

def find_vortex_exe():
    """Return the path to Vortex.exe if found, else None.
    Checks the default install location first, then PATH."""
    candidates = [
        r"C:\Program Files\Black Tree Gaming Ltd\Vortex\Vortex.exe",
        shutil.which("Vortex.exe") or "",
    ]
    for path in candidates:
        if path and os.path.isfile(path):
            return path
    return None


# Repo-facing files that live in an extension folder but are never part of the
# extension Vortex runs: the generated docs, the hand-written mod page description
# (its install-notes list is refreshed by generate_notes.js --description) and the
# *.bak that port_to_template.py and hand edits leave behind. Also every *.zip:
# a past release's zip (possibly under an older name) is left in the folder, and
# Nexus quarantines any upload that contains a nested archive. Wildcard patterns
# matched against file names. release_extension.py keeps them out of the released
# zip, deploy_to_vortex.py out of the plugins folder.
PACKAGE_EXCLUDES = [
    "EXTENSION_EXPLAINED.md",
    "NOTES_FOR_MOD_AUTHORS.md",
    "NOTES_FOR_MOD_AUTHORS.bbcode",
    "DESCRIPTION.bbcode",
    "*.bak",
    "*.zip",
]


def safe_rmtree(path, hint=None):
    """Remove a directory tree, retrying once on PermissionError after 1 second.

    On retry, read-only bits are cleared via an error handler before the
    per-file delete is re-attempted. That handler swallows every per-file error,
    so the retry rmtree itself never raises for a still-locked file; the folder
    is re-checked afterwards and a PermissionError raised if anything survived.
    hint: shown in the warning when PermissionError is caught."""
    def _on_err(func, fpath, _exc):
        try:
            os.chmod(fpath, 0o777)
            func(fpath)
        except Exception:
            pass

    # onexc= replaces deprecated onerror= in Python 3.12+
    retry_kwargs = ({'onexc': _on_err} if sys.version_info >= (3, 12)
                    else {'onerror': _on_err})

    try:
        shutil.rmtree(path)
    except PermissionError as e:
        msg = hint or "ensure no process is locking the folder"
        print(f"  WARNING - {e}. {msg}. Retrying in 1s...")
        time.sleep(1)
        try:
            shutil.rmtree(path, **retry_kwargs)
            if os.path.exists(path):
                raise PermissionError(f"{path} could not be fully removed")
        except PermissionError as e2:
            print(f"  ERROR - {e2}. {msg}. Could not remove folder.")
            raise


def touch_empty(path, force=False):
    """Create an empty file at path atomically. No-op if file exists and force=False."""
    if not force and os.path.isfile(path):
        return
    tmp = str(path) + ".tmp"
    with open(tmp, "wb"):
        pass
    os.replace(tmp, path)


# Hardcoded aliases for extensions whose deployed Vortex folder name diverges
# too far from game_id/GAME_NAME for the cleaning rules in find_vortex_plugin_folder
# to bridge -- acronyms ("RFG" for "Red Faction Guerrilla", "WotWT" for "Whispers
# of the Witch Tree"), abbreviations ("TPP" for "The Phantom Pain"), or a renamed
# GAME_NAME with reordered words ("Classic and Remaster" folder vs current
# "Remaster and Classic" name). Add an entry only after --all --dry-run shows a
# spurious "create" for an already-published game (cross-check
# reference_unreleased_extensions.md memory first -- most "create" hits are
# legitimately unpublished extensions, not a matcher bug).
_FOLDER_NAME_ALIASES = {
    "metalgearsolidvtpp": "Metal Gear Solid V TPP",
    "unchartedlegacyofthievescollection": "Uncharted Legacy of Thieves",
    "mandragorawhispersofthewitchtree": "Mandragora WotWT",
    "redfactionguerrillaremarstered": "RFG Re-Mars-tered",
    "systemshock225thanniversaryremaster": "System Shock 2 Classic and Remaster",
}


def find_vortex_plugin_folder(game_id, game_name=None, plugins_dir=None):
    """Return the deployed plugin folder path for game_id in Vortex's plugins dir, or None.

    Searches plugins_dir when given (e.g. VORTEX_DEV_PLUGINS_DIR), else
    VORTEX_PLUGINS_DIR (env var, default: the installed Vortex's plugins folder).
    Match priority:
      1. A folder named for the id, each form checked against the whole listing
         before the next: "<id>" (the folder Vortex installs an extension with an
         info.json "id" into), then "game-<id>" / "helper-<id>" (the name an earlier
         deploy_to_vortex.py run created), then "<id>-<suffix>" (e.g. "subnautica2-1.2.0")
      2. "Vortex Extension Update - <name> v*" folder (deployed via Nexus in-app
         update) whose cleaned name portion equals the cleaned game_id or game_name
      3. Any folder whose cleaned name equals the cleaned game_id or game_name
      4. Substring hits, the update-folder form first, then any folder

    A game_id in _FOLDER_NAME_ALIASES contributes its cleaned alias as a third
    candidate string alongside game_id and game_name at every step above --
    same priority, not a separate pass -- for the handful of extensions whose
    deployed folder name is an acronym, abbreviation, or word-reordered rename
    that the cleaning rules below cannot bridge on their own.

    Every exact form outranks every substring form, across the passes and not
    merely within one, so a game id contained in another game's id
    ("reddeadredemption" in "reddeadredemption2support", "theouterworlds" in
    "theouterworlds2") cannot resolve to the longer-named extension. Ranking
    substring hits only within a pass is not enough: "The Outer Worlds" matches
    the update folder for "The Outer Worlds 2" by substring in pass 2, which
    would win before the exactly-named "The Outer Worlds Vortex Extension"
    folder is ever considered in pass 3.

    Cleaning normalizes underscores to spaces (newer deployed folders use the
    underscore-delimited "{Name}_Vortex_Extension_{version}_{hash}" form),
    normalizes "&" to "and", folds "40,000"/"40000" to "40K" (same convention
    as normalize_game_name), folds "Heart of Chornobyl" to "HoC" (Nexus
    in-app-update folders abbreviate it), drops "25th Anniversary" (older
    deployed folders were named before that wording was added to GAME_NAME),
    and applies roman_to_arabic before lowercasing, so display names with
    "&", Roman numerals, spelled-out "40,000", "Heart of Chornobyl", or
    "25th Anniversary" ("DOOM I & II", "Battlefront II", "Warhammer 40,000:
    Space Marine 2", "S.T.A.L.K.E.R. 2 Heart of Chornobyl", "System Shock 2:
    25th Anniversary Remaster") match folders using "and"/Arabic/"40K"/"HoC"/
    dropped-wording ("DOOM I and II", "battlefront2", "Warhammer 40K Space
    Marine 2", "STALKER 2 HoC", "System Shock 2 Remaster")."""
    plugins_dir = plugins_dir or VORTEX_PLUGINS_DIR
    if not os.path.isdir(plugins_dir):
        return None
    try:
        entries = os.listdir(plugins_dir)
    except OSError:
        return None

    gid_lower = game_id.lower()

    # Pass 1: a folder named for the id. One tier at a time over the whole listing,
    # so the bare "<id>" folder always beats a prefixed or versioned one.
    id_forms = (
        lambda el: el == gid_lower,
        lambda el: el in (GAME_PREFIX + gid_lower, HELPER_PREFIX + gid_lower),
        lambda el: el.startswith(gid_lower + "-"),
    )
    for is_form in id_forms:
        for entry in entries:
            full = os.path.join(plugins_dir, entry)
            if is_form(entry.lower()) and os.path.isdir(full):
                return full

    # Pass 2: "Vortex Extension Update - <name> v*" naming (Vortex in-app update folder)
    # Compare the stripped name portion against both game_id and game_name.
    _vu_prefix = re.compile(r'^vortex extension update - (.+?) v\d', re.IGNORECASE)
    _vu_suffix = re.compile(r'\s+vortex extension.*$', re.IGNORECASE)
    def _clean(s):
        # Normalize underscores to spaces first: newer deployed folders use
        # "{Name}_Vortex_Extension_{version}_{hash}" (underscore-delimited),
        # older ones use spaces. Without this the suffix strip below (\s+...)
        # and roman_to_arabic's \b boundaries fail on underscore forms.
        s = s.replace('_', ' ')
        # Drop trailing " Vortex Extension[ CB1...]" suffix, normalize ampersand
        # to "and" (display names use "&", deployed folders use "and"), fold
        # spelled-out "40,000"/"40000" to "40K" (mirrors normalize_game_name,
        # but also catches the comma-less form used in GAME_ID strings), then
        # roman_to_arabic before lowercasing (its patterns are uppercase-cased),
        # so "Battlefront II"/"Battlefront 2" and "I & II"/"I and II" collapse.
        s = _vu_suffix.sub('', s).replace('&', ' and ')
        s = re.sub(r'40,?000', '40K', s, flags=re.IGNORECASE)
        s = re.sub(r'heart\s+of\s+chornobyl', 'HoC', s, flags=re.IGNORECASE)
        s = re.sub(r'25th\s+anniversary\s+', '', s, flags=re.IGNORECASE)
        return re.sub(r'[^a-z0-9]', '', roman_to_arabic(s).lower())

    gid_clean = _clean(game_id)
    name_clean = _clean(game_name) if game_name else None
    alias_clean = _clean(_FOLDER_NAME_ALIASES[game_id]) if game_id in _FOLDER_NAME_ALIASES else None

    # An exact match always beats a substring one, and the whole listing is
    # scanned before a substring hit is accepted. A game id that is a prefix of
    # another game's id ("reddeadredemption" inside "reddeadredemption2support",
    # "doom" inside "doom3") otherwise resolves to whichever folder os.listdir
    # happened to return first, which silently overwrites the wrong extension.
    vu_exact = None
    vu_substr = None
    for entry in entries:
        m = _vu_prefix.match(entry)
        if not m:
            continue
        entry_name_clean = _clean(m.group(1))
        full = os.path.join(plugins_dir, entry)
        if not os.path.isdir(full):
            continue
        if entry_name_clean and entry_name_clean in (gid_clean, name_clean, alias_clean):
            vu_exact = full
            break
        if vu_substr is None and (
                (gid_clean and gid_clean in entry_name_clean)
                or (name_clean and name_clean in entry_name_clean)
                or (alias_clean and alias_clean in entry_name_clean)):
            vu_substr = full
    if vu_exact:
        return vu_exact

    # Pass 3: fuzzy game_name match against any folder (original fallback),
    # exact before substring for the same reason as pass 2. Runs even when
    # pass 2 produced a substring hit, because that hit is only accepted below
    # once no folder anywhere has matched exactly.
    fuzzy_exact = None
    fuzzy_substr = None
    for entry in entries:
        ec = _clean(entry)
        full = os.path.join(plugins_dir, entry)
        if not os.path.isdir(full):
            continue
        if ec and ec in (gid_clean, name_clean, alias_clean):
            fuzzy_exact = full
            break
        if fuzzy_substr is None and (
                (gid_clean and gid_clean in ec) or (name_clean and name_clean in ec)
                or (alias_clean and alias_clean in ec)):
            fuzzy_substr = full

    return fuzzy_exact or vu_substr or fuzzy_substr


def open_in_default_app(path):
    """Open path in the system default application (Windows: os.startfile)."""
    startfile = getattr(os, 'startfile', None)
    if startfile:
        startfile(path)


_WINDOWS_RESERVED_NAMES = {
    'CON', 'PRN', 'AUX', 'NUL',
    'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9',
    'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9',
}


def safe_windows_dirname(name):
    """Strip invalid Windows dir name chars, trailing dots/spaces, and reject reserved names."""
    name = re.sub(r'[<>:"/\\|?*]', '', name).rstrip('. ').strip()
    if name.upper() in _WINDOWS_RESERVED_NAMES:
        name = '_' + name
    return name


def read_id_list(filepath):
    """Read a text file and return a list of IDs (stripped, non-empty lines).

    A "#" starts a comment, so a hand-maintained list can note why an id is on it
    ("balatro  # waiting on ...") or carry whole comment lines; ids never contain "#"."""
    if not os.path.isfile(filepath):
        return []
    with open(filepath, encoding="utf-8") as f:
        ids = (line.split("#", 1)[0].strip() for line in f)
        return [gid for gid in ids if gid]


def write_id_list(filepath, game_ids):
    """Write a sorted list of IDs to a file atomically, one per line."""
    write_text_atomic(filepath, "".join(gid + "\n" for gid in sorted(game_ids)))


def is_load_order_game(src):
    """Return True if the extension registers a load order and is not a UE4/5 game."""
    return "context.registerLoadOrder" in src and detect_engine(src) != "UE4-5"


def is_multi_game_extension(src):
    """Return True if the extension registers more than one game.

    That is more than one context.registerGame call, or applyGame(context, ...) called
    more than once - an extension whose one applyGame serves every game it bundles
    (robocoproguecity) has a single registerGame call in the source.

    A handful of extensions bundle several distinct games (or game variants with
    their own store app ids) behind one Nexus page - windrose (base + dedicated
    server), doom3 (standard + BFG edition), gzdoom (front end for several IWADs),
    ninjagaidenmastercollection (three separate Sigma/Razor's Edge games), and
    similar. Each registerGame call there gates its own GAME_ID variant, so
    per-variant code (store links, action buttons) usually needs to key off the
    matching variant's own constants rather than a single shared one.

    Comments are stripped first so a disabled/example registerGame call in a
    toggled-off block does not count.
    """
    stripped = strip_js_comments(src)
    apply_calls = len(re.findall(r"(?<!function )applyGame\(context,", stripped))
    return stripped.count("context.registerGame(") > 1 or apply_calls > 1


def is_merge_game(src):
    """Return True if the extension calls context.registerMerge and is not an Unreal game.

    Comments are stripped first, so a registerMerge sitting inside a disabled
    block-toggle region does not count as a live registration.

    Unreal games are excluded because their file merging is handled by the shared
    UE templates rather than per-game merge handlers, which would otherwise swamp
    the list once a template picked the call up.
    """
    return ("context.registerMerge" in strip_js_comments(src)
            and detect_engine(src) not in ("UE4-5", "UE2-3"))


# A mergeMods value that is a function literal: `function`, `(a, b) => `, or `mod => `.
# Deliberately does not match a bare identifier (`mergeMods: reZip`), because those are
# boolean consts in this repo rather than callbacks - see has_mergemods_callback.
_MERGEMODS_CALLBACK_RE = re.compile(
    r'["\']?mergeMods["\']?\s*:\s*(?:async\s+)?'
    r'(?:function\b|\([^)]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)')


def has_mergemods_callback(src):
    """Return True if a non-Unreal extension gives mergeMods a callback rather than a flag.

    `mergeMods` on IGame or a mod type decides the deployment destination folder: `true`
    merges every mod into one tree, `false` gives each its own folder, and a function
    returns the folder name per mod. The callback form is how an extension writes a
    numbered load-order prefix into the folder name at deploy time.

    This is a different feature from context.registerMerge, which merges file contents -
    see is_merge_game. Almost every extension sets the boolean form somewhere in its game
    spec, so only the callback form is worth listing.

    Comments are stripped first, and only a literal function value counts. A value that
    is a bare identifier is not matched: those are boolean consts in these extensions
    (`mergeMods: reZip`), and resolving the name would mean evaluating the module.
    """
    return (_MERGEMODS_CALLBACK_RE.search(strip_js_comments(src)) is not None
            and detect_engine(src) not in ("UE4-5", "UE2-3"))


# Chars after which a '/' starts a regex literal rather than a division operator.
_REGEX_PRECEDERS = set("=({[,;:!&|?+-*~^%<>\n")


def strip_js_comments(src):
    """Return src with // and /* */ comments blanked out.

    String, template and regex literals are preserved, so the '//' inside a URL is
    never mistaken for a comment. Comment bodies are replaced with spaces (newlines
    kept) rather than deleted, so character offsets and line numbers stay stable.

    This correctly resolves the extensions' block-toggle idiom, where a leading '/*'
    disables a region and a leading '//*' enables it, both closed by '//*/':

        /*  ... disabled ...  //*/      -> '/*' opens a block comment, '//*/' ends it
        //* ... enabled  ...  //*/      -> both markers are just line comments
    """
    out = []
    i = 0
    n = len(src)
    prev_significant = "\n"
    while i < n:
        c = src[i]
        nxt = src[i + 1] if i + 1 < n else ""

        if c == "/" and nxt == "/":                      # line comment
            while i < n and src[i] != "\n":
                out.append(" ")
                i += 1
            continue

        if c == "/" and nxt == "*":                      # block comment
            out.append("  ")
            i += 2
            while i < n and not (src[i] == "*" and i + 1 < n and src[i + 1] == "/"):
                out.append("\n" if src[i] == "\n" else " ")
                i += 1
            out.append("  ")
            i += 2
            continue

        if c in "\"'`":                                  # string / template literal
            quote = c
            out.append(c)
            i += 1
            while i < n:
                if src[i] == "\\":
                    out.append(src[i:i + 2])
                    i += 2
                    continue
                out.append(src[i])
                if src[i] == quote:
                    i += 1
                    break
                i += 1
            prev_significant = quote
            continue

        if c == "/" and prev_significant in _REGEX_PRECEDERS:   # regex literal
            out.append(c)
            i += 1
            in_class = False                              # '/' inside [...] does not end the regex
            while i < n:
                if src[i] == "\\":
                    out.append(src[i:i + 2])
                    i += 2
                    continue
                if src[i] == "[":
                    in_class = True
                elif src[i] == "]":
                    in_class = False
                out.append(src[i])
                if src[i] == "\n" or (src[i] == "/" and not in_class):
                    i += 1
                    break
                i += 1
            prev_significant = "/"
            continue

        out.append(c)
        if not c.isspace():
            prev_significant = c
        elif c == "\n":
            prev_significant = "\n"
        i += 1

    return "".join(out)


def mask_comments_and_strings(src):
    """Return src with comments AND string/template/regex literal BODIES blanked out too.

    Fork of strip_js_comments: same length-preserving walk, but the string/template/regex
    branches blank their contents as well (not just comments), so a scan copy never
    contains a call-site name sitting inside a comment or a string/template literal.
    Delimiter chars ("'`/) are kept, and real newlines are preserved wherever the
    original had one (including inside a backslash escape pair), so character offsets
    line up 1:1 with the original source.

    Only meant for LOCATING call sites via regex/search. Always read the ORIGINAL source
    at the matched offsets to extract real code -- this masked copy has no usable content
    of its own past the delimiters.
    """
    out = []
    i = 0
    n = len(src)
    prev_significant = "\n"
    while i < n:
        c = src[i]
        nxt = src[i + 1] if i + 1 < n else ""

        if c == "/" and nxt == "/":                      # line comment
            while i < n and src[i] != "\n":
                out.append(" ")
                i += 1
            continue

        if c == "/" and nxt == "*":                      # block comment
            out.append("  ")
            i += 2
            while i < n and not (src[i] == "*" and i + 1 < n and src[i + 1] == "/"):
                out.append("\n" if src[i] == "\n" else " ")
                i += 1
            out.append("  ")
            i += 2
            continue

        if c in "\"'`":                                  # string / template literal
            quote = c
            out.append(c)
            i += 1
            while i < n:
                if src[i] == "\\":
                    escaped = src[i + 1] if i + 1 < n else ""
                    out.append(" ")
                    out.append("\n" if escaped == "\n" else " ")
                    i += 2
                    continue
                if src[i] == quote:
                    out.append(quote)
                    i += 1
                    break
                out.append("\n" if src[i] == "\n" else " ")
                i += 1
            prev_significant = quote
            continue

        if c == "/" and prev_significant in _REGEX_PRECEDERS:   # regex literal
            out.append(c)
            i += 1
            in_class = False                              # '/' inside [...] does not end the regex
            while i < n:
                if src[i] == "\\":
                    escaped = src[i + 1] if i + 1 < n else ""
                    out.append(" ")
                    out.append("\n" if escaped == "\n" else " ")
                    i += 2
                    continue
                if src[i] == "[":
                    in_class = True
                elif src[i] == "]":
                    in_class = False
                elif src[i] == "\n":
                    out.append("\n")
                    i += 1
                    break
                elif src[i] == "/" and not in_class:
                    out.append("/")
                    i += 1
                    break
                out.append(" " if src[i] not in "\n" else "\n")
                i += 1
            prev_significant = "/"
            continue

        out.append(c)
        if not c.isspace():
            prev_significant = c
        elif c == "\n":
            prev_significant = "\n"
        i += 1

    return "".join(out)


_BRACKET_OPEN = "([{"
_BRACKET_CLOSE = ")]}"


def find_matching_bracket(masked, open_pos):
    """Return the offset in masked of the bracket that closes the one at open_pos.

    masked[open_pos] must be one of '([{'. Depth is tracked across all three bracket
    types together since they always nest properly in valid JS. masked should come from
    mask_comments_and_strings (or an equally string/comment-blanked copy) so a bracket
    inside a string or comment is never mistaken for a structural one. Returns None if
    EOF is reached before depth returns to 0 (unbalanced -- caller must skip, never
    guess)."""
    depth = 0
    n = len(masked)
    i = open_pos
    while i < n:
        c = masked[i]
        if c in _BRACKET_OPEN:
            depth += 1
        elif c in _BRACKET_CLOSE:
            depth -= 1
            if depth == 0:
                return i
        i += 1
    return None


def split_top_level_masked(masked, start, end):
    """Return [(piece_start, piece_end), ...] offsets for masked[start:end], split on
    depth-0 commas, each piece trimmed of surrounding whitespace. Empty pieces (a
    trailing comma, or otherwise) are dropped -- callers check the resulting count.

    Offsets are meant to be sliced out of the ORIGINAL source the masked copy was built
    from (mask_comments_and_strings is length-preserving), not out of masked itself."""
    pieces = []
    depth = 0
    piece_start = start
    i = start
    while i < end:
        c = masked[i]
        if c in _BRACKET_OPEN:
            depth += 1
        elif c in _BRACKET_CLOSE:
            depth -= 1
        elif c == "," and depth == 0:
            pieces.append((piece_start, i))
            piece_start = i + 1
        i += 1
    pieces.append((piece_start, end))

    trimmed = []
    for s, e in pieces:
        while s < e and masked[s].isspace():
            s += 1
        while e > s and masked[e - 1].isspace():
            e -= 1
        if s < e:
            trimmed.append((s, e))
    return trimmed


_VORTEX_API_DESTRUCTURE_RE = re.compile(
    r"(?:const|let)\s*\{([^{}]*?)\}\s*=\s*require\(\s*['\"]vortex-api['\"]\s*\)",
    re.DOTALL,
)
_VORTEX_API_NAMESPACE_RE = re.compile(
    r"(?:const|let)\s+(\w+)\s*=\s*require\(\s*['\"]vortex-api['\"]\s*\)"
)


def ensure_vortex_api_name(src, name):
    """Ensure `name` is destructure-imported from require('vortex-api') somewhere in src.

    Returns (new_src, added, reason). added is True only when a new name was actually
    inserted. reason is None when nothing needs doing (name already present, or it was
    just added); otherwise a string explaining why src was returned UNCHANGED and the
    caller should skip the whole file rather than leave call sites referencing an
    unimported name -- a namespace-style `const api = require('vortex-api')` needs
    `api.<name>` at every call site instead of a bare name (different rewrite, not this
    helper's job), and more than one destructure of the same module is ambiguous.

    Uses the destructure-then-namespace detection shape for the "does this file already
    have vfs/fsp bound" problem."""
    matches = list(_VORTEX_API_DESTRUCTURE_RE.finditer(src))
    if not matches:
        ns = _VORTEX_API_NAMESPACE_RE.search(src)
        if ns:
            return src, False, f"namespace-style require('vortex-api') as `{ns.group(1)}` -- hand migrate"
        return src, False, "no require('vortex-api') destructure found"

    # A big UE4-5-shaped file has one real module-level import plus several small
    # function-scoped ones for UI bits (`const { Icon } = require('vortex-api')`,
    # `const { Toggle, More, MainContext } = require('vortex-api')`, ...). Those never
    # bind `util`, so they're not real candidates and don't make this ambiguous -- only
    # bail when more than one destructure ACTUALLY binds util (genuinely ambiguous).
    util_matches = [m for m in matches if re.search(r"(?<![\w$])util\b", m.group(1))]
    candidates = util_matches or matches
    if len(candidates) > 1:
        return src, False, f"{len(candidates)} require('vortex-api') destructures bind `util` -- hand migrate"

    m = candidates[0]
    names = m.group(1)
    if re.search(rf"(?<![\w$]){re.escape(name)}\b", names):
        return src, False, None  # already present

    core = names.rstrip()
    sep = "" if core == "" or core.endswith(",") else ","
    insert_at = m.start(1) + len(core)
    new_src = src[:insert_at] + f"{sep} {name}" + src[insert_at:]
    return new_src, True, None


def js_files_in(folder, paths):
    """Append every top-level *.js file in folder to paths (sorted, non-recursive).
    No-op if folder does not exist. Shared file-walk step for repo-wide codemods
    (and any future one) so their scope-scanning logic stays identical."""
    if not os.path.isdir(folder):
        return
    for entry in sorted(os.listdir(folder)):
        p = os.path.join(folder, entry)
        if os.path.isfile(p) and entry.endswith(".js"):
            paths.append(p)


def batch_slice(items, batch):
    """Return the N-th of TOTAL contiguous alphabetical chunks of items ('N/TOTAL').

    Used to split a big scope (e.g. all game-* folders) into reproducible, human-
    checkable wave boundaries for a repo-wide codemod."""
    n_str, total_str = batch.split("/")
    n, total = int(n_str), int(total_str)
    if not (1 <= n <= total):
        raise ValueError(f"--batch {batch}: N must be between 1 and {total}")
    size = -(-len(items) // total)  # ceil division without importing math
    start = (n - 1) * size
    return items[start:start + size]


# Audit suppression marker. A JS comment that records a deliberate exception to one of
# patch_extensions.py's --audit rules, so the finding is reported as suppressed instead
# of coming back as a fresh to-do on every run:
#
#     //!audit-skip: store-id - xbox build sits in the protected WindowsApps folder
#
# Rule names are comma-separated; the reason after the ' - ' separator is required,
# because a bare marker is how a suppression list rots. Same contract as the Python
# side's `# noqa: <rule>`. The '//!' prefix is an existing convention in the extensions.
AUDIT_SKIP_STORE_ID = "store-id"
AUDIT_SKIP_FOMOD = "fomod-check"
AUDIT_SKIP_PRIORITY = "installer-priority"
AUDIT_SKIP_MODPAGE = "modpage-tags"
AUDIT_SKIP_STEAM_APPINFO = "steam-appinfo"

_AUDIT_SKIP_RE = re.compile(
    r'//!\s*audit-skip\s*:\s*([A-Za-z0-9_\-]+(?:\s*,\s*[A-Za-z0-9_\-]+)*)\s+-\s+(\S.*?)\s*$'
)


def audit_skip_rules(line):
    """Return {rule: reason} for every audit-skip rule marked on a single source line.

    Empty dict when the line carries no marker, or carries one with no reason text.
    An unexplained suppression is ignored on purpose: the finding stays live and shows
    up in the report rather than being silently hidden.
    """
    m = _AUDIT_SKIP_RE.search(line)
    if not m:
        return {}
    reason = m.group(2).strip()
    if not reason:
        return {}
    return {r.strip(): reason for r in m.group(1).split(",") if r.strip()}


def audit_skip_lines(src, rule, *, wrapped=True):
    """Return {1-based line number: reason} for every line in src suppressing rule.

    With wrapped=True (default) a marker on a comment-only line also covers the
    contiguous `//` comment lines directly under it, so a reason wrapped over
    several comment lines still reaches the code line below. The audits then match
    a finding on the code line or the line above it (the last comment line). A
    marker trailing code covers only its own line, and a following line carrying
    its own audit-skip marker ends the run. wrapped=False returns only the marker
    lines themselves, for audits that scan the neighbouring lines' text (the
    store-id audit searches them for constant names, so wrapped reason text could
    park the wrong store)."""
    lines = src.splitlines()
    hits = {}
    for lineno, line in enumerate(lines, 1):
        rules = audit_skip_rules(line)
        if rule not in rules:
            continue
        hits[lineno] = rules[rule]
        if not wrapped or not line.lstrip().startswith("//"):
            continue
        nxt = lineno
        while nxt < len(lines):
            follow = lines[nxt]
            if not follow.lstrip().startswith("//") or audit_skip_rules(follow):
                break
            nxt += 1
            hits.setdefault(nxt, rules[rule])
    return hits


def store_id_skip_reason(src_lines, skip_lines, const):
    """Return the audit-skip reason covering const in this file, or None.

    A marker covers a constant when it sits on a line that names it - the const
    declaration itself, or the commented-out wiring line - or on a comment-only line
    directly above such a line. A marker trailing code covers only its own line, so it
    cannot reach down and park the neighbouring store's constant. A covered constant is
    parked whole: every finding it carries is suppressed together, because a
    half-wired store is not a state worth reporting.
    """
    name_re = re.compile(rf'\b{re.escape(const)}\b')
    for lineno, reason in skip_lines.items():
        marker_only = src_lines[lineno - 1].lstrip().startswith("//")
        for probe in (lineno, lineno + 1):
            if probe == lineno + 1 and not marker_only:
                continue
            if 1 <= probe <= len(src_lines) and name_re.search(src_lines[probe - 1]):
                return reason
    return None


def is_store_id_parked(src, const):
    """Return True if a store-id audit-skip marker covers const in src.

    The resolve passes and add_to_discovery_ids use this to stop re-offering a candidate that was already
    hand-checked and rejected (GOG's 1998 Resident Evil 2 for the 2019 game).
    """
    skip_lines = audit_skip_lines(src, AUDIT_SKIP_STORE_ID, wrapped=False)
    return bool(skip_lines) and store_id_skip_reason(src.splitlines(), skip_lines, const) is not None


def has_downloader_js(folder):
    """Return True if the extension folder contains a bundled downloader.js module."""
    return os.path.isfile(os.path.join(folder, "downloader.js"))


def has_bepinexbe_downloader_js(folder):
    """Return True if the extension folder contains a bundled bepinexbe_downloader.js module."""
    return os.path.isfile(os.path.join(folder, "bepinexbe_downloader.js"))


def has_codeberg_downloader_js(folder):
    """Return True if the extension folder contains a bundled codeberg_downloader.js module."""
    return os.path.isfile(os.path.join(folder, "codeberg_downloader.js"))


def has_dropbox_downloader_js(folder):
    """Return True if the extension folder contains a bundled dropbox_downloader.js module."""
    return os.path.isfile(os.path.join(folder, "dropbox_downloader.js"))


def has_fcmodding_downloader_js(folder):
    """Return True if the extension folder contains a bundled fcmodding_downloader.js module."""
    return os.path.isfile(os.path.join(folder, "fcmodding_downloader.js"))


def has_gamebanana_downloader_js(folder):
    """Return True if the extension folder contains a bundled gamebanana_downloader.js module."""
    return os.path.isfile(os.path.join(folder, "gamebanana_downloader.js"))


def has_moddb_downloader_js(folder):
    """Return True if the extension folder contains a bundled moddb_downloader.js module."""
    return os.path.isfile(os.path.join(folder, "moddb_downloader.js"))


def has_modworkshop_downloader_js(folder):
    """Return True if the extension folder contains a bundled modworkshop_downloader.js module."""
    return os.path.isfile(os.path.join(folder, "modworkshop_downloader.js"))


def has_razedmods_downloader_js(folder):
    """Return True if the extension folder contains a bundled razedmods_downloader.js module."""
    return os.path.isfile(os.path.join(folder, "razedmods_downloader.js"))


def has_thunderstore_downloader_js(folder):
    """Return True if the extension folder contains a bundled thunderstore_downloader.js module."""
    return os.path.isfile(os.path.join(folder, "thunderstore_downloader.js"))


_REQUIRE_EXTENSION_RE = re.compile(
    r"""context\.requireExtension\(\s*['"]([^'"]+)['"]([^)]*)\)""")


def requires_extensions(src):
    """Return the extensions this index.js declares a dependency on.

    Each entry is a (name, optional) tuple. `optional` is True when the call passes
    a third argument of `true`, which makes Vortex prompt for the missing extension
    instead of refusing to load the calling extension.
    """
    found = []
    for name, rest in _REQUIRE_EXTENSION_RE.findall(src):
        optional = re.search(r",\s*true\s*$", rest.strip()) is not None
        found.append((name, optional))
    return found


def has_extension_dependency(src):
    """Return True if the extension declares any context.requireExtension dependency,
    required or optional."""
    return len(requires_extensions(src)) > 0


def is_unreleased_extension(src):
    """Return True if index.js carries no real Nexus page URL in EXTENSION_URL.

    EXTENSION_URL is filled in by hand once the extension's Nexus Mods page exists,
    so a missing, empty, "XXX" or non-Nexus value means it has never been published.

    This is a hand-maintained const, not a Nexus lookup, and it is weak in both
    directions: a published extension whose const was never filled in would be listed,
    and an extension that parked a real URL in the const without ever shipping would
    not. It also cannot distinguish a never-to-be-released test bed from a genuine
    pre-release. Confirm before acting on the result.
    """
    return extract_extension_url(src) is None


def has_ue4ss_load_order_parity(src):
    """Return True if a UE4-5 extension carries the full template-ue4-5 load-order shape.

    The marker is the UE4SS context-menu component: it only exists in games that took
    the whole load-order region (PAK + custom UE4SS + LogicMods pages) from the
    template. Games still on the older FBLO-only load order never define it.
    """
    return "Ue4ssContextMenu" in src and detect_engine(src) == "UE4-5"


_TOP_LEVEL_FUNCTION_RE = re.compile(
    r'^(?:async\s+)?function\s+(\w+)\s*\(|^const\s+(\w+)\s*=\s*(?:async\s+)?\(',
    re.MULTILINE)
_TOP_LEVEL_BOOL_TOGGLE_RE = re.compile(
    r'^(?:const|let)\s+(\w+)\s*=\s*(?:true|false)\s*;', re.MULTILINE)

# isXna selects an engine variant (Unity vs. XNA), not an optional subsystem like every
# other toggle-gated group - there is no future in which flipping it turns a Unity game
# into an XNA game. Exempt from the Unity parity diff in both directions: template HEAD
# carries the block, most games never will and never should, and that is by design, not
# drift. See unity-loader-downloader-migration-amber-pinion.md, binding rule 2026-08-11.
UNITY_PARITY_TOGGLE_EXCEPTIONS = {"isXna"}

# Extension folder names (game-* included) permanently excluded from Unity template
# parity by explicit user decision - their divergence from template HEAD is deliberate
# and permanent, not a pending port. folder basename -> reason.
UNITY_PARITY_KNOWN_EXCEPTIONS = {
    "game-menace": "MelonLoader-only forever, user decision 2026-09-17 - entire BepInEx "
                   "subsystem (mod types, installer, config manager, detection) deleted, "
                   "not toggled off, so it reports missing every BepInEx-side function "
                   "and toggle against template-unitymelonloaderbepinex-hybrid forever",
    "game-mywintercar": "dropped from the downloader-migration plan entirely, user "
                        "decision 2026-09-14 - its users run MSCLoader, not BepInEx/"
                        "MelonLoader, so the two download paths stay on hardcoded URLs "
                        "and are accepted as permanently stale rather than ported",
    "game-hollowknightsilksong": "has its own Customizer skin installer (testSkin/installSkin, "
                                 ".png atlases into Mods/Customizer) in place of the template's "
                                 "Texture Replacer installer (hasTextureReplacer, isTextureFile, "
                                 "testTextures, installTextures), user decision 2026-10-27",
}

# Same idea for the RE Engine (Fluffy) and Frostbite families. Every other family has no
# carve-out: every divergence from its template is a pending port, not a deliberate
# permanent one. Add an entry only on an explicit user decision, with the reason, exactly
# as the Unity map above.
REENGINE_PARITY_KNOWN_EXCEPTIONS = {
    "game-unchartedlegacyofthievescollection": "Naughty Dog game (PSARC archives) installed through "
                                               "Fluffy, not an RE Engine title - the REFramework half "
                                               "of template-reframework-fluffy does not apply to it, "
                                               "user decision 2026-10-04",
}
FROSTBITE_PARITY_KNOWN_EXCEPTIONS = {
    "game-battlefield1": "frozen extension, no longer maintained - excluded from template sweeps",
    "game-dragonagetheveilguard": "gets Frosty through the shared downloader (modern Frosty, not the "
                                  "template's v1.0.6.3 zip) and has its own SDK patch family in place of "
                                  "the template's DatapathFix half (downloadFrosty, isPatchInstalled, "
                                  "downloadPatch, removePatch, togglePatch) - ported they would be dead "
                                  "code, wired they would install the wrong tools, user decision 2026-10-12",
}
GODOT_PARITY_KNOWN_EXCEPTIONS = {
    "game-roadtovostok": "Metro Mod Loader (ModWorkshop, .vmz) game - the template's Godot Mod "
                         "Loader half (downloadModLoader, isModLoaderInstalled, "
                         "isExcludedLoaderFile, findModRootFile, installModZip, setupNotify) "
                         "would be dead code here, user decision 2026-10-12",
}

_template_src_cache = {}


def _template_src(template_folder_name):
    """Read and cache a template's index.js source by folder name (e.g.
    'template-unitymelonloaderbepinex-hybrid'). Cached because parity predicates run once per game."""
    if template_folder_name not in _template_src_cache:
        _template_src_cache[template_folder_name] = read_index_js(
            os.path.join(REPO_ROOT, template_folder_name))
    return _template_src_cache[template_folder_name]


def top_level_functions(src):
    """Return the set of top-level function names declared in a template or game
    index.js: both `function name(...)` and `const name = (...) =>` declaration styles,
    at column 0."""
    names = set()
    for m in _TOP_LEVEL_FUNCTION_RE.finditer(src):
        names.add(m.group(1) or m.group(2))
    return names


def top_level_function_text(src, name, with_comments=False):
    """Return the source text of the top-level `function name(...)` / `async function`
    declaration, from its first line to the closing `}` at column 0 (newline included), or
    None when absent. `with_comments=True` also takes the contiguous `//` comment lines
    directly above it. Arrow-style `const name = (...) =>` declarations are not covered.

    A name defined more than once resolves to the first definition that is not inside a
    `/* ... */` block comment (template-frostbite keeps a disabled SIMPLE `installFbmod`
    above the live async one). A name that only exists commented-out still resolves to
    that commented text."""
    pattern = re.compile(r"^(?:async\s+)?function\s+" + re.escape(name) + r"\s*\(", re.MULTILINE)
    matches = list(pattern.finditer(src))
    if not matches:
        return None
    m = next((c for c in matches
              if src.rfind("/*", 0, c.start()) <= src.rfind("*/", 0, c.start())), matches[0])
    end = re.compile(r"^}\n?", re.MULTILINE).search(src, m.start())
    if not end:
        return None
    start = m.start()
    if with_comments:
        lead = []
        for line in reversed(src[:start].split("\n")[:-1]):
            if not line.startswith("//"):
                break
            lead.append(line)
        if lead:
            start -= sum(len(l) + 1 for l in lead)
    return src[start:end.end()]


def bool_toggles(src):
    """Return the set of boolean toggle const/let names declared at column 0."""
    return set(_TOP_LEVEL_BOOL_TOGGLE_RE.findall(src))


def template_shape_diff(src, template_folder_name, toggle_exceptions=frozenset()):
    """Return (missing_functions, extra_functions, missing_toggles, extra_toggles) -
    sorted lists - for a game's index.js against the named template's HEAD.

    Names in `toggle_exceptions` are dropped from the toggle diff in both directions,
    for toggles that select an engine variant rather than an optional subsystem (see
    UNITY_PARITY_TOGGLE_EXCEPTIONS). Full template parity means every list is empty.
    """
    template_src = _template_src(template_folder_name)
    game_funcs, tmpl_funcs = top_level_functions(src), top_level_functions(template_src)
    game_toggles = bool_toggles(src) | set(toggle_exceptions)
    tmpl_toggles = bool_toggles(template_src) | set(toggle_exceptions)
    return (
        sorted(tmpl_funcs - game_funcs),
        sorted(game_funcs - tmpl_funcs),
        sorted(tmpl_toggles - game_toggles),
        sorted(game_toggles - tmpl_toggles),
    )


def has_template_shape_parity(src, folder, template_folder_name,
                              known_exceptions=None, toggle_exceptions=frozenset()):
    """Return True if a game's index.js declares every top-level function and boolean
    toggle the named template's HEAD declares, and its folder is not carved out.

    Extra functions/toggles the game has beyond the template do NOT fail parity - same
    as UE4-5 parity, this is "has the template's shape", not byte-identical. A game's
    own legitimate unique code (e.g. mousepiforhire's BepLoader patch, romestead's
    ModSettingsMenu, ghostreconbreakpoint's buildtable installers) shows up as extras
    and is expected, not a defect.
    """
    if known_exceptions and os.path.basename(os.path.normpath(folder)) in known_exceptions:
        return False
    missing_f, _extra_f, missing_t, _extra_t = template_shape_diff(
        src, template_folder_name, toggle_exceptions)
    return not (missing_f or missing_t)


class ShapeParityFamily(NamedTuple):
    """One engine family measured against its template's shape (top-level functions plus
    boolean toggles). Drives the parity flag lists in categorize_games.py and the
    per-family reports in audit_parity.py, so bringing a template-backed family under
    the audit is one row in SHAPE_PARITY_FAMILIES."""
    key: str                # audit_parity.py --json key
    label: str              # audit_parity.py report heading
    engine: str             # detect_engine() label every game in the family carries
    template: str           # template folder the games are measured against
    source_list: str        # engine-category list in resources/lists/ (everything in the family)
    parity_list: str        # flag list in resources/lists/ (the games at parity)
    exceptions: dict        # game folder basename -> reason, carved out permanently
    toggle_exceptions: frozenset = frozenset()  # toggles dropped from the diff both ways


# parity_list is spelled out per row rather than derived from source_list: the two do not
# follow one pattern (games-farcrygame.txt -> games-farcry-parity.txt,
# games-unity-melonloader-bepinex.txt -> games-unity-hybrid-parity.txt).
# Only Unity exempts a toggle. Everywhere else every template boolean gates an optional
# subsystem, so a missing one is always a pending port rather than a deliberate variant.
# Anvil games carried no boolean feature toggle at all before the template gained its
# EDIT ZONE, so an Anvil game reporting zero missing toggles has necessarily been ported.
SHAPE_PARITY_FAMILIES = [
    ShapeParityFamily(
        "unity_hybrid", "Unity+MelonLoader/BepInEx hybrid", "Unity+Mel/Bep",
        "template-unitymelonloaderbepinex-hybrid", "games-unity-melonloader-bepinex.txt",
        "games-unity-hybrid-parity.txt",
        UNITY_PARITY_KNOWN_EXCEPTIONS, UNITY_PARITY_TOGGLE_EXCEPTIONS),
    ShapeParityFamily(
        "anvil", "Anvil", "Anvil", "template-anvilengine",
        "games-anvil.txt", "games-anvil-parity.txt", {}),
    ShapeParityFamily(
        "farcry", "Far Cry (Dunia)", "Dunia", "template-farcry",
        "games-farcrygame.txt", "games-farcry-parity.txt", {}),
    ShapeParityFamily(
        "reloaded", "Reloaded-II", "Reloaded-II", "template-reloaded2",
        "games-reloaded2.txt", "games-reloaded2-parity.txt", {}),
    ShapeParityFamily(
        "cobra_acse", "Cobra Engine (ACSE)", "Cobra/ACSE", "template-cobraengineACSE",
        "games-cobra-acse.txt", "games-cobra-acse-parity.txt", {}),
    ShapeParityFamily(
        "frostbite", "Frostbite (Frosty)", "Frostbite", "template-frostbite",
        "games-frostbite.txt", "games-frostbite-parity.txt", FROSTBITE_PARITY_KNOWN_EXCEPTIONS),
    ShapeParityFamily(
        "godot", "Godot", "Godot", "template-godot",
        "games-godot.txt", "games-godot-parity.txt", GODOT_PARITY_KNOWN_EXCEPTIONS),
    ShapeParityFamily(
        "reengine", "RE Engine (Fluffy + REFramework)", "RE/Fluffy", "template-reframework-fluffy",
        "games-reengine.txt", "games-reengine-parity.txt", REENGINE_PARITY_KNOWN_EXCEPTIONS),
    ShapeParityFamily(
        "rpgmaker", "RPG Maker", "RPG Maker", "template-rpgmaker",
        "games-rpgmaker.txt", "games-rpgmaker-parity.txt", {}),
    ShapeParityFamily(
        "snowdrop", "Snowdrop", "Snowdrop", "template-snowdropengine",
        "games-snowdrop.txt", "games-snowdrop-parity.txt", {}),
    ShapeParityFamily(
        "srmm", "Shinryu Mod Manager (SRMM)", "SRMM", "template-shinryu",
        "games-srmm.txt", "games-srmm-parity.txt", {}),
    ShapeParityFamily(
        "ue2_3", "UE2-3 (TFC Installer)", "UE2-3", "template-tfcinstaller-ue2-3",
        "games-ue2-3.txt", "games-ue2-3-parity.txt", {}),
    ShapeParityFamily(
        "unity_umm", "Unity Mod Manager (UMM)", "Unity+UMM", "template-unity-umm",
        "games-unity-umm.txt", "games-unity-umm-parity.txt", {}),
]


def has_family_parity(family, src, folder):
    """Return True if an extension is at its ShapeParityFamily's template shape parity:
    detect_engine() reports the family's engine, the folder is not carved out, and every
    top-level function and boolean toggle the template has is present."""
    if detect_engine(src) != family.engine:
        return False
    return has_template_shape_parity(
        src, folder, family.template, family.exceptions, family.toggle_exceptions)
