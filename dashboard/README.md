# Meja tulis

Dashboard menulis untuk Nisrina. Satu Cloudflare Worker: halaman di `public/`, API di `src/`, draf di KV, dan saat terbit Worker meng-commit ke `_tulisan/` di repo ini.

Tes: `node --test`

## Pemasangan (sekali saja)

1. `npx wrangler login` dengan akun Cloudflare Nang.
2. `npx wrangler kv namespace create DRAF`, salin `id` yang muncul ke `wrangler.toml`.
3. `npx wrangler deploy`.
4. Di dashboard Cloudflare: Workers & Pages > meja-tulis > Settings > Domains & Routes > Enable Cloudflare Access pada workers.dev. Lewat "Manage Cloudflare Access", izinkan hanya email Nisrina dan Nang, dengan login One-time PIN.
5. Salin nama team (`xxx.cloudflareaccess.com`) ke `TEAM` dan Application Audience (AUD) Tag ke `AUD` di `wrangler.toml`, lalu deploy ulang.
6. bolounut membuat fine-grained token di akunnya: hanya repo `website_unut`, Repository permissions > Contents: Read and write. Dia sendiri yang menempelkannya lewat `npx wrangler secret put GITHUB_TOKEN` (atau di dashboard Worker > Settings > Variables and Secrets, tipe Secret). Jangan dikirim lewat chat.

Kalau tombol Terbitkan gagal dengan "GitHub menolak (401)", token sudah kedaluwarsa. Ulangi langkah 6.

## Batas

- Hanya tulisan baru berbahasa Indonesia. Versi Inggris, novel, art, dan tulisan lama diedit lewat Pages CMS.
- Draf belum bisa dihapus dari dashboard.
- Tulisan yang dibuka di dua perangkat sekaligus: yang menyimpan terakhir menang.
- Puisi: Enter jadi baris baru, baris kosong memisahkan bait.
