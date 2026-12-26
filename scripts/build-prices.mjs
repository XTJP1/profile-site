#!/usr/bin/env node
// 当月キャンペーンSSOT（Vault）→ src/prices.json
// 価格・対象日・別途費用はすべてSSOTから抽出する。ここに金額を書かない。
// 使い方: node scripts/build-prices.mjs [--ssot <path>] [--month YYYY-MM]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VAULT_DEFAULT =
  "/Users/hirokiyamazaki/Library/Mobile Documents/iCloud~md~obsidian/Documents/Obsidian Vault";
const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};
const now = new Date();
const month = arg("--month") || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
const ssot =
  arg("--ssot") ||
  path.join(VAULT_DEFAULT, "01 🏥 Clinic", "📣 Marketing", `📅 ${month} キャンペーン（SSOT）.md`);

if (!fs.existsSync(ssot)) {
  console.error(`SSOTが見つかりません: ${ssot}`);
  process.exit(1);
}
const md = fs.readFileSync(ssot, "utf8");
const fail = (msg) => {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
};

// ── セクション抽出 ───────────────────────────────────────────
const section = (heading) => {
  const start = md.indexOf(heading);
  if (start < 0) fail(`セクションが見つかりません: ${heading}`);
  const rest = md.slice(start + heading.length);
  const next = rest.search(/\n## /);
  return next < 0 ? rest : rest.slice(0, next);
};
const tableRows = (text) =>
  text
    .split("\n")
    .filter((l) => l.trim().startsWith("|"))
    .map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()))
    .filter((cells) => !cells.every((c) => /^:?-{2,}:?$/.test(c)))
    .slice(1); // ヘッダー行を除く

