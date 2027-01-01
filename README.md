# profile-site — 山崎ヒロキ 個人サイト

Linktree（linktr.ee/dr.yamazaki）・lit.link の置き換え。Instagram / Threads の bio 着地先。
Vault とは分離した独立リポジトリ。

- 正本: Vault `05 🎥 Social Media/🌐 個人サイト（ドメイン・構成）.md`
- 価格の正本: Vault `01 🏥 Clinic/📣 Marketing/📅 YYYY-MM キャンペーン（SSOT）.md`
- 診療日の正本: Vault `01 🏥 Clinic/⚙️ Operations/🗓 シフト/data/YYYY-MM_shift.csv`（山崎行）

## 構成

```
content/site.json     本文（日英中）。料金・カレンダー以外の文言はここ
content/links.json    URL（予約・SNS・公式サイト）
assets/               写真（宣材ヒーロー / 立ち / 院内3種）
scripts/build-prices.mjs   当月SSOT Markdown → src/prices.json
scripts/build-calendar.mjs シフトCSV → src/calendar.json（既定: 翌月）
scripts/build.mjs           content + 生成物 → dist/（ja / en / zh ＋ JSON-LD / sitemap.xml / robots.txt / llms.txt）
src/style.css         デザイン（yuzawaClinicBrand: TEAL / IVORY / INK）
dist/                 ビルド出力（gitignore）
```

## 更新

```bash
cd ~/Projects/profile-site
node scripts/build-prices.mjs      # 当月SSOTから価格・対象日・別途費用
node scripts/build-calendar.mjs    # 翌月のシフトCSVから診療日カレンダー（--month YYYY-MM も可）
node scripts/build.mjs             # 3言語HTMLを生成
# ローカル確認
python3 -m http.server 4173 --directory dist
```

- キャンペーン料金は任意: `src/prices.json` がある時だけ `#price` セクションを表示し、無い時は基本料金（`#clinic-prices`）のみ。ナビ・ヒーローCTA・モバイルバーも自動で `#clinic-prices` へ切り替わる。
- 患者向けReview Guide: `/review/`（日）/ `/en/review/`（英）/ `/zh/review/`（中）。Googleマップ・TRIBEAU・Instagramの投稿手順を掲載。`noindex`、投稿は任意・報酬なしを明記。
- デプロイ後に `node scripts/indexnow.mjs` を実行すると、IndexNow（Bing 等）へ3言語URLを即時通知する（`src/indexnow-key.txt` のキーを `dist/<key>.txt` として公開）。

### 月次（毎月忘れずに）

1. 当月キャンペーンSSOTとシフトCSVが最新であることを確認
2. `npm run all`（上の3つを順に実行）
3. `npx wrangler deploy` で再デプロイ（`dist/` をアップロード）＋ git push
4. 診療日カレンダー・料金・対象日を画面で確認

## 守っていること

- 価格・対象日・別途費用は当月SSOTから生成（手書きゼロ）。料金表に二重・上眼瞼脱脂・眉下切開は出さない
- 対応施術一覧には クマ取り / 二重 / まぶたの脂肪取り / 眉下切開 / 脂肪注入 / 糸リフト を記載（価格表とは分離）
- 症例写真（患者の比較写真）は載せない。宣材写真・院内写真・Googleマップの公開口コミのみ
- 予約は医院Web予約URL（`mtm_source=profile`、URL SSOTに登録済み）。LINEは載せない
- 医院名 `yuzawa clinic` と公式サイトリンクは記載（2026-12-26 本人確認・院長承諾不要）
- 診療日カレンダーはシフトCSVから生成し「予告なく変更となる場合があります」を明記
- 英語・中国語は日本語原稿の軽い翻訳（本人了承 2026-12-26）

## 公開

- 公開URL: https://dryamazaki.com/ （独自ドメイン。2026-12-30 接続・Cloudflare Workers配信。canonical/origin は content/site.json の `origin`）
- 旧URL: https://profile-site.winterzaki.workers.dev/ （同じ内容を配信。canonicalは新ドメイン向き）
- 再デプロイ: `set -a && . ~/.hermes/secrets/cloudflare.env && set +a && npx wrangler deploy`
- GitHub: https://github.com/XTJP1/profile-site
- ドメイン確定後に `content/site.json` の `origin` を差し替えて再ビルド・再デプロイ（canonical/hreflang/og:url が切り替わる）

## 鮮度リマインダー（定期タスク）

- `scripts/check-stale.mjs` が「古くなった情報」を検出する（何も無ければ無出力）。
  - キャンペーン料金: `src/prices.json` の月が当月と違う／当月SSOTが更新済み
  - 診療日カレンダー: `src/calendar.json` の月が翌月と違う／翌月シフトCSVが更新済み
  - 基本料金: `src/clinic-prices.json` の取得から30日以上
  - Googleマップ口コミ: 口コミ件数のスナップショット日から30日以上
- Apple Reminders（Routine）の「🌐 個人サイトの月次更新（料金・カレンダー・基本料金・口コミ）」が毎月1日09:00に通知。notesに再開用プロンプトを格納（2026-12-29設定）。OpenChamberの毎日チェックは廃止。
- 手動確認: `node scripts/check-stale.mjs`
