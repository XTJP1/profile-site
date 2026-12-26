#!/usr/bin/env node
// Vault のシフト正本CSV（山崎の行）→ src/calendar.json
// 使い方: node scripts/build-calendar.mjs [--month YYYY-MM]（既定: 翌月）
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VAULT =
  "/Users/hirokiyamazaki/Library/Mobile Documents/iCloud~md~obsidian/Documents/Obsidian Vault";
const args = process.argv.slice(2);
const arg = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };

const now = new Date();
const nextMonthDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
const defaultMonth = `${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, "0")}`;
const month = arg("--month") || defaultMonth;
const [y, m] = month.split("-").map(Number);
if (!y || !m || m < 1 || m > 12) { console.error(`月の指定が不正です: ${month}`); process.exit(1); }

const csvPath = path.join(VAULT, "01 🏥 Clinic", "⚙️ Operations", "🗓 シフト", "data", `${month}_shift.csv`);
if (!fs.existsSync(csvPath)) { console.error(`シフトCSVが見つかりません: ${csvPath}`); process.exit(1); }
const lines = fs.readFileSync(csvPath, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
const rows = lines.map((l) => l.split(","));
const header = rows[0];
const dayCols = header.map((c, i) => ({ i, day: Number(c) })).filter((c) => Number.isInteger(c.day) && c.day >= 1 && c.day <= 31);
const closedRow = rows.find((r) => (r[0] || "").trim() === "closed");
const yamaRow = rows.find((r) => (r[0] || "").trim() === "山崎");
if (!yamaRow) { console.error("CSVに「山崎」行がありません"); process.exit(1); }

const WORK = new Set(["出", "遅出", "早出"]);
const days = dayCols.map(({ i, day }) => {
  const val = (yamaRow[i] || "").trim();
  const closed = closedRow ? (closedRow[i] || "").trim() === "1" : false;
  let status = "off";
  if (WORK.has(val)) status = "work";
  else if (closed) status = "closed";
  return { d: day, wd: new Date(Date.UTC(y, m - 1, day)).getUTCDay(), status };
});
const firstDow = days[0].wd;
const counts = days.reduce((a, d) => { a[d.status] = (a[d.status] || 0) + 1; return a; }, {});
const out = {
  month, year: y, monthNum: m,
  source: `${month}_shift.csv（山崎行）`,
  generatedAt: now.toISOString(),
  firstWeekday: firstDow,
  counts,
  days,
};
fs.writeFileSync(path.join(ROOT, "src", "calendar.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`OK: ${month} 診療日カレンダー → src/calendar.json（出勤 ${counts.work}日 / 休み ${counts.off}日 / 休診 ${counts.closed}日）`);
