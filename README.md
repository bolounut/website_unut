# NisrinArt

Website tulisan Nisrina Fatinawati. Live di https://bolounut.github.io/website_unut/

Situs statis yang dibangun otomatis oleh Jekyll bawaan GitHub Pages. Setiap perubahan di branch `main` langsung terbit dalam beberapa menit.

## Menulis (untuk Nisrina)

1. Buka https://app.pagescms.org dan masuk dengan email yang diundang.
2. Pilih **Tulisan**, **Bab novel**, atau **Art**, lalu buat entri baru.
3. Isi judul dan isinya. Versi Inggris boleh dikosongkan.
4. Nyalakan **Terbitkan**, lalu simpan. Tunggu beberapa menit.

Selama **Terbitkan** mati, tulisan tidak tampil di website. Repo ini publik, jadi draf tetap bisa dibaca orang yang membuka GitHub.

Jangan mengetik `{{` atau `{%` di judul maupun isi. Jekyll membacanya sebagai perintah, dan website bisa berhenti diperbarui.

## Memasang editor (sekali saja)

1. Pemilik repo memasang GitHub App Pages CMS di akunnya, untuk repo ini.
2. Kolaborator dengan akses tulis masuk ke https://app.pagescms.org dengan GitHub, buka repo ini, lalu undang email Nisrina.

Konfigurasi editor ada di `.pages.yml`. Kalau menambah field, samakan dengan yang dipakai di `_layouts/` dan `_includes/`.

## Struktur

| Folder | Isi |
|---|---|
| `_tulisan/` | opini, puisi, cerpen, catatan |
| `_bab/` | bab novel |
| `_art/` | karya gambar |
| `assets/uploads/` | gambar yang diunggah lewat editor |
| `_layouts/`, `_includes/` | kerangka halaman |

## Tes lokal

Butuh image berisi gem `github-pages`:

```bash
printf 'FROM docker.io/library/ruby:3.3\nRUN gem install github-pages webrick\nENV LANG=C.UTF-8\n' | podman build -t unut-jekyll -f - .
```

```bash
podman run --rm -v "$PWD":/site -w /site unut-jekyll sh test/check.sh
```

Untuk melihat situsnya di http://localhost:4000/website_unut/

```bash
podman run --rm -p 127.0.0.1:4000:4000 -v "$PWD":/site -w /site unut-jekyll jekyll serve --host 0.0.0.0
```
