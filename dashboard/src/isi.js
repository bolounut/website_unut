// Ubah isi editor jadi file _tulisan. Fungsi murni, tanpa jaringan.

export const slug = (s) =>
  String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "") || "tulisan";

const DALAM = new Set(["strong", "b", "em", "i", "a", "img", "br"]);
const BLOK = new Set(["p", "h2", "blockquote", "ul", "ol", "li"]);
const teks = (s) => s.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\{/g, "&#123;");
const atribut = (s) => teks(s).replace(/"/g, "&quot;");
const ambil = (tag, nama) => (tag.match(new RegExp(`\\s${nama}\\s*=\\s*"([^"]*)"`, "i")) || [])[1];
const UPLOAD = /^\/website_unut\/assets\/uploads\/[\w.-]+$/;
const DATA = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;

// Semua tag dibangun ulang dari nol, jadi yang tidak ada di daftar tidak mungkin lolos.
export function bersihkan(html, { draf = false } = {}) {
  const hasil = [], tumpuk = [];
  let kini = "";
  const tutupLepas = () => {
    if (kini.replace(/<br \/>|&nbsp;|\s/g, "")) hasil.push(`<p>${kini}</p>`);
    else if (kini.includes("<br />") && hasil.length) hasil.push("<p><br /></p>");
    kini = "";
  };
  for (const bagian of String(html).split(/(<[^<>]*>)/)) {
    const m = bagian.match(/^<(\/?)([a-z][a-z0-9]*)\b/i);
    if (!m) { if (!/^<[!?]/.test(bagian)) kini += teks(bagian.replace(/[\r\n]+/g, " ")); continue; }
    const tutup = m[1], nama = m[2].toLowerCase() === "div" ? "p" : m[2].toLowerCase();
    if (BLOK.has(nama)) {
      if (!tutup) {
        if (!tumpuk.length) tutupLepas();
        kini += `<${nama}>`; tumpuk.push(nama);
      } else if (tumpuk.includes(nama)) {
        let n;
        do { n = tumpuk.pop(); kini += `</${n}>`; } while (n !== nama);
        if (!tumpuk.length) {
          const polos = kini.replace(/<(?!img)[^>]*>|&nbsp;|\s/g, "");
          hasil.push(polos ? kini : "<p><br /></p>"); kini = "";
        }
      }
    } else if (DALAM.has(nama)) {
      if (nama === "br") kini += "<br />";
      else if (nama === "img") {
        const src = ambil(bagian, "src") || "";
        if (!tutup && (UPLOAD.test(src) || (draf && DATA.test(src)))) kini += `<img src="${atribut(src)}" alt="${atribut(ambil(bagian, "alt") || "")}" />`;
      } else if (nama === "a") {
        const href = ambil(bagian, "href") || "";
        if (tutup) kini += "</a>";
        else kini += /^https?:\/\//i.test(href) ? `<a href="${atribut(href.replace(/&quot;/g, '"'))}">` : "<a>";
      } else kini += `<${tutup}${nama}>`;
    }
  }
  while (tumpuk.length) kini += `</${tumpuk.pop()}>`;
  if (kini.startsWith("<") && !kini.startsWith("<br") && !kini.startsWith("<img") && !kini.startsWith("<a") && !/^<(strong|b|em|i)>/.test(kini)) hasil.push(kini);
  else tutupLepas();
  while (hasil[0] === "<p><br /></p>") hasil.shift();
  while (hasil.at(-1) === "<p><br /></p>") hasil.pop();
  return hasil.join("\n");
}

// Puisi: tiap Enter satu baris, baris kosong memisahkan bait (di HP tidak ada Shift+Enter).
function bait(html) {
  const hasil = [];
  let baris = [];
  const tutup = () => { if (baris.length) hasil.push(`<p>${baris.join("<br />")}</p>`); baris = []; };
  for (const blok of html.split("\n")) {
    const m = blok.match(/^<p>(.*)<\/p>$/);
    if (m && m[1] !== "<br />") baris.push(m[1].replace(/(<br \/>)+$/, ""));
    else { tutup(); if (!m) hasil.push(blok); }
  }
  tutup();
  return hasil.join("\n");
}

export function buatBerkas(t, terbit) {
  let isi = bersihkan(t.isi);
  const menit = Math.max(1, Math.round(isi.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length / 200));
  if (t.jenis === "puisi") isi = bait(isi);
  // JSON.stringify menghasilkan string berkutip yang juga sah di YAML
  return `---
title: ${JSON.stringify(t.judul)}
jenis: ${t.jenis}
date: ${t.tanggal}
ringkasan: ${JSON.stringify(t.ringkasan || "")}
keterangan: "${menit} menit baca"
keterangan_en: "${menit} min read"
published: ${terbit}
---
${isi}
`;
}
