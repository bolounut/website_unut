// Jalankan dari folder dashboard: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { slug, bersihkan, buatBerkas } from "../src/isi.js";
import worker from "../src/index.js";
import { buatDunia } from "./dunia.mjs";

test("slug aman untuk nama file", () => {
  assert.equal(slug("Hujan yang, Lupa Pulang!"), "hujan-yang-lupa-pulang");
  assert.equal(slug("Café ☕"), "cafe");
  assert.equal(slug("../../"), "tulisan");
});

test("hanya tag yang diizinkan yang lolos, dan Liquid dimatikan", () => {
  const h = bersihkan('<p onclick="x()">a {% include x %} {{ y }}</p><script>jahat()</script><iframe src=x></iframe><a href="javascript:alert(1)">k</a><a href="https://a.id/?q=&quot;">l</a>');
  assert.doesNotMatch(h, /onclick|<script|<iframe|javascript:|\{/);
  assert.match(h, /&#123;% include x %}/);
  assert.match(h, /<a href="https:\/\/a\.id\/\?q=&quot;">l<\/a>/);
});

test("teks lepas dan div jadi paragraf, markdown tidak tersisa di luar tag", () => {
  assert.equal(bersihkan("satu<div>*dua*</div><h2>tiga</h2>"), "<p>satu</p>\n<p>*dua*</p>\n<h2>tiga</h2>");
  assert.equal(bersihkan("<p><br></p><p></p>"), "");
});

test("gambar: data URL hanya di draf, saat terbit hanya dari folder upload", () => {
  const data = '<p><img src="data:image/png;base64,AAAA" alt="a"></p>';
  assert.match(bersihkan(data, { draf: true }), /data:image\/png/);
  assert.equal(bersihkan(data), "");
  assert.match(bersihkan('<img src="/website_unut/assets/uploads/a1.jpg">'), /a1\.jpg/);
  assert.equal(bersihkan('<img src="https://jahat.example/x.png">'), "");
});

test("front matter dan puisi", () => {
  const f = buatBerkas({ judul: 'Uji: "kutip"', jenis: "puisi", ringkasan: "r", tanggal: "2026-12-12", isi: "<p>a</p><p>b</p><p><br></p><p>c</p>" }, true);
  assert.match(f, /^---\ntitle: "Uji: \\"kutip\\""\njenis: puisi\ndate: 2026-12-12\n/);
  assert.match(f, /keterangan: "1 menit baca"\nketerangan_en: "1 min read"\npublished: true\n---\n/);
  assert.match(f, /<p>a<br \/>b<\/p>\n<p>c<\/p>/);
});

test("tanpa token Access yang sah, API menolak", async () => {
  const d = await buatDunia();
  for (const token of [null, "a.b.c", await d.token({ aud: ["lain"] }), await d.token({ exp: 1 })]) {
    const r = await worker.fetch(d.minta("GET", "/api/tulisan", null, token), d.env);
    assert.equal(r.status, 401);
  }
});

test("permintaan tulis dari situs lain ditolak", async () => {
  const d = await buatDunia();
  const r = await worker.fetch(d.minta("PUT", "/api/tulisan/abcdefgh", {}, await d.token(), "https://jahat.example"), d.env);
  assert.equal(r.status, 403);
});

test("simpan draf, terbit, ubah, tarik, dan konflik", async () => {
  const d = await buatDunia(), t = await d.token();
  const panggil = async (m, p, b) => { const r = await worker.fetch(d.minta(m, p, b, t), d.env); return [r.status, await r.json()]; };
  const doc = { judul: "Judul Satu", jenis: "opini", ringkasan: "r", isi: '<p>halo</p><p><img src="data:image/png;base64,iVBORw0KGgo="></p>' };

  await panggil("PUT", "/api/tulisan/abcdefgh", doc);
  assert.equal(d.repo.size, 0, "draf tidak boleh masuk repo publik");
  assert.equal((await panggil("GET", "/api/tulisan"))[1][0].judul, "Judul Satu");

  let [s, h] = await panggil("POST", "/api/tulisan/abcdefgh/terbit", doc);
  assert.equal(s, 200);
  assert.match(h.path, /^_tulisan\/\d{4}-\d\d-\d\d-judul-satu\.md$/);
  const gambar = [...d.repo.keys()].find((k) => k.startsWith("assets/uploads/"));
  assert.ok(gambar);
  assert.ok(d.teks(h.path).includes("/website_unut/" + gambar));

  [s, h] = await panggil("POST", "/api/tulisan/abcdefgh/terbit", { ...doc, judul: "Judul Baru" });
  assert.equal(s, 200);
  assert.match(h.path, /judul-satu\.md$/, "nama file tidak berubah");

  [s] = await panggil("POST", "/api/tulisan/abcdefgh/tarik");
  assert.equal(s, 200);
  assert.match(d.teks(h.path), /published: false/);

  d.ubahDariLuar(h.path);
  [s, h] = await panggil("POST", "/api/tulisan/abcdefgh/terbit", doc);
  assert.equal(s, 409);
});
