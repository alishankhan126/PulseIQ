"""Entry point: ``python run.py <command>``."""

from __future__ import annotations

import sys

from pulseiq_scrape.cli import main

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
