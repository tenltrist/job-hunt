"""Compatibility launcher. Requires Node.js 22+; no Python packages needed."""
import os
from pathlib import Path
import shutil
import sys


def main():
    node = shutil.which("node")
    if not node:
        print("job-hunt 2.1 requires Node.js 22+ on PATH. Install Node.js, then retry.", file=sys.stderr)
        return 1
    os.execv(node, [node, str(Path(__file__).with_suffix(".js")), *sys.argv[1:]])


if __name__ == "__main__":
    sys.exit(main())