const clean = (s) => s.replace(/\*\*/g, "").replace(/`/g, "").trim();
const yen = (s) => {
  const m = clean(s).replace(/,/g, "").match(/\d+/);
  return m ? Number(m[0]) : null;
};

// 🎯 概要
const overview = tableRows(section("## 🎯 概要"));
const row = (label) => {
  const r = overview.find((c) => c[0].includes(label));
  if (!r) fail(`概要に「${label}」の行がありません`);
  return clean(r[1]);
};
const nameRaw = row("名称");
const assignee = row("担当");
const dateCell = row("対象日");
let datesText = dateCell;
{
  const m = dateCell.match(/＝\s*(.+?（\d+日）)/);
  if (m) datesText = m[1];
  else datesText = dateCell.replace(/（\d{4}-\d{2}-\d{2}[^）]*）$/, "");
}

// 💴 メニューと価格
const menuSection = section("## 💴 メニューと価格（税込）");
const menuRows = tableRows(menuSection);

// 出さない行（個人サイトSSOTの「守ること」）
const EXCLUDE = ["二重", "上眼瞼脱脂", "眉下"];
// 行の正規化と多言語ラベル（未知の行はエラーで止める＝翻訳漏れを防ぐ）
const norm = (s) => clean(s).replace(/※.*$/, "").replace(/\s+/g, "");
const ITEMS = [
  {
    key: "糸リフト（PCL）6本",
    id: "thread6",
    name: { ja: "糸リフト（PCL）6本", en: "Thread lift (PCL), 6 threads", zh: "线雕提升（PCL）6根" },
    extra: null,
  },
  {
    key: "糸リフト（PCL）12本",
    id: "thread12",
    name: { ja: "糸リフト（PCL）12本", en: "Thread lift (PCL), 12 threads", zh: "线雕提升（PCL）12根" },
    extra: null,
  },
  {
    key: "クマ取り（経結膜脱脂）",
    id: "undereye",
    name: { ja: "クマ取り（経結膜脱脂）", en: "Under-eye bag removal (transconjunctival)", zh: "去眼袋（经结膜脱脂）" },
    extra: null,
  },
  {
    key: "脂肪注入1部位",
    id: "fatgraft1",
    name: { ja: "脂肪注入 1部位", en: "Fat grafting, 1 area", zh: "自体脂肪填充 1部位" },
    extra: "fatgraft",
  },
  {
    key: "脂肪注入2部位",
    id: "fatgraft2",
    name: { ja: "脂肪注入 2部位", en: "Fat grafting, 2 areas", zh: "自体脂肪填充 2部位" },
    extra: "fatgraft",
  },
  {
    key: "脂肪注入3部位",
    id: "fatgraft3",
    name: { ja: "脂肪注入 3部位", en: "Fat grafting, 3 areas", zh: "自体脂肪填充 3部位" },
    extra: "fatgraft",
  },
  {
    key: "脂肪注入4部位",
    id: "fatgraft4",
    name: { ja: "脂肪注入 4部位", en: "Fat grafting, 4 areas", zh: "自体脂肪填充 4部位" },
    extra: "fatgraft",
  },
  {
    key: "脂肪吸引1部位（頬／あご下／ジョール各）",
    id: "liposuction1",
    name: {
      ja: "脂肪吸引 1部位（頬／あご下／ジョール）",
      en: "Liposuction, 1 area (cheek / under-chin / jowl)",
      zh: "吸脂 1部位（面颊／下颌／口角囊袋）",
    },
    extra: "lipo",
  },
  {
    key: "アラガンヒアルロン酸1cc（ジュビダームボリューマのみ）",
    id: "ha1",
    name: {
      ja: "ヒアルロン酸 1cc（アラガン／ジュビダーム ボリューマ）",
      en: "Hyaluronic acid 1cc (Juvéderm Voluma)",
      zh: "玻尿酸 1cc（乔雅登 丰颜 Voluma）",
    },
    extra: null,
  },
  {
    key: "リジュラン手打ち",
    id: "rejuran",
    name: { ja: "リジュラン 手打ち", en: "Rejuran, manual injection", zh: "丽珠兰 手针" },
    extra: null,
  },
];
const ITEM_BY_KEY = Object.fromEntries(ITEMS.map((it) => [it.key, it]));

const items = [];
for (const cells of menuRows) {
  const [rawName, fullCell, partialCell, regularCell] = cells;
  if (!rawName || !fullCell) continue;
  if (EXCLUDE.some((w) => rawName.includes(w))) continue;
  const meta = ITEM_BY_KEY[norm(rawName)];
  if (!meta) fail(`多言語ラベル未登録のメニュー行: 「${rawName}」（scripts/build-prices.mjs の ITEMS に追加）`);
  const full = yen(fullCell);
  if (full == null) fail(`全顔モニター価格を読めません: ${rawName} / ${fullCell}`);
  const partial = /同額/.test(partialCell) ? full : yen(partialCell);
  if (partial == null) fail(`部分モニター価格を読めません: ${rawName} / ${partialCell}`);
  const regular = yen(regularCell);
  if (regular == null) fail(`通常価格を読めません: ${rawName} / ${regularCell}`);
  items.push({ id: meta.id, name: meta.name, full, partial, regular, extraKey: meta.extra });
}

// 🔧 別途かかるもの
const extraRows = tableRows(section("## 🔧 別途かかるもの"));
const extraNums = (label) => {
  const r = extraRows.find((c) => c[0].includes(label));
  if (!r) fail(`別途費用に「${label}」の行がありません`);
  return [...clean(r[1]).matchAll(/(\d{1,3}(?:,\d{3})+)円/g)].map((m) => Number(m[1].replace(/,/g, "")));
};
const fatgraftNums = extraNums("脂肪注入");
const lipoNums = extraNums("脂肪吸引");
if (fatgraftNums.length < 2) fail(`脂肪注入の別途費用が2件読めません: ${fatgraftNums}`);
if (lipoNums.length < 1) fail(`脂肪吸引の別途費用が読めません: ${lipoNums}`);

// 部分モニターの加算
const addMatch = menuSection.match(/部分モニターは[^\n]*?\+?\s*([\d,]+)\s*円/);
if (!addMatch) fail("部分モニターの加算額を読めません");
const partialAdd = Number(addMatch[1].replace(/,/g, ""));

// 別途費用の文面（金額は上の抽出値）
const extraText = {
  fatgraft: {
    ja: `別途：採取・精製 ¥${fatgraftNums[0].toLocaleString()} ＋ 静脈麻酔 ¥${fatgraftNums[1].toLocaleString()}（いずれも必須）`,
    en: `Plus ¥${fatgraftNums[0].toLocaleString()} harvesting & processing and ¥${fatgraftNums[1].toLocaleString()} IV anesthesia (both required)`,
    zh: `另需：脂肪采集纯化 ¥${fatgraftNums[0].toLocaleString()} ＋ 静脉麻醉 ¥${fatgraftNums[1].toLocaleString()}（均为必需）`,
  },
  lipo: {
    ja: `別途：静脈麻酔 ¥${lipoNums[0].toLocaleString()}（必須）`,
    en: `Plus ¥${lipoNums[0].toLocaleString()} IV anesthesia (required)`,
    zh: `另需：静脉麻醉 ¥${lipoNums[0].toLocaleString()}（必需）`,
  },
};
for (const it of items) it.extra = it.extraKey ? extraText[it.extraKey] : null;
for (const it of items) delete it.extraKey;

// 名称の整形: 「12月 外科日付限定キャンペーン（…）」→ 月表記はパースして表示側で組む
const sourceResolved = path.resolve(ssot);
const out = {
  source: `📅 ${month} キャンペーン（SSOT）.md`,
  generatedAt: now.toISOString(),
  month,
  assignee,
  campaignName: nameRaw.replace(/（[^）]*）/g, "").trim(),
  datesText,
  partialAdd,
  items,
  checks: {
    excludedRows: EXCLUDE,
    itemCount: items.length,
  },
};

fs.mkdirSync(path.join(ROOT, "src"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "src", "prices.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`OK: ${out.source} → src/prices.json（${items.length}件 / 対象日: ${datesText}）`);
