#!/usr/bin/env node
// content/site.json + content/links.json + src/calendar.json (+ optional src/prices.json) → dist/
// キャンペーン料金は src/prices.json（当月SSOTから生成）がある時だけ表示し、無ければ基本料金のみ。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const site = readJson("content/site.json");
const links = readJson("content/links.json");
const pricePath = path.join(ROOT, "src/prices.json");
const prices = fs.existsSync(pricePath) ? JSON.parse(fs.readFileSync(pricePath, "utf8")) : null;
const cal = readJson("src/calendar.json");
const clinicPrices = readJson("src/clinic-prices.json");
const css = fs.readFileSync(path.join(ROOT, "src/style.css"), "utf8");

const LANGS = ["ja", "en", "zh"];
const origin = (site.origin || "").replace(/\/$/, "");
const buildDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(new Date());

const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const monthLabelFor = (ym) => {
  const [y, m] = ym.split("-").map(Number);
  return {
    ja: `${y}年${m}月`,
    en: `${MONTH_NAMES[m - 1]} ${y}`,
    zh: `${y}年${m}月`,
  };
};
const priceMonth = prices ? monthLabelFor(prices.month) : null;
const calMonth = monthLabelFor(cal.month);
const genDate = prices
  ? new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(new Date(prices.generatedAt))
  : "";
const yen = (n) => "¥" + n.toLocaleString("en-US");
const esc = (s) =>
  String(s)
    .replace(/&(?![a-zA-Z#0-9]+;)/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const BRAND = {
  ja: ["山崎 ヒロキ", "Hiroki Yamazaki, MD"],
  en: ["Hiroki Yamazaki, MD", "English-Speaking Plastic Surgeon"],
  zh: ["山崎 ヒロキ", "Hiroki Yamazaki, MD"],
};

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

const FONT_BASE = "https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700";
const FONT_URLS = {
  ja: `${FONT_BASE}&family=Shippori+Mincho+B1:wght@500;600;700&family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap`,
  en: `${FONT_BASE}&family=Shippori+Mincho+B1:wght@500;600;700&family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap`,
  zh: `${FONT_BASE}&family=Noto+Sans+SC:wght@400;500;700&family=Noto+Serif+SC:wght@500;600;700&display=swap`,
};

const CLINIC_INFO = {
  name: "yuzawa clinic Shinjuku",
  streetAddress: "2F Daiichi Sky Building, 4-4-1 Shinjuku, Shinjuku-ku",
  locality: "Tokyo",
  region: "Tokyo",
  postalCode: "160-0022",
  country: "JP",
  lat: 35.6880362,
  lng: 139.703383,
};

const OFFICIAL_PROFILE_URLS = [
  "https://yuzawaclinic.jp/doctors/",
  "https://yuzawaclinic.jp/eng/doctors/",
  "https://yuzawaclinic.jp/chn/doctors/",
];
const GOOGLE_MAPS_PLACE_URL = "https://www.google.com/maps/place?q=place_id:ChIJ2SEOTVaNGGARAaxrIVcuIjo";

function buildJsonLd(lang, meta, c) {
  const pageUrl = `${origin}${meta.path}`;
  const personId = `${origin}/#person`;
  const clinicId = `${origin}/#clinic`;
  const physicianId = `${origin}/#physician`;
  const websiteId = `${origin}/#website`;
  const pageId = `${pageUrl}#webpage`;
  const faqId = `${pageUrl}#faq`;
  const address = {
    "@type": "PostalAddress",
    streetAddress: CLINIC_INFO.streetAddress,
    addressLocality: CLINIC_INFO.locality,
    addressRegion: CLINIC_INFO.region,
    postalCode: CLINIC_INFO.postalCode,
    addressCountry: CLINIC_INFO.country,
  };
  const services = [
    "Under-eye bag removal", "Double eyelid surgery", "Eyelid fat removal",
    "Brow lift", "Fat grafting", "Thread lift",
    "Hyaluronic acid injection", "Botulinum toxin injection",
  ].map((name) => ({ "@type": "MedicalProcedure", name }));
  const languages = [
    { "@type": "Language", name: "Japanese", alternateName: "ja" },
    { "@type": "Language", name: "English", alternateName: "en" },
    { "@type": "Language", name: "Chinese", alternateName: "zh" },
  ];
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: origin,
        name: "Hiroki Yamazaki, MD — Personal Site",
        inLanguage: ["ja", "en", "zh-CN"],
        publisher: { "@id": personId },
      },
      {
        "@type": "WebPage",
        "@id": pageId,
        url: pageUrl,
        name: c.metaTitle,
        description: c.metaDesc,
        inLanguage: meta.htmlLang,
        isPartOf: { "@id": websiteId },
        about: [{ "@id": personId }, { "@id": clinicId }, { "@id": physicianId }],
        mainEntity: { "@id": faqId },
        author: { "@id": personId },
        publisher: { "@id": personId },
        dateModified: buildDate,
      },
      {
        "@type": "Person",
        "@id": personId,
        name: "Hiroki Yamazaki, MD",
        alternateName: ["Hiroki Yamazaki", "山崎ヒロキ", "山崎 ヒロキ"],
        jobTitle: "Plastic and Aesthetic Surgeon",
        description:
          "Hiroki Yamazaki, MD is a plastic and aesthetic surgeon at yuzawa clinic in Shinjuku, Tokyo. He speaks some English and Chinese; for Chinese he also uses translation apps and AI tools to confirm meaning.",
        image: `${origin}/assets/profile-portrait.webp`,
        url: `${origin}/en/`,
        knowsLanguage: languages,
        worksFor: { "@id": clinicId },
        alumniOf: { "@type": "CollegeOrUniversity", name: "Hiroshima University School of Medicine" },
        memberOf: [
          { "@type": "Organization", name: "Japan Society of Anti-Aging Medicine" },
          { "@type": "Organization", name: "Japan Society of Aesthetic Surgery (JSAS)" },
        ],
        hasCredential: c.profile.creds.map((name) => ({
          "@type": "EducationalOccupationalCredential",
          credentialCategory: "Professional credential",
          name,
        })),
        knowsAbout: [
          "Plastic surgery", "Aesthetic medicine", "Facial rejuvenation",
          "Under-eye bag removal", "Double eyelid surgery", "Injectables",
        ],
        sameAs: [links.instagram, links.threads, ...OFFICIAL_PROFILE_URLS],
      },
      {
        "@type": "Physician",
        "@id": physicianId,
        name: "Hiroki Yamazaki, MD",
        alternateName: ["Hiroki Yamazaki", "山崎ヒロキ", "山崎 ヒロキ"],
        url: pageUrl,
        image: `${origin}/assets/hero-portrait.webp`,
        description:
          "English-speaking plastic and aesthetic surgeon at yuzawa clinic in Shinjuku, Tokyo. Speaks some English and Chinese; translation apps and AI tools are also used for Chinese.",
        medicalSpecialty: "PlasticSurgery",
        availableService: services,
        address,
        hospitalAffiliation: { "@id": clinicId },
        employee: { "@id": personId },
        knowsLanguage: languages,
        sameAs: [links.instagram, links.threads, ...OFFICIAL_PROFILE_URLS],
      },
      {
        "@type": "MedicalClinic",
        "@id": clinicId,
        name: CLINIC_INFO.name,
        alternateName: "yuzawa clinic",
        url: links.official[lang] || links.official.en,
        sameAs: [links.official[lang] || links.official.en, GOOGLE_MAPS_PLACE_URL],
        image: `${origin}/assets/clinic-space.webp`,
        address,
        geo: { "@type": "GeoCoordinates", latitude: CLINIC_INFO.lat, longitude: CLINIC_INFO.lng },
        hasMap: c.clinic.mapUrl,
        medicalSpecialty: "PlasticSurgery",
        availableService: services,
        employee: { "@id": personId },
        paymentAccepted: "Cash, credit card, medical loan",
        currenciesAccepted: "JPY",
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "reservations",
          url: links.booking,
          availableLanguage: ["English", "Japanese", "Chinese"],
          description:
            "Some English and some Chinese are spoken. For Chinese, translation apps and AI tools are also used to confirm meaning.",
        },
      },
      {
        "@type": "FAQPage",
        "@id": faqId,
        url: `${pageUrl}#faq`,
        inLanguage: meta.htmlLang,
        isPartOf: { "@id": pageId },
        mainEntity: c.faq.items.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  };
  return JSON.stringify(graph, null, 2).replace(/</g, "\\u003c");
}

