#!/usr/bin/env python3
"""
deploy_to_vortex.py -- Copy CB1 game/helper extension folder(s) to the Vortex plugins directory.

Usage:
    python deploy_to_vortex.py EXT_ID [EXT_ID ...] [--dry-run] [--force] [--restart-vortex] [--launch-game]
    python deploy_to_vortex.py --all [--dry-run] [--force] [--restart-vortex]
    python deploy_to_vortex.py EXT_ID [EXT_ID ...] --dev [--dry-run] [--force]

Arguments:
    EXT_ID      One or more extension IDs -- either a game id (e.g. thelastofuspart2,
                matches a game-<id> folder) or a helper id (e.g. globalignorepatterns, matches
                a helper-<id> folder). game-<id> is tried first, so a bare id can only
                ever resolve to one or the other.
    --all       Deploy every game-* and helper-* extension in the repo
    --dry-run   Preview what would change without copying
    --force     Fully replace the deployed folder instead of doing a partial
                update. A partial update carries index.js, the *downloader.js /
                *browser.js modules, every *.json data file except info.json,
                and any other file already present in the deployed folder;
                info.json never travels on a partial update so the deployed
                version stays put. The deployed folder is always located by name
                first, with or without --force, so this replaces the existing
                extension rather than creating a second copy beside it. The
                lookup tries a folder named just "<id>" first (what Vortex
                installs an extension with an info.json "id" into), then
                "game-<id>"/"helper-<id>", then the older Vortex-installed
                name forms. A new "<id>" folder is created only when no
                deployed folder can be found at all.
    --restart-vortex
                Close Vortex before copying (graceful taskkill, force-kill
                after 30s) and launch it again (no CLI args) after all copies.
                One close + one launch per run, not per game. Launches Vortex
                even if it was not running. Ignored with --dry-run.
    --launch-game
                Same restart, but relaunch straight into the deployed game
                ("Vortex.exe --game <GAME_ID>"). Implies --restart-vortex.
                Requires exactly one EXT_ID (not valid with --all), and that id
                must resolve to a game-<id> folder -- a helper has no Vortex-
                registered game of its own to launch into. The id passed to
                Vortex is the GAME_ID declared in the extension's index.js,
                falling back to the folder id. Ignored with --dry-run.
    --dev       Deploy to the plugins folder of a Vortex dev build run from
                source (%APPDATA%\\@vortex\\main\\plugins) instead of the
                installed app's. Same folder lookup and partial/full update
                rules. Not valid with --restart-vortex or --launch-game: those
                close and launch the installed Vortex.exe, not the dev build.

Environment variables:
    VORTEX_PLUGINS_DIR  Optional. Target plugins directory. Read by vortex_utils
                        at import time, so setting it changes where this script
                        deploys. Defaults to %ProgramData%\\vortex\\plugins when
                        that folder exists (Multi-User Mode), else
                        %APPDATA%\\Vortex\\plugins.
    VORTEX_DEV_PLUGINS_DIR
                        Optional. Target plugins directory for --dev. Read by
                        vortex_utils at import time. Defaults to
                        %APPDATA%\\@vortex\\main\\plugins.
"""

import fnmatch
import os
import shutil
import subprocess
import sys
import time

import vortex_utils as vu

VORTEX_IMAGE = "Vortex.exe"

# Never copied into the plugins folder: the repo-only files the release zip also
# leaves out (generated docs, *.bak, the stale *.zip a past release left in the
# folder), plus *.tmp files from an interrupted atomic write.
DEPLOY_IGNORE = (*vu.PACKAGE_EXCLUDES, "*.tmp")


def _is_ignored(name: str) -> bool:
    return any(fnmatch.fnmatch(name, pat) for pat in DEPLOY_IGNORE)


def _vortex_running() -> bool:
    out = subprocess.run(
        ["tasklist", "/FI", f"IMAGENAME eq {VORTEX_IMAGE}", "/NH"],
        capture_output=True, encoding="utf-8", errors="replace",
    )
    return VORTEX_IMAGE.lower() in (out.stdout or "").lower()


