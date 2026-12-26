#!/usr/bin/env node
// content/site.json + content/links.json + src/prices.json → dist/{index.html,en/index.html,zh/index.html}
// 価格は src/prices.json（build-prices.mjs が当月SSOTから生成）だけを読む。このファイルに金額を書かない。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const site = readJson("content/site.json");
const links = readJson("content/links.json");
const prices = readJson("src/prices.json");
const css = fs.readFileSync(path.join(ROOT, "src/style.css"), "utf8");

const LANGS = ["ja", "en", "zh"];
const origin = (site.origin || "").replace(/\/$/, "");

const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const [year, mon] = prices.month.split("-");
const monthLabel = {
  ja: `${year}年${Number(mon)}月`,
  en: `${MONTH_NAMES[Number(mon) - 1]} ${year}`,
  zh: `${year}年${Number(mon)}月`,
};
const genDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(new Date(prices.generatedAt));
const yen = (n) => "¥" + n.toLocaleString("en-US");
const esc = (s) =>
  String(s)
    .replace(/&(?![a-zA-Z#0-9]+;)/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const localizeDates = (text, lang) => {
  if (lang === "ja") return text;
  let t = text.replace(/・/g, " · ").replace(/〜/g, "–");
  const m = t.match(/（(\d+)日）/);
  if (m) t = t.replace(m[0], lang === "en" ? ` (${m[1]} days)` : `（${m[1]}天）`);
  return t;
};

const rel = (from, to) => {
  if (from === to) return "./";
  if (from === "ja") return `${to}/`;
  return to === "ja" ? "../" : `../${to}/`;
};

const FONT_URL =
  "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Noto+Sans+SC:wght@400;500&family=Noto+Serif+SC:wght@500;600;700&family=Shippori+Mincho+B1:wght@500;600;700&family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap";

const FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23123a31'/%3E%3Cpath d='M12 22h40M12 32h40M12 42h40' stroke='%23c8a468' stroke-width='1.5'/%3E%3Ccircle cx='32' cy='32' r='8' fill='none' stroke='%23f2efe3' stroke-width='2'/%3E%3C/svg%3E";

function render(lang) {
  const c = site[lang];
  const meta = site.langs[lang];
  const prefix = lang === "ja" ? "" : "../";
  const book = links.booking;
  const ext = 'target="_blank" rel="noopener noreferrer"';
  const p = c.price;
  const month = monthLabel[lang];
  const title = p.title.replace("{{month}}", month);
  const dates = localizeDates(prices.datesText, lang);
  const partialAdd = prices.partialAdd.toLocaleString("en-US");
  const note = p.note.replace("{{month}}", month);

  const cond = p.conditions
    .map((x) => `<li>${esc(x.replace("{{partialAdd}}", partialAdd))}</li>`)
    .join("\n            ");

  const rows = prices.items
    .map((it) => {
      const extra = it.extra ? `<span class="extra">${esc(it.extra[lang])}</span>` : "";
      return `<tr>
              <td class="name">${esc(it.name[lang])}${extra}</td>
              <td class="num full" data-label="${esc(p.colFull)}">${yen(it.full)}</td>
              <td class="num" data-label="${esc(p.colPartial)}">${yen(it.partial)}</td>
              <td class="num reg" data-label="${esc(p.colRegular)}">${yen(it.regular)}</td>
            </tr>`;
    })
    .join("\n            ");

  const approachCards = c.approach.items
    .map(
      (it) => `<article class="reveal">
          <p class="k">${esc(it.label)}</p>
          <h3>${esc(it.title)}</h3>
          <p class="body">${esc(it.body)}</p>
        </article>`
    )
    .join("\n        ");

  const creds = c.profile.creds.map((x) => `<li>${esc(x)}</li>`).join("\n            ");
  const bio = c.profile.body.map((x) => `<p class="bio">${esc(x)}</p>`).join("\n        ");

  const linkKeys = ["booking", "instagram", "threads", "dm", "official"]
    .filter((key) => key !== "official" || links.official.enabled);
  const nonBooking = linkKeys.filter((k) => k !== "booking");
  const linkHtml = linkKeys
    .map((key, idx) => {
      const it = c.links.items[key];
      const href = key === "official" ? links.official[lang] : links[key];
      const wide = key === nonBooking[nonBooking.length - 1] && nonBooking.length % 2 === 1 ? " wide" : "";
      if (key === "booking") {
        return `<a class="primary" href="${esc(href)}" ${ext}>
          <span class="lk-label">${esc(it.k)}</span>
          <span class="lk-title">${esc(it.t)} <span aria-hidden="true">→</span></span>
          <span class="lk-sub">${esc(it.s)}</span>
          <span class="lk-arrow" aria-hidden="true">↗</span>
        </a>`;
      }
      return `<a class="entry${wide}" href="${esc(href)}" ${ext}>
          <span class="lk-label">${esc(it.k)}</span>
          <span class="lk-title">${esc(it.t)}</span>
          <span class="lk-sub">${esc(it.s)}</span>
          <span class="lk-arrow" aria-hidden="true">↗</span>
        </a>`;
    })
    .join("\n        ");

  const alternates = LANGS.map(
    (l) => `<link rel="alternate" hreflang="${site.langs[l].htmlLang}" href="${origin}${site.langs[l].path}">`
  ).join("\n");
  const canonical = origin ? `<link rel="canonical" href="${origin}${meta.path}">` : "";
  const ogUrl = origin ? `<meta property="og:url" content="${origin}${meta.path}">` : "";

  const langSwitch = LANGS.map((l) => {
    const cur = l === lang ? ' aria-current="page"' : "";
    return `<a href="${rel(lang, l)}" hreflang="${site.langs[l].htmlLang}"${cur}>${esc(site.langs[l].short)}</a>`;
  }).join(" ");

  return `<!doctype html>
<html lang="${meta.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.metaTitle)}</title>
<meta name="description" content="${esc(c.metaDesc)}">
<meta name="theme-color" content="#0b2a23">
<link rel="icon" href="${FAVICON}">
${canonical}
${alternates}
<link rel="alternate" hreflang="x-default" href="${origin}/">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(c.metaTitle)}">
<meta property="og:description" content="${esc(c.metaDesc)}">
${ogUrl}
<meta property="og:locale" content="${lang === "ja" ? "ja_JP" : lang === "en" ? "en_US" : "zh_CN"}">
<meta name="twitter:card" content="summary">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${FONT_URL}" rel="stylesheet">
<link rel="stylesheet" href="${prefix}style.css">
</head>
<body>
<a class="skip" href="#main">${esc(c.skip)}</a>

<header class="bar" id="bar">
  <div class="wrap bar-in">
    <a class="brand" href="#top">${esc(c.hero.name)}<small>${esc(c.hero.nameSub)}</small></a>
    <nav class="bar-nav" aria-label="${esc(c.navLabel)}">
      <a href="#price">${esc(c.nav.price)}</a>
      <a href="#approach">${esc(c.nav.approach)}</a>
      <a href="#profile">${esc(c.nav.profile)}</a>
      <a href="#links">${esc(c.nav.links)}</a>
    </nav>
    <div class="bar-end">
      <div class="langs" aria-label="${esc(c.langLabel)}">
        ${langSwitch}
      </div>
      <a class="btn btn-sm" href="${esc(book)}" ${ext}>${esc(c.book)} <span class="arr" aria-hidden="true">↗</span></a>
    </div>
  </div>
</header>

<main id="main">
  <section class="hero" id="top">
    <div class="wrap hero-grid">
      <div class="hero-main">
        <p class="eyebrow">${c.hero.eyebrow}</p>
        <h1 class="hero-title">${c.hero.title}</h1>
        <p class="hero-lead">${esc(c.hero.lead)}</p>
        <div class="hero-cta">
          <a class="btn btn-solid" href="${esc(book)}" ${ext}>${esc(c.book)} <span class="arr" aria-hidden="true">↗</span></a>
          <a class="btn btn-line" href="#price">${esc(c.hero.priceCta)} <span class="arr" aria-hidden="true">↓</span></a>
        </div>
        <div class="hero-name-row">
          <p class="hero-name">${esc(c.hero.name)}<small>${esc(c.hero.nameSub)}</small></p>
          <ul class="hero-creds">
            <li>${esc(c.hero.creds[0])}</li>
            <li>${esc(c.hero.creds[1])}</li>
          </ul>
        </div>
      </div>
      <aside class="hero-side">
        <div class="measure">
          <div class="measure-rail" aria-hidden="true">
            <div class="measure-cell"><span>${esc(c.hero.measure[0])}</span><em>1/3</em></div>
            <div class="measure-cell"><span>${esc(c.hero.measure[1])}</span><em>1/3</em></div>
            <div class="measure-cell"><span>${esc(c.hero.measure[2])}</span><em>1/3</em></div>
          </div>
          <p class="measure-cap">${esc(c.hero.measureCap)}</p>
        </div>
      </aside>
    </div>
  </section>

  <section class="band" id="price" aria-labelledby="price-title">
    <div class="wrap">
      <div class="band-head">
        <div>
          <p class="eyebrow">${esc(p.kicker)}</p>
          <h2 class="band-title" id="price-title">${esc(title)}</h2>
        </div>
        <p class="band-lead">${esc(p.lead)}</p>
      </div>

      <div class="band-body">
        <div class="table-wrap">
          <div class="stamp">
            <b>${esc(p.sourceStamp)}</b>
            <span>📅 ${esc(prices.month)} ${esc(prices.source.replace(/^.*?キャンペーン/, "キャンペーン").replace(/\.md$/, ""))}</span>
            <span>${esc(p.generated)} ${esc(genDate)}</span>
          </div>
          <table class="price-table">
            <thead>
              <tr>
                <th scope="col">${esc(p.colTreatment)}</th>
                <th scope="col">${esc(p.colFull)}</th>
                <th scope="col">${esc(p.colPartial)}</th>
                <th scope="col">${esc(p.colRegular)}</th>
              </tr>
            </thead>
            <tbody>
            ${rows}
            </tbody>
          </table>
        </div>
        <aside class="band-side">
          <h3>${esc(p.conditionsTitle)}</h3>
          <ul class="cond">
            <li><b>${esc(p.datesTitle)}${esc(p.datesSuffix)}</b><span class="dates">${esc(dates)}</span></li>
            ${cond}
          </ul>
        </aside>
      </div>

      <div class="band-foot">
        <p>${esc(note)}</p>
        <a class="btn btn-brass" href="${esc(book)}" ${ext}>${esc(c.book)} <span class="arr" aria-hidden="true">↗</span></a>
      </div>
    </div>
  </section>

  <section class="section" id="approach">
    <div class="wrap">
      <div class="sec-head reveal">
        <div>
          <p class="eyebrow">${esc(c.approach.kicker)}</p>
          <h2 class="sec-title">${esc(c.approach.title)}</h2>
        </div>
        <p class="sec-lead">${esc(c.approach.lead)}</p>
      </div>
      <div class="tri">
        ${approachCards}
      </div>
    </div>
  </section>

  <section class="section profile" id="profile">
    <div class="wrap profile-grid">
      <div class="profile-id reveal">
        <p class="eyebrow">${esc(c.profile.kicker)}</p>
        <h2 class="sec-title">${esc(c.profile.name)}</h2>
        <p class="romaji">${esc(c.profile.latin)}</p>
        <p class="creds-title">${esc(c.profile.credsTitle)}</p>
        <ul class="creds">
            ${creds}
        </ul>
      </div>
      <div class="profile-body reveal">
        <p class="pull">${esc(c.profile.pull)}</p>
        ${bio}
      </div>
    </div>
  </section>

  <section class="section" id="links">
    <div class="wrap">
      <div class="sec-head reveal">
        <div>
          <p class="eyebrow">${esc(c.links.kicker)}</p>
          <h2 class="sec-title">${esc(c.links.title)}</h2>
        </div>
        <p class="sec-lead">${esc(c.links.lead)}</p>
      </div>
      <div class="link-grid reveal">
        ${linkHtml}
      </div>
    </div>
  </section>
</main>

<footer class="site-foot">
  <div class="wrap foot-grid">
    <div>
      <p class="foot-mark">${esc(c.hero.name)}<small>${esc(c.hero.nameSub)}</small></p>
      <p>${esc(c.footer.disclaimer)}</p>
      <p>${esc(c.footer.personal)} ${esc(c.footer.tax)}</p>
    </div>
    <div class="foot-right">
      <p>${esc(c.footer.rights)}</p>
      <p>${esc(prices.month)} — ${esc(p.generated)} ${esc(genDate)}</p>
    </div>
  </div>
</footer>

<div class="mobile-bar" aria-label="${esc(c.navLabel)}">
  <a class="mb-price" href="#price">${esc(c.bar.price)}</a>
  <a class="mb-book" href="${esc(book)}" ${ext}>${esc(c.bar.book)} <span aria-hidden="true">↗</span></a>
</div>

<script>
(function () {
  var bar = document.getElementById("bar");
  var onScroll = function () { bar.classList.toggle("is-scrolled", window.scrollY > 8); };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  var items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    items.forEach(function (el) { el.classList.add("in"); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  items.forEach(function (el) { io.observe(el); });
})();
</script>
</body>
</html>
`;
}

for (const lang of LANGS) {
  const meta = site.langs[lang];
  const outPath = path.join(ROOT, "dist", meta.path, "index.html");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, render(lang));
}
fs.mkdirSync(path.join(ROOT, "dist"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "dist", "style.css"), css);
fs.writeFileSync(path.join(ROOT, "dist", "prices.json"), JSON.stringify(prices, null, 2) + "\n");
console.log(`OK: built dist/ (ja, en, zh) from ${prices.source} [${prices.month}]`);
