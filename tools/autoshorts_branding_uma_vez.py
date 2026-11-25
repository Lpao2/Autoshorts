#!/usr/bin/env python3
"""Compatibility alias; use --all --plan or --all --apply explicitly."""

from autoshorts.studio_branding import main

if __name__ == "__main__":
    raise SystemExit(main())