def _close_vortex(timeout: int = 30) -> None:
    if not _vortex_running():
        print("Vortex is not running -- nothing to close.")
        return
    print("Closing Vortex...")
    subprocess.run(
        ["taskkill", "/IM", VORTEX_IMAGE],
        capture_output=True, encoding="utf-8", errors="replace",
    )
    deadline = time.time() + timeout
    while time.time() < deadline:
        if not _vortex_running():
            print("Vortex closed.")
            return
        time.sleep(1)
    print(f"Vortex did not exit within {timeout}s -- force-killing.")
    subprocess.run(
        ["taskkill", "/F", "/IM", VORTEX_IMAGE],
        capture_output=True, encoding="utf-8", errors="replace",
    )
    time.sleep(1)


def _start_vortex(game_id: "str | None" = None) -> None:
    exe = vu.find_vortex_exe()
    if not exe:
        print("[WARN] Vortex.exe not found -- skipping launch.")
        return
    cmd = [exe] + (["--game", game_id] if game_id else [])
    print(f"Starting Vortex: {' '.join(cmd)}")
    subprocess.Popen(cmd, cwd=os.path.dirname(exe))


def _vortex_game_id(folder_id: str) -> str:
    """Vortex's registered game id for a repo folder id.

    Vortex's --game switch expects the GAME_ID the extension registers, which is
    not always the game-<id> folder suffix. Falls back to the folder id when
    index.js is missing or has no GAME_ID const."""
    js_src = vu.read_index_js(os.path.join(vu.REPO_ROOT, f"game-{folder_id}"))
    return (vu.extract_game_id(js_src) if js_src else None) or folder_id


def deploy_game(ext_id: str, dry_run: bool, force: bool, plugins_dir: str) -> bool:
    src, kind = vu.resolve_extension_folder(ext_id)
    if not src:
        vu.log_error(ext_id, f"source folder not found: {vu.GAME_PREFIX}{ext_id} or {vu.HELPER_PREFIX}{ext_id}")
        return False
    name = vu.extension_display_name(src, kind)
    game_id = ext_id

    # Always resolve the deployed folder, including under --force. An extension
    # whose info.json carries an "id" is installed by Vortex into a folder named
    # just "<id>", which is the primary lookup; older installs are named e.g. "Atomic
    # Heart Vortex Extension 1832 1.0.4", and an earlier deploy may have made
    # "game-<id>"/"helper-<id>". Skipping the lookup would deploy a second copy
    # alongside the live one and leave Vortex loading two registrations of the same
    # extension. --force selects a full-tree replace of the resolved folder; the
    # plain "<id>" fallback is only for a genuine first-time deploy, and is the name
    # Vortex itself would later install a release into, so a release replaces the
    # test copy instead of sitting beside it.
    resolved = vu.find_vortex_plugin_folder(ext_id, name, plugins_dir)
    dest = resolved or os.path.join(plugins_dir, ext_id)
    partial = bool(resolved) and not force

    # Partial update (deployed folder already exists, no --force): carry index.js,
    # the shared *downloader.js / *browser.js modules, the data files an extension
    # ships (archives.json and the like), and anything already present in the
    # deployed folder so it does not silently drift. info.json is deliberately
    # NEVER copied on a partial update -- bumping the deployed version makes Vortex
    # treat the extension as updated and can fire a spurious registerMigration.
    # A genuine first-time deploy uses the copytree branch below and takes the
    # whole tree, info.json included.
    def _partial_wanted(n):
        p = os.path.join(src, n)
        if not os.path.isfile(p) or _is_ignored(n):
            return False
        if n == "info.json":
            return False
        if n == "index.js":
            return True
        if n.endswith(("downloader.js", "browser.js")) or n.endswith(".json"):
            return True
        return os.path.isfile(os.path.join(dest, n))

    copy_names = sorted(n for n in os.listdir(src) if _partial_wanted(n))
    if dry_run:
        if partial:
            vu.log_info(game_id, f"copy {', '.join(copy_names)} -> {dest}")
        else:
            action = "replace" if os.path.isdir(dest) else "create"
            vu.log_info(game_id, f"{action} -> {dest}")
            for fname in sorted(n for n in os.listdir(src) if not _is_ignored(n)):
                status = "(overwrite)" if os.path.exists(os.path.join(dest, fname)) else "(new)"
                print(f"  {fname} {status}")
        return True

    if partial:
        for fname in copy_names:
            src_file = os.path.join(src, fname)
            dest_file = os.path.join(dest, fname)
            dest_tmp = dest_file + ".tmp"
            try:
                shutil.copy2(src_file, dest_tmp)
                os.replace(dest_tmp, dest_file)
            except PermissionError:
                vu.log_error(game_id, f"{fname} locked in {os.path.basename(dest)} -- close Vortex first (or use --restart-vortex)")
                return False
        vu.log_info(game_id, f"updated {', '.join(copy_names)} in {os.path.basename(dest)}")
    else:
        if os.path.isdir(dest):
            vu.safe_rmtree(dest, "close Vortex first")
        shutil.copytree(src, dest, ignore=shutil.ignore_patterns(*DEPLOY_IGNORE))
        files = os.listdir(dest)
        vu.log_info(game_id, f"deployed to {dest} ({len(files)} files)")
    return True


