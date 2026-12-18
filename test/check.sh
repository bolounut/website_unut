#!/bin/sh
# Jalankan: podman run --rm -v "$PWD":/site -w /site unut-jekyll sh test/check.sh
set -eu
# fixture sementara, dihapus saat selesai
bersih() { rm -f _tulisan/zz-uji.md _tulisan/zz-draf.md; }
trap bersih EXIT
mkdir -p _tulisan
cat > _tulisan/zz-uji.md <<'MD'
---
title: 'Uji: "kutip" <b>'
jenis: puisi
date: '2099-01-01'
gambar: /website_unut/assets/uploads/uji.jpg
published: true
---
baris satu
baris dua\
baris tiga
MD
printf -- '---\ntitle: Draf\njenis: opini\ndate: 2026-01-01\npublished: false\n---\nrahasia\n' > _tulisan/zz-draf.md
jekyll build --strict_front_matter
has()  { grep -q -- "$2" "_site/$1" || { echo "GAGAL: $1 tidak berisi $2"; exit 1; }; }
gone() { [ ! -e "_site/$1" ] || { echo "GAGAL: $1 seharusnya tidak ada"; exit 1; }; }
has index.html 'href="/website_unut/assets/home.css"'
has index.html 'og:title'
has 404.html 'href="/website_unut/'
has assets/lang.js 'localStorage'
has sitemap.xml '/website_unut/'
gone test
for s in ketika-sunyi-lebih-jujur di-meja-tempat-hujan teddy-bear-di-jendela catatan; do [ -f "_site/karya/$s.html" ] || { echo "GAGAL: karya/$s.html hilang"; exit 1; }; done
has karya/zz-uji.html 'baris satu<br'
has karya/zz-uji.html '&lt;b&gt;'
has karya/zz-uji.html 'src="/website_unut/assets/uploads/uji.jpg"'
has karya/zz-uji.html '1 Januari 2099'
has index.html 'karya/zz-uji.html'
gone karya/zz-draf.html
if grep -q zz-draf _site/index.html _site/sitemap.xml; then echo "GAGAL: draf bocor"; exit 1; fi
has karya/novel.html 'Tanah yang ingat nama kita'
if grep -q 'href="/website_unut/novel/1.html"' _site/karya/novel.html; then echo "GAGAL: bab belum terbit punya link"; exit 1; fi
has novel/1.html 'Bab ini sedang ditulis'
has karya/art.html 'Galeri sedang diisi'
ruby -ryaml -e 'n = YAML.load_file(".pages.yml")["content"].map { |c| c["name"] }; abort "GAGAL: koleksi #{n}" unless n == %w[tulisan bab art]'
gone admin
if grep -q newsletter-form _site/index.html; then echo "GAGAL: form mati masih ada"; exit 1; fi
has karya/zz-uji.html 'assets/baca.css'
has novel/1.html 'assets/baca.css'
has index.html '<title>Nisrina Fatinawati</title>'
if grep -qF '\<br' _site/karya/zz-uji.html; then echo "GAGAL: backslash hard break tampil di halaman"; exit 1; fi
# tanpa awalan tanggal, tulisan berjudul "Novel" atau "Art" menimpa halaman daftar
ruby -ryaml -e 'f = YAML.load_file(".pages.yml")["content"][0]["filename"]; abort "GAGAL: filename #{f}" unless f.start_with?("{year}-")'
gone netlify.toml
has index.html 'class="jendela"'
has index.html 'id="tema"'
has index.html 'data-warna="#9fd0bb"'
has karya/zz-uji.html 'id="tema"'
has karya/zz-uji.html 'class="artikel"'
has 404.html 'id="tema"'
has assets/lang.js 'tema'
gone dashboard
echo OK
