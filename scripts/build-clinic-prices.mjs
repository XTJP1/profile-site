#!/usr/bin/env node
// yuzawa clinic 公式サイトの料金ページ（日/英/中）→ src/clinic-prices.json
// 基本料金は公式サイトの表示をそのまま取得する（手書きしない）。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const URLS = {
  ja: "https://yuzawaclinic.jp/menu_list/",
  en: "https://yuzawaclinic.jp/eng/menu_list/",
  zh: "https://yuzawaclinic.jp/chn/menu_list/",
};

const decode = (s) =>
  String(s)
    .replace(/<br\s*\/?>/gi, " / ")
    .replace(/<[^>]+>/g, "")
    .replace(/&emsp;/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/[\s\u3000]+/g, " ")
    .trim();

function parsePage(html) {
  const tables = [...html.matchAll(/<table class="price-table">([\s\S]*?)<\/table>/g)];
  const categories = [];
  for (const m of tables) {
    const before = html.slice(0, m.index);
    const h2s = [...before.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)];
    const title = h2s.length ? decode(h2s[h2s.length - 1][1]) : "";
    const body = m[1];
    const theadM = body.match(/<thead>([\s\S]*?)<\/thead>/);
    const ths = theadM ? [...theadM[1].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((x) => decode(x[1])).filter(Boolean) : [];
    const cols = ths.filter((c) => c.length > 0);
    let rest = body.replace(/<thead>[\s\S]*?<\/thead>/, "").replace(/<\/?tbody>/g, "");
    const rows = [];
    for (const trM of rest.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
      const tr = trM[1];
      const thM = tr.match(/<th[^>]*>([\s\S]*?)<\/th>/);
      if (!thM) continue;
      const name = decode(thM[1]);
      if (!name || cols.includes(name)) continue;
      const tds = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => decode(x[1]));
      let vals = tds.slice();
      while (vals.length > cols.length && vals[0] === "") vals.shift();
      while (vals.length < cols.length) vals.push("");
      const sub = vals.every((v) => v === "");
      rows.push(sub ? { name, sub: true } : { name, vals });
    }
    if (title && rows.length) categories.push({ title, cols, rows });
  }
  return categories;
}

const out = { fetchedAt: new Date().toISOString(), urls: URLS, languages: {} };
for (const lang of Object.keys(URLS)) {
  const res = await fetch(URLS[lang], { headers: { "User-Agent": "Mozilla/5.0 (profile-site build)" } });
  if (!res.ok) { console.error(`取得失敗 ${lang}: HTTP ${res.status}`); process.exit(1); }
  const html = await res.text();
  const cats = parsePage(html);
  if (cats.length < 6) { console.error(`解析失敗 ${lang}: ${cats.length}カテゴリしか取れませんでした`); process.exit(1); }
  out.languages[lang] = cats;
  console.log(`${lang}: ${cats.length}カテゴリ / ${cats.reduce((n, c) => n + c.rows.length, 0)}行`);
}
fs.writeFileSync(path.join(ROOT, "src", "clinic-prices.json"), JSON.stringify(out, null, 2) + "\n");
console.log("OK: 公式料金 → src/clinic-prices.json");
