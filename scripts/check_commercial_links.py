"""Verify tracked documentation links to the canonical business case and old anchors."""

from pathlib import Path
import re
import subprocess


ROOT = Path(__file__).resolve().parents[1]
TARGETS = {"BUSINESS.md", "commercial.md", "customer-conversation-template.md"}
LINK = re.compile(r"\]\(([^\s)]+)\)")
HEADING = re.compile(r"^#+\s+(.+)$", re.MULTILINE)
ID = re.compile(r'<a id="([^"]+)">')


def anchors(source):
    return set(ID.findall(source)) | {
        re.sub(r"[^\w -]", "", title.lower()).replace(" ", "-")
        for title in HEADING.findall(source)
    }


def main():
    tracked = subprocess.check_output(["git", "ls-files", "-z", "*.md"], cwd=ROOT, text=True).split("\0")
    paths = {ROOT / file for file in tracked if file} | {ROOT / "docs" / name for name in TARGETS}
    paths |= {ROOT / name for name in ("RUBRIC.md", "JUDGES.md", "LIMITS.md") if (ROOT / name).exists()}
    checked = 0
    for path in sorted(paths):
        for link in LINK.findall(path.read_text()):
            file, _, anchor = link.partition("#")
            if "://" in file or Path(file).name not in TARGETS:
                continue
            target = path.parent / file
            if not target.is_file() or anchor and anchor not in anchors(target.read_text()):
                raise SystemExit(f"Broken commercial link in {path.relative_to(ROOT)}: {link}")
            checked += 1
    if not checked:
        raise SystemExit("No commercial links checked")
    print(f"Verified {checked} commercial documentation links and anchors.")


if __name__ == "__main__":
    main()
