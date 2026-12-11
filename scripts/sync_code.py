#!/usr/bin/env python3
"""Sync the explorer's source files and diffs from a local or remote Halo repository.

Reads every "<branch>:<filepath>" key in src/data/codeFiles.ts, then for each one writes
public/code/<branch>/<file>.json holding the verbatim file at the branch tip, its unified diff
against BASE, the changed line ranges, and the first changed line.

Usage: python3 scripts/sync_code.py [--repo-dir DIR] [--repo-url URL] [--no-fetch]
"""
import argparse
import json
import re
import shutil
import subprocess
from pathlib import Path

REPO = "https://github.com/James-Begin/halo.git"
BASE = "71fadc48426797d70e9f69a90944587dd86d839a"
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "code"


def git(repo, *args, check=True):
    r = subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True)
    if check and r.returncode != 0:
        raise SystemExit(f"git {' '.join(args)} failed: {r.stderr.strip()}")
    return r.stdout if r.returncode == 0 else None


def changed_ranges(diff):
    """Line ranges (1-based, inclusive) of added or modified lines in the new file."""
    ranges, line = [], 0
    for row in diff.splitlines():
        m = re.match(r"@@ -\d+(?:,\d+)? \+(\d+)", row)
        if m:
            line = int(m.group(1))
        elif row.startswith("+") and not row.startswith("+++"):
            if ranges and ranges[-1][1] == line - 1:
                ranges[-1][1] = line
            else:
                ranges.append([line, line])
            line += 1
        elif row.startswith(" "):
            line += 1
    return ranges


def language(path):
    if path.endswith((".c", ".h", ".cc", ".cpp", ".cu")):
        return "c"
    if path.endswith((".py", ".pyx")):
        return "python"
    return "text"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo-dir", default="/tmp/halo-sync")
    ap.add_argument("--repo-url", default=REPO)
    ap.add_argument("--no-fetch", action="store_true", help="use the clone as it is")
    args = ap.parse_args()
    repo = Path(args.repo_dir)
    if not (repo / ".git").exists():
        subprocess.run(["git", "clone", "--filter=blob:none", "--no-checkout", args.repo_url, str(repo)], check=True)
    elif not args.no_fetch:
        git(repo, "fetch", "--prune", "origin")

    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True, exist_ok=True)

    keys = re.findall(r'^\s*"([\w.\-/]+):([^"]+)":', (ROOT / "src/data/codeFiles.ts").read_text(), re.M)
    index, missing = {}, []
    for branch, path in keys:
        key = f"{branch}:{path}"
        name = path.replace("/", "__") + ".json"
        on_remote = git(repo, "rev-parse", "--verify", "-q", f"origin/{branch}", check=False) is not None
        ref = f"origin/{branch}" if on_remote else BASE
        full = git(repo, "show", f"{ref}:{path}", check=False)
        if full is None:
            missing.append(key)
            continue
        diff = git(repo, "diff", "-U3", BASE, ref, "--", path) if on_remote else ""
        ranges = changed_ranges(diff)
        data = {
            "branch": branch,
            "path": path,
            "language": language(path),
            "ref": branch if on_remote else BASE,
            "synced": on_remote,
            "fullContent": full,
            "diffContent": diff,
            "highlightedRanges": ranges,
            "focusLine": ranges[0][0] if ranges else 1,
        }
        folder = branch if on_remote else "_base"
        (OUT / folder).mkdir(parents=True, exist_ok=True)
        (OUT / folder / name).write_text(json.dumps(data))
        index[key] = {"url": f"/code/{folder}/{name}", "synced": on_remote}
    (OUT / "index.json").write_text(json.dumps(index, indent=1))
    synced = sum(1 for v in index.values() if v["synced"])
    print(f"{len(index)} files written, {synced} from their branch, {len(index) - synced} from base {BASE[:8]}")
    for key in missing:
        print(f"MISSING on remote: {key}")
    if missing:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
