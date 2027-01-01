#!/usr/bin/env node
// 公開サイトの「古くなった情報」を検出する。定期リマインダーの check コマンド用。
// 鮮度に問題がなければ何も出力しない（スケジュール実行はスキップされる）。
// 問題があれば箇条書きで出力して exit 0（その文がセッションへの指示に添えられる）。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VAULT =
  process.env.OBSIDIAN_VAULT ||
  path.join(os.homedir(), "Library/Mobile Documents/iCloud~md~obsidian/Documents/Obsidian Vault");

const now = new Date();
const jst = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(now); // YYYY-MM-DD
const [yy, mm] = jst.slice(0, 10).split("-");
const curMonth = `${yy}-${mm}`;
const ny = mm === "12" ? Number(yy) + 1 : Number(yy);
const nm = mm === "12" ? "01" : String(Number(mm) + 1).padStart(2, "0");
const nextMonth = `${ny}-${nm}`;

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const mtime = (p) => (fs.existsSync(p) ? fs.statSync(p).mtimeMs : 0);
const findings = [];

// 1. キャンペーン料金（当月SSOT → src/prices.json）
//    src/prices.json が無い時はキャンペーン未掲載としてチェックしない（掲載再開時に再生成する）。
try {
  if (fs.existsSync(path.join(ROOT, "src/prices.json"))) {
    const p = readJson("src/prices.json");
    const ssot = path.join(VAULT, "01 🏥 Clinic", "📣 Marketing", `📅 ${curMonth} キャンペーン（SSOT）.md`);
    if (p.month !== curMonth) {
      if (fs.existsSync(ssot)) {
        findings.push(`キャンペーン料金: サイトは${p.month}のまま。${curMonth}のSSOTがあるので再生成が必要（node scripts/build-prices.mjs）`);
      } else {
        findings.push(`キャンペーン料金: サイトは${p.month}のまま。${curMonth}のSSOT（Vault: 01 🏥 Clinic/📣 Marketing/📅 ${curMonth} キャンペーン（SSOT）.md）がまだ無い。SSOTが用意できるまで金額は書き換えない`);
      }
    } else if (fs.existsSync(ssot) && mtime(ssot) > mtime(path.join(ROOT, "src/prices.json")) + 2000) {
      findings.push(`キャンペーン料金: ${curMonth}のSSOTがprices.jsonより新しい（SSOT更新が未反映）。node scripts/build-prices.mjs で再生成が必要`);
    }
  }
} catch (e) {
  findings.push(`キャンペーン料金: 確認エラー（${e.message}）`);
}

// 2. 診療日カレンダー（翌月シフトCSV → src/calendar.json）
try {
  const c = readJson("src/calendar.json");
  const csv = path.join(VAULT, "01 🏥 Clinic", "⚙️ Operations", "🗓 シフト", "data", `${nextMonth}_shift.csv`);
  if (c.month !== nextMonth) {
    if (fs.existsSync(csv)) {
      findings.push(`診療日カレンダー: サイトは${c.month}のまま。翌月${nextMonth}のシフトCSVがあるので再生成が必要（node scripts/build-calendar.mjs --month ${nextMonth}）`);
    } else {
      findings.push(`診療日カレンダー: サイトは${c.month}のまま。翌月${nextMonth}のシフトCSVがまだ無い（Vault: 01 🏥 Clinic/⚙️ Operations/🗓 シフト/data/${nextMonth}_shift.csv）`);
    }
  } else if (fs.existsSync(csv) && mtime(csv) > mtime(path.join(ROOT, "src/calendar.json")) + 2000) {
    findings.push(`診療日カレンダー: ${nextMonth}のシフトCSVがcalendar.jsonより新しい（シフト変更が未反映）。node scripts/build-calendar.mjs --month ${nextMonth} で再生成が必要`);
  }
} catch (e) {
  findings.push(`診療日カレンダー: 確認エラー（${e.message}）`);
}

// 3. 基本料金（yuzawa clinic 公式サイト → src/clinic-prices.json）を30日ごとに再取得
try {
  const cp = readJson("src/clinic-prices.json");
  const ageDays = Math.floor((now.getTime() - new Date(cp.fetchedAt).getTime()) / 86400000);
  if (ageDays >= 30) {
    findings.push(`基本料金: 公式サイトからの取得が${ageDays}日前（${cp.fetchedAt.slice(0, 10)}）。node scripts/build-clinic-prices.mjs で再取得が必要`);
  }
} catch (e) {
  findings.push(`基本料金: 確認エラー（${e.message}）`);
}

// 4. Googleマップ口コミのスナップショット（30日超で見直し）
try {
  const d = readJson("content/site.json");
  const count = (d.ja?.reviews?.count || "") + " " + (d.en?.reviews?.count || "");
  const m = count.match(/(\d{4}-\d{2}-\d{2})/);
  if (m) {
    const ageDays = Math.floor((now.getTime() - new Date(`${m[1]}T00:00:00+09:00`).getTime()) / 86400000);
    if (ageDays >= 30) {
      findings.push(`Googleマップ口コミ: スナップショットが${m[1]}時点のまま（${ageDays}日経過）。評価・件数・掲載口コミを見直す時期（content/site.json の ja/en/zh reviews）`);
    }
  }
} catch (e) {
  findings.push(`Googleマップ口コミ: 確認エラー（${e.message}）`);
}

if (findings.length) {
  console.log(findings.map((x) => `- ${x}`).join("\n"));
}
process.exit(0);
