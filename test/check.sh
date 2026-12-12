#!/bin/sh
# Jalankan: podman run --rm -v "$PWD":/site -w /site unut-jekyll sh test/check.sh
set -eu
jekyll build --strict_front_matter
has()  { grep -q -- "$2" "_site/$1" || { echo "GAGAL: $1 tidak berisi $2"; exit 1; }; }
gone() { [ ! -e "_site/$1" ] || { echo "GAGAL: $1 seharusnya tidak ada"; exit 1; }; }
has index.html 'href="/website_unut/assets/home.css"'
has index.html 'og:title'
has 404.html 'href="/website_unut/'
has assets/lang.js 'localStorage'
has sitemap.xml '/website_unut/'
gone test
echo OK
