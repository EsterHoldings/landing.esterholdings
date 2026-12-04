"""Fail closed before executing a build from the persistent checkout."""

import json
import os
from pathlib import Path, PurePosixPath
import stat
import subprocess
import sys


GENERATED_DIRS = ("node_modules", ".nuxt", ".output", ".nitro", "dist")
SOURCE_DIRS = frozenset({
    "app", "assets", "components", "composables", "content", "i18n", "layouts",
    "layers", "locales", "middleware", "modules", "pages", "plugins", "public",
    "scripts", "server", "shared", "stores", "types", "utils",
    ".github", ".vscode", ".yarn",
})
CODE_SUFFIXES = frozenset({
    ".bat", ".cgi", ".cjs", ".cmd", ".cts", ".js", ".jsx", ".lua", ".mjs",
    ".mts", ".phar", ".php", ".phtml", ".pl", ".ps1", ".py", ".rb", ".sh",
    ".svelte", ".ts", ".tsx", ".vue",
})
CONFIG_NAMES = frozenset({
    ".gitattributes", ".gitmodules", ".npmrc", ".user.ini", ".yarnrc", ".yarnrc.yml",
    "app.config", "package.json", "package-lock.json", "pnpm-lock.yaml", "yarn.lock",
})
CONFIG_PREFIXES = (".env.", ".pnp.", "tsconfig.", "jsconfig.")
MAX_REPORTED_FILES = 12


def untracked_files(checkout: Path) -> list[str]:
    command = [
        "git", "-c", "core.hooksPath=/dev/null", "-c", "core.fsmonitor=false",
        "ls-files", "--others", "-z",
        *(f"--exclude=/{directory}/" for directory in GENERATED_DIRS),
    ]
    # Omitting --exclude-standard is intentional: local and ignored source is
    # still visible to Nuxt's file discovery and the dependency installer.
    output = subprocess.run(
        command, cwd=checkout, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    ).stdout
    return [os.fsdecode(raw) for raw in output.split(b"\0") if raw]


def suspicious_paths(checkout: Path) -> list[str]:
    findings = {name for name in GENERATED_DIRS if (checkout / name).is_symlink()}
    for relative in untracked_files(checkout):
        path = PurePosixPath(relative)
        if relative == ".env":
            # Managed production input, preserved by the workflow.
            continue
        name = path.name.lower()
        mode = (checkout / relative).lstat().st_mode
        if (
            path.parts[0].lower() in SOURCE_DIRS
            or path.suffix.lower() in CODE_SUFFIXES
            or name in CONFIG_NAMES
            or name.startswith(CONFIG_PREFIXES)
            or stat.S_ISLNK(mode)
            or mode & (stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
        ):
            findings.add(relative)
    return sorted(findings)


def main() -> int:
    checkout = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path.cwd()
    try:
        findings = suspicious_paths(checkout)
    except (OSError, subprocess.CalledProcessError):
        print("Release blocked: could not inspect the production checkout.", file=sys.stderr)
        return 1

    if not findings:
        print("Checkout preflight passed: no untracked build inputs found.")
        return 0

    print(f"Release blocked: {len(findings)} unexpected build input(s).", file=sys.stderr)
    for relative in findings[:MAX_REPORTED_FILES]:
        # Quote path names so hostile characters cannot forge deployment log lines.
        print(f"  {json.dumps(relative[:180], ensure_ascii=True)}", file=sys.stderr)
    print("Review or quarantine these paths before retrying.", file=sys.stderr)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