function buildSitemap() {
  const alternates = LANGS.map(
    (l) => `    <xhtml:link rel="alternate" hreflang="${site.langs[l].htmlLang}" href="${origin}${site.langs[l].path}"/>`
  ).join("\n");
  const urls = LANGS.map(
    (l) => `  <url>
    <loc>${origin}${site.langs[l].path}</loc>
${alternates}
    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}/"/>
    <lastmod>${buildDate}</lastmod>
  </url>`
  ).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
}

function buildRobots() {
  const agents = [
    "*", "Googlebot", "Bingbot", "Google-Extended", "Applebot", "Applebot-Extended",
    "GPTBot", "OAI-SearchBot", "ChatGPT-User",
    "ClaudeBot", "Claude-SearchBot", "Claude-User",
    "PerplexityBot", "Perplexity-User", "CCBot",
  ].map((a) => `User-agent: ${a}`).join("\n");
  return `# ${origin}
${agents}
Allow: /
Disallow: /map/

Sitemap: ${origin}/sitemap.xml
`;
}

function buildLlmsTxt() {
  const en = site.en;
  const ja = site.ja;
  const zh = site.zh;
  const services = [...en.surgery.main, ...en.surgery.inject].join(", ");
  const faq = en.faq.items.map((f) => `- ${f.q}\n  ${f.a}`).join("\n");
  return `# Hiroki Yamazaki, MD — English-Speaking Plastic & Aesthetic Surgeon in Tokyo

> English-speaking doctor in Shinjuku, Tokyo. Hiroki Yamazaki, MD is a plastic and aesthetic surgeon at yuzawa clinic. He speaks some English and Chinese.

Base URL: ${origin}

## Pages
- [English](${origin}/en/): ${en.metaDesc}
- [日本語](${origin}/): ${ja.metaDesc}
- [中文](${origin}/zh/): ${zh.metaDesc}

## Key facts
- Doctor: Hiroki Yamazaki, MD (山崎ヒロキ), plastic and aesthetic surgeon
- Clinic: yuzawa clinic Shinjuku, 2F Daiichi Sky Building, 4-4-1 Shinjuku, Shinjuku-ku, Tokyo 160-0022, Japan
- Access: JR Shinjuku Station South Exit, 4-minute walk
- Hours: 10:00–19:00 (closing days: see the official clinic website)
- Languages: Japanese; some English; some Chinese (translation apps and AI tools are also used for Chinese)
- Treatments: ${services}
- Booking: ${links.booking} (online reservation page, open 24 hours)
- Payment: cash, credit cards and medical loans (with screening); self-pay, not covered by Japanese health insurance
- Google Maps reviews: ${en.reviews.rating} — ${en.reviews.count}
- Official clinic website: ${links.official.en}

## FAQ (English)
${faq}

## Links
- [Book online](${links.booking})
- [Instagram](${links.instagram})
- [Threads](${links.threads})
- [Official clinic website (English)](${links.official.en})
- [Official doctor profile (English)](${OFFICIAL_PROFILE_URLS[1]})
- [Official doctor profile (Japanese)](${OFFICIAL_PROFILE_URLS[0]})
- [Official doctor profile (Chinese)](${OFFICIAL_PROFILE_URLS[2]})
- [Google Maps reviews](${en.reviews.mapUrl})
`;
}

const FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23355662'/%3E%3Cpath d='M14 44V20l18 22V20M46 20v24' fill='none' stroke='%23FCFBF8' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E";

function renderPage(lang) {
  const c = site[lang];
  const meta = site.langs[lang];
  const prefix = lang === "ja" ? "" : "../";
  const ext = 'target="_blank" rel="noopener noreferrer"';
  const [brand, brandSub] = BRAND[lang];

  const hasPrice = !!prices;
  const p = hasPrice ? c.price : null;
  const priceTitle = hasPrice ? p.title.replace("{{month}}", priceMonth[lang]) : "";
  const dates = hasPrice ? localizeDates(prices.datesText, lang) : "";
  const partialAdd = hasPrice ? prices.partialAdd.toLocaleString("en-US") : "";
  const priceNote = hasPrice ? p.note.replace("{{month}}", priceMonth[lang]) : "";
  const conditionItems = hasPrice
    ? p.conditions
        .map((x) => `<li>${esc(x.replace("{{partialAdd}}", partialAdd))}</li>`)
        .join("\n            ")
    : "";

  const priceRows = hasPrice
    ? prices.items
        .map((it) => {
          const extra = it.extra ? `<small>${esc(it.extra[lang])}</small>` : "";
          return `<tr>
              <td class="name">${esc(it.name[lang])}${extra}</td>
              <td class="num full" data-label="${esc(p.colFull)}">${yen(it.full)}</td>
              <td class="num" data-label="${esc(p.colPartial)}">${yen(it.partial)}</td>
              <td class="num reg" data-label="${esc(p.colRegular)}">${yen(it.regular)}</td>
            </tr>`;
        })
        .join("\n            ")
    : "";

  const stats = c.stats
    .map((s) => `<div class="stat"><b>${esc(s.num)}<small>${esc(s.unit)}</small></b><span>${esc(s.label)}</span></div>`)
    .join("\n        ");

  const procMain = c.surgery.main.map((x) => `<li>${esc(x)}</li>`).join("");
  const procInject = c.surgery.inject.map((x) => `<li>${esc(x)}</li>`).join("");
  const principles = c.surgery.principles
    .map(
      (x) => `<article class="reveal">
          <p class="pk">${esc(x.k)}</p>
          <h3>${esc(x.title)}</h3>
          <p class="body">${esc(x.body)}</p>
        </article>`
    )
    .join("\n        ");

  const bio = c.profile.body.map((x) => `<p class="bio">${esc(x)}</p>`).join("\n        ");
  const creds = c.profile.creds.map((x) => `<li>${esc(x)}</li>`).join("\n            ");

  const tr = c.travel;
  const PHOTO_DIMS = {
    "travel-tashkent.webp": [1050, 1400], "travel-samarkand.webp": [1400, 1050],
    "travel-bukhara.webp": [1050, 1400], "travel-khiva.webp": [1050, 1400],
    "travel-ashgabat.webp": [1400, 1050], "travel-xinjiang.webp": [1050, 1400],
    "travel-xinjiang-him.webp": [1200, 1800],
  };
  const travelCities = tr.chinaCities.map((x) => `<li>${esc(x)}</li>`).join("");
  const travelPhotos = tr.photos
    .map((ph) => {
      const [w, h] = PHOTO_DIMS[ph.file] || [1400, 1050];
      return `<figure>
            <a class="photo-link" href="${prefix}assets/${ph.file}" data-caption="${esc(ph.caption)}"><img src="${prefix}assets/${ph.file}" width="${w}" height="${h}" alt="${esc(ph.caption)}" loading="lazy"></a>
            <figcaption>${esc(ph.caption)}</figcaption>
          </figure>`;
    })
    .join("\n          ");
  const personaQa = tr.qa
    .map((x) => `<div class="persona"><h3>${esc(x.q)}</h3><p>${esc(x.a)}</p></div>`)
    .join("\n          ");

  const cp = c.clinicPrices;
  const cpDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(new Date(clinicPrices.fetchedAt));
  const cpCats = (clinicPrices.languages[lang] || clinicPrices.languages.ja || []);
  const cpHtml = cpCats
    .map((cat, idx) => {
      const colCount = cat.cols.length;
      const head = cat.cols.map((x) => `<th>${esc(x)}</th>`).join("");
      const rows = cat.rows
        .map((r) => {
          if (r.sub) return `<tr class="cp-sub"><th colspan="${colCount + 1}">${esc(r.name)}</th></tr>`;
          const tds = (r.vals || []).map((v) => `<td>${v ? esc(v) : "—"}</td>`).join("");
          return `<tr><th>${esc(r.name)}</th>${tds}</tr>`;
        })
        .join("\n              ");
      const itemCount = cat.rows.filter((r) => !r.sub).length;
      return `<details class="cp-cat reveal"${idx === 0 ? " open" : ""}>
          <summary><span class="cp-cat-name">${esc(cat.title)}</span><span class="cp-cat-count">${itemCount}${esc(cp.itemUnit)}</span></summary>
          <div class="cp-scroll">
            <table class="cp-table">
              <thead><tr><th></th>${head}</tr></thead>
              <tbody>
              ${rows}
              </tbody>
            </table>
          </div>
        </details>`;
    })
    .join("\n        ");

  const cl = c.clinic;
  const calMeta = c.calendar;
  const weekdayHeads = calMeta.weekdays
    .map((w) => `<span>${esc(w)}</span>`)
    .join("");
  const blanks = Array.from({ length: cal.firstWeekday }, () => `<div class="cal-blank" aria-hidden="true"></div>`).join("");
  const dayCells = cal.days
    .map((d) => {
      const label = calMeta[d.status];
      return `<div class="cal-day ${d.status}" aria-label="${d.d} ${esc(label)}"><span class="d">${d.d}</span><span class="s">${esc(label)}</span></div>`;
    })
    .join("\n            ");

  const rv = c.reviews;
  const feat = rv.featured;
  const featuredHtml = feat
    ? `<article class="review-featured reveal">
        <p class="review-tag"><span>${esc(rv.featuredLabel)}</span>${esc(feat.tag || "")}</p>
        <div class="review-stars" aria-hidden="true">★★★★★</div>
        <blockquote class="review-quote">${esc(feat.text)}</blockquote>
        ${feat.original ? `<p class="review-original"><span>Original (EN)</span>${esc(feat.original)}</p>` : ""}
        <div class="review-meta"><span>${esc(feat.name)}</span><span>${esc(feat.date)}</span></div>
      </article>`
    : "";
  const reviewCards = rv.items
    .map(
      (r) => `<article class="review-card reveal">
          <div class="review-stars" aria-hidden="true">★★★★★</div>
          <p class="review-text">${esc(r.text)}</p>
          <div class="review-meta"><span>${esc(r.name)}</span><span>${esc(r.date)}</span></div>
        </article>`
    )
    .join("\n        ");

  const faqItems = c.faq.items
    .map(
      (f) => `<details>
          <summary>${esc(f.q)}</summary>
          <p class="faq-a">${esc(f.a)}</p>
        </details>`
    )
    .join("\n        ");

  const linkHtml = ["booking", "instagram", "threads", "dm", "official"]
    .filter((key) => key !== "official" || links.official.enabled)
    .map((key) => {
      const it = c.links.items[key];
      const href = key === "official" ? links.official[lang] : links[key];
      const linkRel = key === "instagram" || key === "threads" ? 'target="_blank" rel="me noopener noreferrer"' : ext;
      if (key === "booking") {
        return `<a class="primary" href="${esc(href)}" ${ext}>
          <span class="lk-label">${esc(it.k)}</span>
          <span class="lk-title">${esc(it.t)} <span aria-hidden="true">→</span></span>
          <span class="lk-sub">${esc(it.s)}</span>
          <span class="lk-arrow" aria-hidden="true">↗</span>
        </a>`;
      }
      return `<a href="${esc(href)}" ${linkRel}>
          <span class="lk-label">${esc(it.k)}</span>
          <span class="lk-title">${esc(it.t)}</span>
          <span class="lk-sub">${esc(it.s)}</span>
          <span class="lk-arrow" aria-hidden="true">↗</span>
        </a>`;
    })
    .join("\n        ");

  const alternates = [
    ...LANGS.map(
      (l) => `<link rel="alternate" hreflang="${site.langs[l].htmlLang}" href="${origin}${site.langs[l].path}">`
    ),
    `<link rel="alternate" hreflang="x-default" href="${origin}/">`,
  ].join("\n");
  const canonical = origin ? `<link rel="canonical" href="${origin}${meta.path}">` : "";
  const ogUrl = origin ? `<meta property="og:url" content="${origin}${meta.path}">` : "";
  const ogImage = origin
    ? [
        `<meta property="og:image" content="${origin}/assets/hero-portrait.webp">`,
        `<meta property="og:image:width" content="880">`,
        `<meta property="og:image:height" content="1100">`,
        `<meta property="og:image:alt" content="${esc(c.hero.photoAlt)}">`,
      ].join("\n")
    : "";
  const ogLocaleAlt = LANGS.filter((l) => l !== lang)
    .map((l) => `<meta property="og:locale:alternate" content="${l === "ja" ? "ja_JP" : l === "en" ? "en_US" : "zh_CN"}">`)
    .join("\n");
  const jsonLd = origin ? `<script type="application/ld+json">\n${buildJsonLd(lang, meta, c)}\n</script>` : "";

  const langSwitch = LANGS.map((l) => {
    const cur = l === lang ? ' aria-current="page"' : "";
    return `<a href="${rel(lang, l)}" hreflang="${site.langs[l].htmlLang}"${cur}>${esc(site.langs[l].short)}</a>`;
  }).join(" ");

  const sourceLabel = lang === "en" ? "campaign SSOT" : lang === "zh" ? "活动正本（SSOT）" : "キャンペーンSSOT";
  const priceSectionHtml = hasPrice ? `  <section class="band" id="price" aria-labelledby="price-title">
    <div class="wrap">
      <div class="band-head">
        <div>
          <p class="eyebrow">${esc(p.kicker)}</p>
          <h2 class="band-title" id="price-title">${esc(priceTitle)}</h2>
        </div>
        <p class="band-lead">${esc(p.lead)}</p>
      </div>

      <div class="band-body">
        <div class="table-wrap">
          <div class="stamp">
            <b>${esc(p.sourceStamp)}</b>
            <span>${esc(prices.month)} · ${esc(sourceLabel)}</span>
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
            ${priceRows}
            </tbody>
          </table>
        </div>
        <aside class="band-side">
          <h3>${esc(p.conditionsTitle)}</h3>
          <ul class="cond">
            <li><b>${esc(p.datesTitle)}${esc(p.datesSuffix)}</b><span class="dates">${esc(dates)}</span></li>
            ${conditionItems}
          </ul>
        </aside>
      </div>

      <div class="band-foot">
        <p>${esc(priceNote)}</p>
        <a class="btn btn-teal" href="${esc(links.booking)}" ${ext}>${esc(c.book)} <span class="arr" aria-hidden="true">↗</span></a>
      </div>
    </div>
  </section>

` : "";

  return `<!doctype html>
<html lang="${meta.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.metaTitle)}</title>
<meta name="description" content="${esc(c.metaDesc)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#355662">
<link rel="icon" href="${FAVICON}">
${canonical}
${alternates}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Hiroki Yamazaki, MD">
<meta property="og:title" content="${esc(c.metaTitle)}">
<meta property="og:description" content="${esc(c.metaDesc)}">
${ogUrl}
${ogImage}
<meta property="og:locale" content="${lang === "ja" ? "ja_JP" : lang === "en" ? "en_US" : "zh_CN"}">
${ogLocaleAlt}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(c.metaTitle)}">
<meta name="twitter:description" content="${esc(c.metaDesc)}">
${origin ? `<meta name="twitter:image" content="${origin}/assets/hero-portrait.webp">` : ""}
<meta name="twitter:image:alt" content="${esc(c.hero.photoAlt)}">
<link rel="preload" as="image" href="${prefix}assets/hero-portrait.webp" fetchpriority="high">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${FONT_URLS[lang]}" rel="stylesheet">
<link rel="stylesheet" href="${prefix}style.css">
${jsonLd}
</head>
<body>
<a class="skip" href="#main">${esc(c.skip)}</a>

<header class="bar" id="bar">
  <div class="wrap bar-in">
    <a class="brand" href="#top">${esc(brand)}<small>${esc(brandSub)}</small></a>
    <nav class="bar-nav" aria-label="${esc(c.navLabel)}">
      <a href="${hasPrice ? "#price" : "#clinic-prices"}">${esc(c.nav.price)}</a>
      <a href="#surgery">${esc(c.nav.surgery)}</a>
      <a href="#profile">${esc(c.nav.profile)}</a>
      <a href="#access">${esc(c.nav.access)}</a>
    </nav>
    <div class="bar-end">
      <div class="langs" aria-label="${esc(c.langLabel)}">
        ${langSwitch}
      </div>
      <a class="btn btn-sm" href="${esc(links.booking)}" ${ext}>${esc(c.book)} <span class="arr" aria-hidden="true">↗</span></a>
    </div>
  </div>
</header>

<main id="main">
  <section class="hero" id="top">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <p class="eyebrow">${esc(c.hero.eyebrow)}</p>
        <h1 class="hero-title">${c.hero.title}${c.hero.subtitle ? `<span class="hero-sub">${esc(c.hero.subtitle)}</span>` : ""}</h1>
        <p class="hero-lead">${esc(c.hero.lead)}</p>
        ${c.hero.langNote ? `<p class="hero-lang"><strong>${esc(c.hero.langNote.title)}</strong>${esc(c.hero.langNote.text)}</p>` : ""}
        <div class="hero-cta">
          <a class="btn btn-solid" href="${esc(links.booking)}" ${ext}>${esc(c.book)} <span class="arr" aria-hidden="true">↗</span></a>
          <a class="btn btn-line" href="#clinic-prices">${esc(c.hero.priceCta)} <span class="arr" aria-hidden="true">↓</span></a>
        </div>
        <ul class="hero-creds">
          <li>${esc(c.hero.creds[0])}</li>
          <li>${esc(c.hero.creds[1])}</li>
        </ul>
      </div>
      <figure class="hero-figure">
        <img src="${prefix}assets/hero-portrait.webp" width="880" height="1100" alt="${esc(c.hero.photoAlt)}" fetchpriority="high" decoding="async">
        <figcaption class="hero-badge">
          <strong>${esc(c.hero.badgeNum)}<span>${esc(c.hero.badgeUnit)}</span></strong>
          <em>${esc(c.hero.badgeLabel)}</em>
        </figcaption>
      </figure>
    </div>
  </section>

  <section class="stats" aria-label="figures">
    <div class="wrap stats-grid">
        ${stats}
    </div>
  </section>

${priceSectionHtml}  <section class="section clinic-prices" id="clinic-prices">
    <div class="wrap">
      <div class="sec-head reveal">
        <div>
          <p class="eyebrow">${esc(cp.kicker)}</p>
          <h2 class="sec-title">${esc(cp.title)}</h2>
        </div>
        <p class="sec-lead">${esc(cp.lead)}</p>
      </div>
      <p class="cp-src reveal">${esc(cp.sourceNote.replace("{{date}}", cpDate))} <a href="${esc(cp.link)}" ${ext}>${esc(cp.officialLabel)} <span aria-hidden="true">↗</span></a></p>
      <div class="cp-list">
        ${cpHtml}
      </div>
    </div>
  </section>

  <section class="section" id="surgery">
    <div class="wrap">
      <div class="sec-head reveal">
        <div>
          <p class="eyebrow">${esc(c.surgery.kicker)}</p>
          <h2 class="sec-title">${esc(c.surgery.title)}</h2>
        </div>
        <p class="sec-lead">${esc(c.surgery.lead)}</p>
      </div>
      <div class="proc reveal">
        <div class="proc-main">
          <p class="proc-label">${esc(c.surgery.mainLabel)}</p>
          <ul class="proc-list">${procMain}</ul>
        </div>
        <div class="proc-inject">
          <p class="proc-label">${esc(c.surgery.injectLabel)}</p>
          <ul class="chip-list">${procInject}</ul>
        </div>
      </div>
      <div class="principles">
        ${principles}
      </div>
    </div>
  </section>

  <section class="section profile" id="profile">
    <div class="wrap profile-grid">
      <figure class="profile-figure reveal">
        <img src="${prefix}assets/profile-portrait.webp" width="800" height="1000" alt="${esc(c.profile.photoAlt)}" loading="lazy">
      </figure>
      <div class="profile-body reveal">
        <p class="eyebrow">${esc(c.profile.kicker)}</p>
        <h2 class="sec-title">${esc(c.profile.name)}</h2>
        <p class="romaji">${esc(c.profile.romaji)}</p>
        ${bio}
        <p class="creds-title">${esc(c.profile.credsTitle)}</p>
        <ul class="creds">
            ${creds}
        </ul>
      </div>
    </div>
  </section>

  <section class="section travel" id="travel">
    <div class="wrap">
      <div class="sec-head reveal">
        <div>
          <p class="eyebrow">${esc(tr.kicker)}</p>
          <h2 class="sec-title">${esc(tr.title)}</h2>
        </div>
        <p class="sec-lead">${esc(tr.lead)}</p>
      </div>
      <div class="travel-grid">
        <figure class="map-card reveal">
          <div class="map-head"><b>${esc(tr.mapCount)}</b><span>${esc(tr.mapUnit)}</span><span class="map-total">${esc(tr.mapTotal)}</span></div>
          <iframe class="map-frame" src="${prefix}map/?lang=${lang}" title="${esc(tr.mapAria)}" loading="lazy"></iframe>
          <figcaption>${esc(tr.mapCaption)}</figcaption>
        </figure>
        <div class="travel-side reveal">
          <p class="travel-label">${esc(tr.chinaLabel)}</p>
          <ul class="city-list">${travelCities}</ul>
        </div>
      </div>
      <div class="photo-block reveal">
        <div class="photo-head">
          <p class="photo-label">${esc(tr.photoLabel)}</p>${tr.photoNote ? `\n          <p class="photo-note">${esc(tr.photoNote)}</p>` : ""}
        </div>
        <div class="photo-strip">
          ${travelPhotos}
        </div>
      </div>
      <div class="persona-block reveal">
        <div class="photo-head">
          <p class="photo-label">${esc(tr.qaLabel)}</p>
        </div>
        <div class="persona-grid">
          ${personaQa}
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="access">
    <div class="wrap">
      <div class="sec-head reveal">
        <div>
          <p class="eyebrow">${esc(cl.kicker)}</p>
          <h2 class="sec-title">${esc(cl.title)}</h2>
        </div>
        <p class="sec-lead">${esc(cl.lead)}</p>
      </div>
      <div class="clinic-grid">
        <div class="clinic-info reveal">
          <dl class="info-list">
            <div class="info-row"><dt>${esc(cl.addressLabel)}</dt><dd>${esc(cl.address)}</dd></div>
            <div class="info-row"><dt>${esc(cl.accessLabel)}</dt><dd>${esc(cl.access)}</dd></div>
            <div class="info-row"><dt>${esc(cl.hoursLabel)}</dt><dd>${esc(cl.hours)}</dd></div>
            ${cl.languages ? `<div class="info-row"><dt>${esc(cl.languagesLabel)}</dt><dd>${esc(cl.languages)}</dd></div>` : ""}
          </dl>
          <div class="clinic-actions">
            <a class="btn btn-line" href="${esc(links.official[lang])}" ${ext}>${esc(cl.officialLabel)} <span class="arr" aria-hidden="true">↗</span></a>
            <a class="btn btn-line" href="${esc(cl.mapUrl)}" ${ext}>${esc(cl.mapLabel)} <span class="arr" aria-hidden="true">↗</span></a>
          </div>
          <p class="clinic-note">${esc(cl.note)}</p>
        </div>
        <div class="clinic-photos reveal">
          <figure><img src="${prefix}assets/clinic-entrance.webp" width="1166" height="874" alt="${esc(cl.photoAltEntrance)}" loading="lazy"></figure>
          <figure><img src="${prefix}assets/clinic-space.webp" width="1366" height="566" alt="${esc(cl.photoAltSpace)}" loading="lazy"></figure>
        </div>
      </div>
      <div class="map-embed reveal">
        <iframe src="${esc(cl.mapEmbedUrl)}" title="${esc(cl.title)} Google Maps" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
      </div>
      <figure class="clinic-strip reveal">
        <img src="${prefix}assets/clinic-gallery.webp" width="1849" height="286" alt="${esc(cl.photoAltEntrance)}" loading="lazy">
      </figure>
    </div>
  </section>

  <section class="section calendar-sec" id="calendar">
    <div class="wrap">
      <div class="sec-head reveal">
        <div>
          <p class="eyebrow">${esc(calMeta.kicker)}</p>
          <h2 class="sec-title">${esc(calMeta.title.replace("{{month}}", calMonth[lang]))}</h2>
        </div>
      </div>
      <div class="cal-layout reveal">
        <div class="calendar" role="group" aria-label="${esc(calMeta.title.replace("{{month}}", calMonth[lang]))}">
          <div class="cal-weekdays">${weekdayHeads}</div>
          <div class="cal-grid">
            ${blanks}
            ${dayCells}
          </div>
        </div>
        <aside class="cal-side">
          <ul class="legend">
            <li><span class="sw work" aria-hidden="true"></span>${esc(calMeta.work)}</li>
            <li><span class="sw off" aria-hidden="true"></span>${esc(calMeta.off)}</li>
            <li><span class="sw closed" aria-hidden="true"></span>${esc(calMeta.closed)}</li>
          </ul>
          <p class="cal-note">${esc(calMeta.note)}</p>
          <a class="btn btn-solid" href="${esc(links.booking)}" ${ext}>${esc(calMeta.bookCta)} <span class="arr" aria-hidden="true">↗</span></a>
        </aside>
      </div>
    </div>
  </section>

  <section class="section" id="reviews">
    <div class="wrap">
      <div class="sec-head reveal">
        <div>
          <p class="eyebrow">${esc(rv.kicker)}</p>
          <h2 class="sec-title">${esc(rv.title)}</h2>
        </div>
        <p class="sec-lead">${esc(rv.lead)}</p>
      </div>
      <div class="rating-row reveal">
        <span class="rating-num">${esc(rv.rating)}</span>
        <span class="rating-stars" aria-hidden="true">★★★★★</span>
        <span class="rating-count">${esc(rv.count)}</span>
      </div>
      ${featuredHtml}
      <div class="review-grid">
        ${reviewCards}
      </div>
      <p class="review-note">${esc(rv.note)}</p>
      <p class="reviews-cta"><a class="btn btn-line" href="${esc(rv.mapUrl)}" ${ext}>${esc(rv.cta)} <span class="arr" aria-hidden="true">↗</span></a></p>
    </div>
  </section>

  <section class="section faq" id="faq">
    <div class="wrap">
      <div class="sec-head reveal">
        <div>
          <p class="eyebrow">${esc(c.faq.kicker)}</p>
          <h2 class="sec-title">${esc(c.faq.title)}</h2>
        </div>
      </div>
      <div class="faq-list reveal">
        ${faqItems}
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
      <p class="foot-mark">${esc(brand)}<small>${esc(brandSub)}</small></p>
      <p>${esc(c.footer.disclaimer)}</p>
      <p>${esc(c.footer.personal)} ${esc(c.footer.tax)}</p>
    </div>
    <div class="foot-right">
      <p>${esc(c.footer.rights)}</p>
      ${hasPrice ? `<p>${esc(prices.month)} — ${esc(p.generated)} ${esc(genDate)}</p>` : ""}
    </div>
  </div>
</footer>

<dialog class="lightbox" id="lightbox">
  <button class="lightbox-close" type="button" aria-label="${esc(tr.lightboxClose)}">×</button>
  <img alt="">
  <p class="lightbox-cap"></p>
</dialog>

<div class="mobile-bar" aria-label="${esc(c.navLabel)}">
  <a class="mb-price" href="${hasPrice ? "#price" : "#clinic-prices"}">${esc(c.bar.price)}</a>
  <a class="mb-book" href="${esc(links.booking)}" ${ext}>${esc(c.bar.book)} <span aria-hidden="true">↗</span></a>
</div>

<script>
(function () {
  var items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    items.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    items.forEach(function (el) { io.observe(el); });
  }

  var lb = document.getElementById("lightbox");
  if (lb && lb.showModal) {
    var lbImg = lb.querySelector("img");
    var lbCap = lb.querySelector(".lightbox-cap");
    document.querySelectorAll(".photo-link").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        lbImg.src = a.getAttribute("href");
        lbImg.alt = a.getAttribute("data-caption") || "";
        lbCap.textContent = a.getAttribute("data-caption") || "";
        lb.showModal();
      });
    });
    lb.querySelector(".lightbox-close").addEventListener("click", function () { lb.close(); });
    lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); });
  }
})();
</script>
</body>
</html>
`;
}

