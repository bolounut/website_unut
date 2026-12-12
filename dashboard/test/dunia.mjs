// Tiruan Cloudflare Access, KV, dan GitHub untuk tes dan preview lokal.
import { createHash } from "node:crypto";

const b64u = (x) => Buffer.from(x).toString("base64url");
const sha = (x) => createHash("sha1").update(x).digest("hex");

export async function buatDunia() {
  const kunci = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const publik = { ...(await crypto.subtle.exportKey("jwk", kunci.publicKey)), kid: "uji" };
  const kv = new Map(), repo = new Map();
  const env = {
    TEAM: "uji.cloudflareaccess.com", AUD: "aud-uji", REPO: "pemilik/repo", GITHUB_TOKEN: "palsu",
    DRAF: {
      get: async (k) => (kv.has(k) ? JSON.parse(kv.get(k).v) : null),
      put: async (k, v, o) => void kv.set(k, { v, m: o?.metadata }),
      list: async () => ({ keys: [...kv].map(([name, x]) => ({ name, metadata: x.m })), list_complete: true }),
    },
  };
  const asli = globalThis.fetch;
  globalThis.fetch = async (url, o = {}) => {
    url = String(url);
    if (url.endsWith("/cdn-cgi/access/certs")) return Response.json({ keys: [publik] });
    if (!url.startsWith("https://api.github.com/")) return asli(url, o);
    const path = url.split("/contents/")[1];
    const ada = repo.get(path);
    if ((o.method || "GET") === "GET") return ada ? Response.json({ sha: ada.sha }) : Response.json({}, { status: 404 });
    const b = JSON.parse(o.body);
    if (ada && b.sha !== ada.sha) return Response.json({}, { status: b.sha ? 409 : 422 });
    const isi = Buffer.from(b.content, "base64");
    repo.set(path, { isi, sha: sha(isi) });
    return Response.json({ content: { sha: sha(isi) } });
  };
  return {
    env, repo,
    teks: (p) => repo.get(p).isi.toString("utf8"),
    ubahDariLuar: (p) => repo.set(p, { isi: Buffer.from("x"), sha: "lain" }),
    async token(klaim = {}) {
      const data = b64u(JSON.stringify({ alg: "RS256", kid: "uji" })) + "." + b64u(JSON.stringify({ iss: "https://" + env.TEAM, aud: [env.AUD], exp: Math.floor(Date.now() / 1000) + 3600, ...klaim }));
      return data + "." + b64u(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", kunci.privateKey, new TextEncoder().encode(data)));
    },
    minta(method, path, body, token, origin = "https://meja.example") {
      const headers = { Origin: origin };
      if (token) headers["Cf-Access-Jwt-Assertion"] = token;
      return new Request("https://meja.example" + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    },
  };
}
