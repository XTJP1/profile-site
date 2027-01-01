#!/usr/bin/env node
// デプロイ後に IndexNow（Bing / Yandex / Seznam 等）へURLを通知する。
// 前提: src/indexnow-key.txt のキーが build.mjs で dist/<key>.txt として公開されていること。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = JSON.parse(fs.readFileSync(path.join(ROOT, "content/site.json"), "utf8"));
const key = fs.readFileSync(path.join(ROOT, "src/indexnow-key.txt"), "utf8").trim();
const origin = site.origin.replace(/\/$/, "");
const urls = ["ja", "en", "zh"].map((l) => `${origin}${site.langs[l].path}`);

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: new URL(origin).host,
    key,
    keyLocation: `${origin}/${key}.txt`,
    urlList: urls,
  }),
});
console.log(`IndexNow ${res.status} ${res.statusText} — ${urls.length} URLs`);
if (!res.ok) process.exit(1);