fs.mkdirSync(path.join(ROOT, "dist"), { recursive: true });
for (const lang of LANGS) {
  const meta = site.langs[lang];
  const out = path.join(ROOT, "dist", meta.path, "index.html");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, renderPage(lang));
}
fs.copyFileSync(path.join(ROOT, "src/style.css"), path.join(ROOT, "dist/style.css"));
if (fs.existsSync(pricePath)) {
  fs.copyFileSync(pricePath, path.join(ROOT, "dist/prices.json"));
} else {
  fs.rmSync(path.join(ROOT, "dist/prices.json"), { force: true });
}
fs.copyFileSync(path.join(ROOT, "src/calendar.json"), path.join(ROOT, "dist/calendar.json"));
fs.copyFileSync(path.join(ROOT, "src/clinic-prices.json"), path.join(ROOT, "dist/clinic-prices.json"));
fs.mkdirSync(path.join(ROOT, "dist/map"), { recursive: true });
fs.copyFileSync(path.join(ROOT, "src/travel-map.html"), path.join(ROOT, "dist/map/index.html"));
fs.mkdirSync(path.join(ROOT, "dist/assets"), { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, "assets"))) {
  fs.copyFileSync(path.join(ROOT, "assets", f), path.join(ROOT, "dist/assets", f));
}
fs.writeFileSync(path.join(ROOT, "dist/sitemap.xml"), buildSitemap());
fs.writeFileSync(path.join(ROOT, "dist/robots.txt"), buildRobots());
fs.writeFileSync(path.join(ROOT, "dist/llms.txt"), buildLlmsTxt());
const indexNowKeyPath = path.join(ROOT, "src/indexnow-key.txt");
if (fs.existsSync(indexNowKeyPath)) {
  const key = fs.readFileSync(indexNowKeyPath, "utf8").trim();
  if (key) fs.writeFileSync(path.join(ROOT, `dist/${key}.txt`), key);
}
console.log(`OK: built dist/ (ja/en/zh) + sitemap/robots/llms/indexnow · campaign ${prices ? prices.month : "none"} · calendar ${cal.month}`);
