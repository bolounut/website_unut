import { slug, bersihkan, buatBerkas } from "./isi.js";

const JENIS = ["opini", "puisi", "cerpen", "catatan"];
const json = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
class Gagal extends Error { constructor(status, pesan) { super(pesan); this.status = status; } }
const b64 = (bytes) => { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); };
const dariB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

// Access sudah menyaring di depan; ini lapis kedua kalau Worker terbuka lewat alamat lain.
async function sah(req, env) {
  try {
    const [h, p, s] = req.headers.get("Cf-Access-Jwt-Assertion").split(".");
    const kepala = JSON.parse(new TextDecoder().decode(dariB64(h)));
    const klaim = JSON.parse(new TextDecoder().decode(dariB64(p)));
    if (!env.TEAM || !env.AUD || kepala.alg !== "RS256") return false;
    if (klaim.iss !== `https://${env.TEAM}` || ![].concat(klaim.aud).includes(env.AUD) || !(klaim.exp * 1000 > Date.now())) return false;
    const { keys } = await (await fetch(`https://${env.TEAM}/cdn-cgi/access/certs`)).json();
    const jwk = keys.find((k) => k.kid === kepala.kid);
    const kunci = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    return await crypto.subtle.verify("RSASSA-PKCS1-v1_5", kunci, dariB64(s), new TextEncoder().encode(`${h}.${p}`));
  } catch { return false; }
}

async function github(env, path, badan) {
  return fetch(`https://api.github.com/repos/${env.REPO}/contents/${path}`, {
    method: badan ? "PUT" : "GET",
    headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "meja-tulis" },
    body: badan && JSON.stringify(badan),
  });
}

async function tulisBerkas(env, path, bytes, pesan, sha) {
  const r = await github(env, path, { message: pesan, content: b64(bytes), sha });
  if (r.status === 409 || r.status === 422) throw new Gagal(409, "File ini sudah diubah di tempat lain. Kabari Nang, jangan ditimpa.");
  if (!r.ok) throw new Gagal(502, `GitHub menolak (${r.status}). Drafmu aman, coba lagi atau kabari Nang.`);
  return (await r.json()).content.sha;
}

// Gambar di draf masih data URL; saat terbit diunggah sekali, namanya dari isi file.
async function unggahGambar(env, isi) {
  const temuan = new Set(isi.match(/data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+/g));
  for (const url of temuan) {
    const [, jenis, data] = url.match(/^data:image\/(\w+);base64,(.*)$/);
    const bytes = dariB64(data);
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].slice(0, 10).map((b) => b.toString(16).padStart(2, "0")).join("");
    const path = `assets/uploads/${hash}.${jenis === "jpeg" ? "jpg" : jenis}`;
    if (!(await github(env, path)).ok) await tulisBerkas(env, path, bytes, `gambar: ${hash}`);
    isi = isi.replaceAll(url, `/website_unut/${path}`);
  }
  return isi;
}

const ringkas = (t) => ({ judul: t.judul.slice(0, 120), jenis: t.jenis, status: t.status, diubah: t.diubah });
const simpan = (env, id, t) => env.DRAF.put(id, JSON.stringify(t), { metadata: ringkas(t) });

async function gabung(req, lama) {
  if (Number(req.headers.get("Content-Length")) > 10e6) throw new Gagal(413, "Terlalu besar. Kurangi gambarnya.");
  const b = await req.json().catch(() => { throw new Gagal(400, "Data tidak terbaca."); });
  return {
    status: "draf", ...lama, diubah: Date.now(),
    judul: String(b.judul || "").replace(/\s+/g, " ").trim(),
    jenis: JENIS.includes(b.jenis) ? b.jenis : "opini",
    ringkasan: String(b.ringkasan || "").trim().slice(0, 300),
    isi: bersihkan(b.isi || "", { draf: true }),
  };
}

async function api(req, env, url) {
  if (url.pathname === "/api/tulisan" && req.method === "GET") {
    // shortcut: satu halaman KV (1000 tulisan), tambah cursor kalau sudah mendekati
    const { keys } = await env.DRAF.list();
    return json(keys.map((k) => ({ id: k.name, ...k.metadata })).sort((a, b) => b.diubah - a.diubah));
  }
  const m = url.pathname.match(/^\/api\/tulisan\/([\w-]{8,64})(\/terbit|\/tarik)?$/);
  if (!m) return json({ pesan: "Tidak ada." }, 404);
  const [, id, aksi] = m;
  const lama = await env.DRAF.get(id, "json");

  if (!aksi && req.method === "GET") return lama ? json({ id, ...lama }) : json({ pesan: "Tidak ada." }, 404);
  // shortcut: tulisan yang dibuka di dua perangkat sekaligus, yang menyimpan terakhir menang
  if (!aksi && req.method === "PUT") {
    const t = await gabung(req, lama);
    await simpan(env, id, t);
    return json(ringkas(t));
  }
  if (req.method !== "POST" || !aksi) return json({ pesan: "Tidak didukung." }, 405);

  if (aksi === "/tarik") {
    if (!lama?.path) return json({ pesan: "Tulisan ini belum pernah terbit." }, 400);
    // yang ditarik adalah versi yang tadi terbit, bukan perubahan draf sesudahnya
    lama.sha = await tulisBerkas(env, lama.path, new TextEncoder().encode(buatBerkas(lama.tayang, false)), `tarik: ${lama.tayang.judul}`, lama.sha);
    lama.status = "draf";
    await simpan(env, id, lama);
    return json({ status: "draf", path: lama.path });
  }

  const t = await gabung(req, lama);
  await simpan(env, id, t);
  if (!t.judul || !t.isi) throw new Gagal(400, "Isi judul dan tulisan dulu.");
  t.tanggal ||= new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  if (!t.path) {
    t.path = `_tulisan/${t.tanggal}-${slug(t.judul)}.md`;
    if ((await github(env, t.path)).ok) t.path = t.path.replace(/\.md$/, `-${slug(id).slice(0, 6)}.md`);
  }
  const tayang = { judul: t.judul, jenis: t.jenis, ringkasan: t.ringkasan, tanggal: t.tanggal, isi: await unggahGambar(env, t.isi) };
  t.sha = await tulisBerkas(env, t.path, new TextEncoder().encode(buatBerkas(tayang, true)), `terbit: ${t.judul}`, t.sha);
  t.tayang = tayang;
  t.status = "terbit";
  await simpan(env, id, t);
  return json({ status: "terbit", path: t.path });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS ? env.ASSETS.fetch(req) : new Response("Tidak ada", { status: 404 });
    if (!(await sah(req, env))) return json({ pesan: "Sesi habis. Muat ulang halaman untuk masuk lagi." }, 401);
    if (req.method !== "GET" && req.headers.get("Origin") !== url.origin) return json({ pesan: "Ditolak." }, 403);
    try { return await api(req, env, url); }
    catch (e) {
      if (e instanceof Gagal) return json({ pesan: e.message }, e.status);
      console.error(e);
      return json({ pesan: "Ada yang salah di server. Drafmu di halaman ini jangan ditutup dulu." }, 500);
    }
  },
};
