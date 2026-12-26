# profile-site — 山崎裕生 個人サイト（試作）

Linktree（linktr.ee/dr.yamazaki）と lit.link の置き換え。Instagram / Threads の bio 着地先。
Vault とは分離した独立リポジトリ（Vault の private 内容は入れない）。

- ステータス: **プロトタイプ（2026-12-26 時点）／未公開**
- 正本: Vault `05 🎥 Social Media/🌐 個人サイト（ドメイン・構成）.md`
- 価格の正本: Vault `01 🏥 Clinic/📣 Marketing/📅 YYYY-MM キャンペーン（SSOT）.md`

## いま出来ていること

| 項目 | 状態 |
|---|---|
| 日 / 英 / 中の3言語 | ✅ `dist/index.html` `/en/` `/zh/`、hreflang・言語切替 |
| 当月SSOTから価格生成 | ✅ `scripts/build-prices.mjs` → `src/prices.json` → 3言語HTMLに反映 |
| 除外ルール | ✅ 二重（裏留め）・上眼瞼脱脂・眉下切開は自動で除外（SSOTの注記で判定） |
| 別途費用・部分モニター加算 | ✅ SSOTから抽出。脂肪注入/脂肪吸引の必須費用、部分モニター +¥20,000 |
| 予約導線 | 医院Web予約URL（`mtm_source=profile` は**未登録**・要承認） |
| LINE | 載せていない |
| 症例写真 | 載せていない（画像なし・タイポグラフィのみ） |
| 医院名 | 未記載（公式サイトリンクも `enabled:false` で非表示） |
| モバイル | 下部固定バー（料金 / Web予約）、価格表はカード表示に切替 |
| アクセシビリティ | skip link、focus-visible、reduced-motion、aria-current |
| 検証 | Playwright で4画面スクショ確認、横スクロールなし、JSエラーなし |

## デザイン方向

**"Proportion Sheet"（比率の図面）** — 顔を三等分（上顔・中顔・下顔）で読むという題材から、
12カラムの製図用ガイド線と、ヒーロー右の 1/3 プロポーション・スケールを署名要素にした。
配色はストーン紙 `#eceae1` ／ 深松 `#0a2620` ／ 真鍮 `#9c7328`。書体は Shippori Mincho B1 × Zen Kaku Gothic New × IBM Plex Mono（中文は Noto Serif/Sans SC）。
価格帯だけ濃松の反転面にし、`GENERATED FROM SSOT` の生成元スタンプを置く（価格が手書きでないことを画面で示す）。

- 既存の `~/Projects/yamazaki-lp`（2026-12-03 の Astro 試作）は**流用していない**。理由: 価格ベタ書き・症例写真あり・医院名あり・`mtm_source=lp` がSSOT未登録。
- 直前の壁打ちHTML（`wallhit-2026-12-26-happiness.html`）の editorial × 深緑 × 明朝の手法は参考にしつつ、暗背景ではなく紙面の明るい設計に反転させて別物にした。

## ファイル構成

```
content/site.json      本文（日英中の文言・条件文）
content/links.json     URL（予約・SNS・公式サイトの有効/無効）
scripts/build-prices.mjs  SSOT Markdown → src/prices.json（金額はここで抽出）
scripts/build.mjs      content + prices → dist/*.html
src/style.css          スタイル（dist にコピー）
src/prices.json        生成物（Macが唯一の書き手・コミットする）
dist/                  ビルド出力（gitignore。Cloudflare Pages がビルド）
```

## 更新手順

```bash
# 当月SSOTから価格を再生成（Vaultを読む。文字列は1つも手書きしない）
node scripts/build-prices.mjs
# もしくは月を指定
node scripts/build-prices.mjs --month 2027-01

# 3言語HTMLを再ビルド
node scripts/build.mjs

# ローカル確認
python3 -m http.server 4173 --directory dist
# → http://localhost:4173/  /en/  /zh/
```

- 本文を直す → `content/site.json` だけ
- リンクを直す → `content/links.json` だけ
- 価格・対象日 → 当月SSOT（Vault）だけ。`build-prices.mjs` が未登録メニューや読めない金額で**エラー終了**するので、翻訳辞書 `ITEMS` に足す。

## Cloudflare Pages 設定（ドメイン確定後）

- Framework preset: None
- Build command: `node scripts/build.mjs`
- Build output directory: `dist`
- ドメイン確定後に `content/site.json` の `origin` を `https://drdyamazaki.com` 等に設定すると canonical / hreflang / og:url が絶対URLになる
- 環境は Node 20+（依存パッケージなし）

## 公開前に必要な判断（未決）

| # | 事項 | 現状 |
|---|---|---|
| 1 | ドメイン | 未確定（`origin` 空） |
| 2 | `mtm_source=profile` | 新規予約語。URL・計測タグSSOTへの追加と neo 実機確認が必要 |
| 3 | 院長承諾の範囲 | 医院名・公式サイトリンク・電話/住所は非表示のまま。`links.json` の `official.enabled` で切替 |
| 4 | 公開時期 | Linktree との並行期間は未定 |
| 5 | プロフィール文言 | 学歴・経歴・1万件・51ヶ国は旧LP/IG bio由来の仮原稿。事実確認が必要 |
| 6 | 予約ボタンの文言 | 「Web予約」＋「24時間受付」表記でよいか（予約ページの実際の受付仕様と突合） |
| 7 | 英語・中国語の文言 | ドラフト。ネイティブ確認推奨（特に中国語の医療表現） |
| 8 | 写真 | 現状なし（意図的にタイポグラフィのみ）。入れる場合は本人写真を `src/` に追加して再ビルド |

## 守っているルール（個人サイトSSOT）

- 価格を手書きしない（当月SSOTから生成）／二重管理しない
- セット価格を出さない（脂肪吸引は部位ごと）
- 二重（裏留め）・上眼瞼脱脂は出さない／眉下切開は当月出さない
- 症例写真は広告利用不可 → 個人サイトにも載せない
- 予約は医院Web予約URL／LINEは載せない
- 医院名は承諾範囲確認まで記載しない