def main():
    parser = vu.build_arg_parser(
        "Deploy CB1 extension folder(s) to the Vortex plugins directory.",
        ids_required=False,
    )
    parser.add_argument(
        "--all", action="store_true",
        help="Deploy every game-* and helper-* extension in the repo.",
    )
    parser.add_argument(
        "--restart-vortex", action="store_true",
        help="Close Vortex before copying and relaunch it after all copies. Ignored with --dry-run.",
    )
    parser.add_argument(
        "--launch-game", action="store_true",
        help="Relaunch Vortex straight into the deployed game (Vortex.exe --game <id>). "
             "Implies --restart-vortex, requires exactly one GAME_ID. Ignored with --dry-run.",
    )
    parser.add_argument(
        "--dev", action="store_true",
        help="Deploy to the Vortex dev build's plugins folder (%%APPDATA%%\\@vortex\\main\\plugins). "
             "Not valid with --restart-vortex or --launch-game.",
    )
    args = parser.parse_args()

    if args.all:
        game_ids = vu.list_game_ids() + vu.list_helper_ids()
        if not game_ids:
            print("[ERROR] No game-* or helper-* folders found in repo.")
            sys.exit(1)
    elif args.game_ids:
        game_ids = args.game_ids
    else:
        parser.error("Provide at least one EXT_ID or use --all.")

    if args.launch_game and len(game_ids) != 1:
        parser.error("--launch-game requires exactly one EXT_ID (Vortex opens a single game).")
    if args.launch_game and not os.path.isdir(os.path.join(vu.REPO_ROOT, f"{vu.GAME_PREFIX}{game_ids[0]}")):
        parser.error(f"--launch-game requires a game-* extension; "
                      f"'{game_ids[0]}' has no Vortex-registered game of its own to launch into.")

    if args.dev and (args.restart_vortex or args.launch_game):
        parser.error("--dev cannot be combined with --restart-vortex or --launch-game "
                     "(they close and launch the installed Vortex.exe, not the dev build).")

    plugins_dir = vu.VORTEX_DEV_PLUGINS_DIR if args.dev else vu.VORTEX_PLUGINS_DIR
    if not os.path.isdir(plugins_dir):
        print(f"[ERROR] Vortex plugins folder not found: {plugins_dir}")
        sys.exit(1)

    launch_id = _vortex_game_id(game_ids[0]) if args.launch_game else None
    restart = (args.restart_vortex or args.launch_game) and not args.dry_run
    if restart:
        _close_vortex()

    results = []
    try:
        for gid in game_ids:
            try:
                results.append(deploy_game(gid, dry_run=args.dry_run, force=args.force,
                                           plugins_dir=plugins_dir))
            except Exception as e:
                vu.log_error(gid, f"unexpected error: {e}")
                results.append(False)
    except KeyboardInterrupt:
        print("\n\n  Interrupted.")
        results.append(False)

    if restart:
        _start_vortex(launch_id)

    if not all(results):
        sys.exit(1)


if __name__ == "__main__":
    main()
