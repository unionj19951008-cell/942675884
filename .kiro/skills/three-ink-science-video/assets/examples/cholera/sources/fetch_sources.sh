#!/usr/bin/env bash
# Download the historical scans used by the cholera film into sources/source/ (about 45 MB).
#   bash sources/fetch_sources.sh        (run from the project folder)
# Wikimedia refuses requests without a User-Agent. Files that already exist are skipped.
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/source"; mkdir -p "$DIR"; cd "$DIR"
UA="three-ink-science-video/1.0 (education video)"
get(){ [ -s "$1" ] && { echo "   have $1"; return; }; curl -fsSL -A "$UA" -o "$1.part" "$2" && mv "$1.part" "$1" && echo "   got  $1"; }
get snow-1854-map-original.jpg           "https://upload.wikimedia.org/wikipedia/commons/2/27/Snow-cholera-map-1.jpg"
get snow-1855-inquiry-map-wellcome.jpg   "https://upload.wikimedia.org/wikipedia/commons/9/92/A_map_taken_from_a_report_by_Dr._John_Snow_Wellcome_L0072917.jpg"
get reynolds-1862-london.jpg             "https://upload.wikimedia.org/wikipedia/commons/e/ef/1862_Reynolds_Pocket_Map_of_London%2C_England_-_Geographicus_-_London-reynolds-1862.jpg"
get john-snow-1856-portrait-wellcome.jpg "https://upload.wikimedia.org/wikipedia/commons/7/73/John_Snow%2C_1856._Wellcome_M0009238.jpg"
get inquiry-1855-daily-table.jpg         "https://archive.org/download/b21780778/page/n184.jpg"
