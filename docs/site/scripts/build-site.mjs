#!/usr/bin/env node
/**
 * Builds the public Slid Phi Labs site from one source of truth:
 *   docs/site/content/truth.json
 *
 * Every page, llms.txt, agents.txt, ai.txt, humans.txt, robots.txt and
 * sitemap.xml is rendered from that file. Templates here hold structure
 * only; every visible word comes from truth.json. Run:
 *
 *   node docs/site/scripts/build-site.mjs          # write the files
 *   node docs/site/scripts/build-site.mjs --check  # fail if any file is stale
 *
 * docs/site/scripts/check-truth.mjs then proves the output against the
 * truth file (unknown figures, missing proof, banned figures).
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const SITE = join(dirname(fileURLToPath(import.meta.url)), "..");
export const TRUTH_PATH = join(SITE, "content", "truth.json");
export const BUILD_MARK = '<meta name="spl-build" content="truth">';
const ASSET_V = "1";

export function loadTruth(path = TRUTH_PATH) {
  return JSON.parse(readFileSync(path, "utf8"));
}

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);

/** Replace {{fact.id}} with the fact value. Unknown ids throw. */
export function subst(truth, str) {
  return String(str).replace(/\{\{([a-z0-9_.-]+)\}\}/gi, (_, id) => {
    const f = truth.facts[id];
    if (!f) throw new Error("unknown fact id: " + id);
    // A fact kept in truth.json but marked unpublished never reaches a page.
    if (f.published === false) throw new Error("fact " + id + " is not published (" + (f.status || "no status") + ")");
    return f.value;
  });
}

/** Plain text: facts substituted, light markup removed. */
export function plain(truth, str) {
  return subst(truth, str)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1");
}

function isExternal(href) {
  return /^https?:\/\//.test(href) && !href.startsWith("https://www.slidphilabs.com");
}
function linkAttrs(href) {
  return isExternal(href) ? ' rel="noopener"' : "";
}

/** HTML: facts substituted and escaped, then [text](href), **b**, *i*, and code spans. */
export function rich(truth, str) {
  // Substitute inside link targets first so a fact can be an href.
  const raw = String(str).replace(/\]\(([^)]+)\)/g, (_, h) => "](" + subst(truth, h) + ")");
  let out = esc(subst(truth, raw));
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, h) => {
    const href = h.replace(/&amp;/g, "&");
    return '<a href="' + esc(href) + '"' + linkAttrs(href) + ">" + t + "</a>";
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>");
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  return out;
}

function hrefOf(truth, h) {
  return subst(truth, h);
}

function button(truth, a) {
  const href = hrefOf(truth, a.href);
  const cls = a.style === "ghost" ? "sp-btn sp-btn-ghost" : "sp-btn";
  return '<a class="' + cls + '" href="' + esc(href) + '"' + linkAttrs(href) + ">" + esc(plain(truth, a.label)) + "</a>";
}

function actions(truth, list) {
  if (!list || !list.length) return "";
  return '<p class="sp-actions">' + list.map((a) => button(truth, a)).join("") + "</p>";
}

function bytesOf(truth, id) {
  return Number(String(truth.facts[id].value).replace(/[^0-9]/g, ""));
}

function seal(data) {
  const art = data
    ? Array.from({length: 19}, (_, i) => '<path d="M2 ' + (38+i*1.4) + ' C36 ' + (108-i*5) + ' 64 ' + (-8+i*5) + ' 98 ' + (62-i*1.4) + '"/>').join("")
    : [0,60,120].map(a => '<ellipse cx="50" cy="50" rx="42" ry="17" transform="rotate(' + a + ' 50 50)"/>').join("") +
      '<g fill="currentColor"><circle cx="50" cy="50" r="5"/><circle cx="92" cy="50" r="3"/><circle cx="29" cy="14" r="3"/><circle cx="29" cy="86" r="3"/></g>';
  return '<svg viewBox="0 0 100 100" stroke="currentColor" stroke-width="' + (data ? '.7' : '1.3') + '" fill="none"><circle cx="50" cy="50" r="49" stroke-dasharray="1 3" opacity=".6"/>' + art + '</svg>';
}

const SECTION = {
  entrance(t, s) {
    const doors = s.items.map((item, i) =>
      '<a class="portal" href="' + esc(item.href) + '"><span class="frame" aria-hidden="true">' +
      '<span class="leaf">' + seal(i === 0) + '<i></i></span></span><span class="destination">' +
      esc(item.title) + '</span></a>').join("");
    const engine = s.engine ? '<section class="engine-hero" aria-labelledby="engine-heading"><p class="engine-kicker">' +
      rich(t, s.engine.kicker) + '</p><h1 id="engine-heading" class="engine-identity"><span class="engine-sr-only">' +
      esc(plain(t, s.engine.title)) + '</span><img class="engine-mark" src="/assets/brand/cube-omni.png" width="1254" height="1254" alt="">' +
      '<span class="engine-cross" aria-hidden="true">×</span><img class="engine-mark" src="/assets/brand/creator-mark.png" width="1254" height="1254" alt=""></h1>' +
      '<p class="engine-lede">' + rich(t, s.engine.lede) + '</p><p class="engine-proof">' + rich(t, s.engine.research) + '</p></section>' : "";
    return '<div class="atrium"><header class="atrium-brand" id="sp-header"><img src="/assets/brand/sp-logo-240.png" width="276" height="240" alt="' +
      esc(plain(t,s.title)) + '"></header>' + engine + '<p class="invitation">' + esc(s.intro) + '</p>' +
      '<nav class="doors" aria-label="' + esc(s.intro) + '">' + doors + '</nav>' +
      '<figure><blockquote>' + rich(t,s.body) + '</blockquote><figcaption>' + esc(s.name) +
      '<span>' + esc(s.company) + '</span></figcaption></figure></div>';
  },
  hero(t, s) {
    return '<section class="sp-hero"><div class="sp-wrap">' +
      (s.kicker ? '<p class="sp-kicker">' + rich(t, s.kicker) + "</p>" : "") +
      "<h1>" + rich(t, s.title) + "</h1>" +
      (s.lede ? '<p class="sp-lede">' + rich(t, s.lede) + "</p>" : "") +
      actions(t, s.actions) + "</div></section>";
  },
  cards(t, s) {
    const items = s.items.map((c) => {
      const inner = (c.kicker ? '<p class="sp-kicker">' + rich(t, c.kicker) + "</p>" : "") +
        "<h3>" + rich(t, c.title) + "</h3><p>" + rich(t, c.body) + "</p>" +
        (c.href ? '<span class="sp-more">' + esc(plain(t, c.cta || "")) + "</span>" : "");
      return c.href
        ? '<a class="sp-card" href="' + esc(hrefOf(t, c.href)) + '">' + inner + "</a>"
        : '<div class="sp-card">' + inner + "</div>";
    }).join("");
    return '<section class="sp-section"' + (s.id ? ' id="' + esc(s.id) + '"' : "") + '><div class="sp-wrap">' +
      (s.title ? "<h2>" + rich(t, s.title) + "</h2>" : "") +
      (s.intro ? '<p class="sp-intro">' + rich(t, s.intro) + "</p>" : "") +
      '<div class="sp-grid">' + items + "</div></div></section>";
  },
  steps(t, s) {
    const items = s.items.map((c) => '<li><h3>' + rich(t, c.title) + "</h3><p>" + rich(t, c.body) + "</p></li>").join("");
    return '<section class="sp-section"><div class="sp-wrap"><h2>' + rich(t, s.title) + "</h2>" +
      (s.intro ? '<p class="sp-intro">' + rich(t, s.intro) + "</p>" : "") +
      '<ol class="sp-steps">' + items + "</ol></div></section>";
  },
  receipt(t, s) {
    const rows = s.rows.map(([k, v]) => "<div><dt>" + rich(t, k) + "</dt><dd>" + rich(t, v) + "</dd></div>").join("");
    const inB = bytesOf(t, "receipt.in");
    const outB = bytesOf(t, "receipt.out");
    const w = Math.max(1, Math.round((outB / inB) * 1000) / 10);
    const bars = '<div class="sp-bars" aria-hidden="true">' +
      '<div class="sp-bar"><span class="sp-bar-label">' + esc(plain(t, t.ui.receipt.before)) + '</span><span class="sp-bar-fill" style="width:100%"></span></div>' +
      '<div class="sp-bar"><span class="sp-bar-label">' + esc(plain(t, t.ui.receipt.after)) + '</span><span class="sp-bar-fill sp-bar-gold" style="width:' + w + '%"></span></div>' +
      '<p class="sp-bar-note">' + esc(plain(t, t.ui.receipt.scale)) + "</p></div>";
    return '<section class="sp-section"><div class="sp-wrap"><div class="sp-receipt"><div><h2>' + rich(t, s.title) + "</h2>" +
      '<p class="sp-intro">' + rich(t, s.intro) + "</p><dl>" + rows + "</dl>" + (s.link ? actions(t, [s.link]) : "") + "</div>" + bars + "</div></div></section>";
  },
  prose(t, s) {
    const paras = (s.paragraphs || []).map((p) => "<p>" + rich(t, p) + "</p>").join("");
    const code = s.code ? '<pre class="sp-code"><code>' + esc(subst(t, s.code)) + "</code></pre>" : "";
    return '<section class="sp-section"' + (s.id ? ' id="' + esc(s.id) + '"' : "") + '><div class="sp-wrap sp-prose"><h2>' + rich(t, s.title) + "</h2>" + paras + code + "</div></section>";
  },
  notice(t, s) {
    return '<section class="sp-section"><div class="sp-wrap"><aside class="sp-notice"><h2>' + rich(t, s.title) + "</h2><p>" + rich(t, s.text) + "</p></aside></div></section>";
  },
  cta(t, s) {
    return '<section class="sp-section"' + (s.id ? ' id="' + esc(s.id) + '"' : "") + '>' + '<div class="sp-wrap"><div class="sp-cta"><h2>' + rich(t, s.title) + "</h2><p>" + rich(t, s.body) + "</p>" + actions(t, s.actions) + "</div></div></section>";
  },
  faq(t, s) {
    const items = s.items.map((q) => "<details><summary>" + rich(t, q.q) + "</summary><p>" + rich(t, q.a) + "</p></details>").join("");
    return '<section class="sp-section"><div class="sp-wrap sp-prose"><h2>' + rich(t, s.title) + '</h2><div class="sp-faq">' + items + "</div></div></section>";
  },
  price(t, s) {
    const items = s.items.map((p) => '<div class="sp-price' + (p.featured ? " sp-price-featured" : "") + '">' +
      (p.featured ? '<p class="sp-badge">' + esc(plain(t, t.ui.price_badge)) + "</p>" : "") +
      "<h2>" + rich(t, p.name) + '</h2><p class="sp-price-amount">' + rich(t, p.price) + "</p><p>" + rich(t, p.body) + "</p>" + actions(t, p.actions) + "</div>").join("");
    return '<section class="sp-section"><div class="sp-wrap"><div class="sp-prices">' + items + "</div></div></section>";
  },
  projects(t) {
    const st = t.ui.store || {};
    const items = t.projects.map((p) => {
      const live = p.suspended
        ? '<p class="sp-store-live">' + esc(p.suspended) + '</p>'
        : p.href
        ? '<p class="sp-store-live"><a href="' + esc(p.href) + '"' + linkAttrs(p.href) + '>' + esc(plain(t, st.live || '')) + '</a></p>'
        : '<p class="sp-store-live">' + esc(plain(t, st.no_page || '')) + '</p>';
      const get = !p.suspended && st.get_text ? '<p class="sp-store-get"><strong>' + esc(plain(t, st.get || '')) + '</strong> ' + rich(t, st.get_text) + '</p>' : '';
      return '<div class="sp-card sp-card-plain sp-store-card"><h3>' + esc(p.name) + '</h3><p>' + esc(p.line) + '</p>' + live + get + '</div>';
    }).join('');
    return '<section class="sp-section"><div class="sp-wrap"><div class="sp-grid">' + items + '</div></div></section>';
  },
  sources(t) {
    const kinds = t.ui.sources.kinds;
    const proofCell = (p) => {
      const kind = '<span class="sp-proof-kind">' + esc(kinds[p.type] || p.type) + "</span> ";
      if (p.type === "url") return kind + '<a href="' + esc(p.url) + '" rel="noopener">' + esc(p.url) + "</a>";
      if (p.type === "repo-file" || p.type === "repo-json") {
        const url = t.meta.repo + "/blob/main/" + p.path;
        return kind + '<a href="' + esc(url) + '" rel="noopener"><code>' + esc(p.path) + "</code></a>" + (p.pointer ? " <code>" + esc(p.pointer) + "</code>" : "");
      }
      if (p.type === "derived") return kind + "<code>" + esc(p.from) + "</code>";
      if (p.type === "command") return kind + "<code>" + esc(p.run) + "</code>";
      if (p.type === "owner") return kind + "<span>" + esc(p.said) + "</span> <span>" + esc(p.by) + "</span> <span>" + esc(p.on) + "</span>";
      return kind;
    };
    const rows = Object.entries(t.facts).filter(([, f]) => f.published !== false).map(([id, f]) =>
      "<tr><td><code>" + esc(id) + "</code></td><td>" + esc(f.value) + "</td><td>" + f.proof.map(proofCell).join("<br>") + "</td></tr>").join("");
    const prow = t.projects.map((p) =>
      "<tr><td><code>" + esc(p.id) + "</code></td><td>" + esc(p.name) + "</td><td>" + p.proof.map(proofCell).join("<br>") + "</td></tr>").join("");
    return '<section class="sp-section"><div class="sp-wrap"><p class="sp-intro">' + esc(plain(t, t.ui.sources.note)) +
      ' <a href="/content/truth.json">' + esc(plain(t, t.ui.sources.file)) + "</a></p>" +
      '<div class="sp-table-wrap"><table class="sp-table"><thead><tr><th>' + esc(t.ui.sources.fact) + "</th><th>" + esc(t.ui.sources.value) + "</th><th>" + esc(t.ui.sources.proof) +
      "</th></tr></thead><tbody>" + rows + prow + "</tbody></table></div></div></section>";
  },
  chat(t) {
    const c = t.ui.chat;
    const url = subst(t, "{{guide.url}}");
    const backup = subst(t, "{{guide.backup_url}}");
    return '<section class="sp-section"><div class="sp-wrap"><div class="sp-chat-embed">' +
      '<iframe class="sp-guide-frame" title="' + esc(plain(t, c.frame_title)) + '" src="' + esc(url) + '" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
      '<p class="sp-chat-links"><a href="' + esc(url) + '" rel="noopener" target="_blank">' + esc(plain(t, c.open)) + '</a> <a href="' + esc(backup) + '" rel="noopener" target="_blank">' + esc(plain(t, c.backup)) + "</a></p>" +
      "</div></div></section>";
  },
  box(t) {
    const b = t.ui.box;
    const copy = {};
    for (const [k, v] of Object.entries(b)) copy[k] = plain(t, v);
    return '<section class="sp-section"><div class="sp-wrap"><div class="sp-try">' +
      '<button type="button" class="sp-btn" id="sp-try-start">' + esc(copy.start) + "</button>" +
      '<div id="sp-try-status" class="sp-try-status" role="status" aria-live="polite" hidden></div>' +
      '<script type="application/json" id="sp-try-copy">' + JSON.stringify(copy).replace(/</g, "\\u003c") + "<\/script>" +
      "</div></div></section>";
  },
  legal(t, s) {
    const out = s.blocks.map((b) => {
      if (b.h2) return "<h2>" + rich(t, b.h2) + "</h2>";
      if (b.p) return "<p>" + rich(t, b.p) + "</p>";
      if (b.ul) return "<ul>" + b.ul.map((li) => "<li>" + rich(t, li) + "</li>").join("") + "</ul>";
      return "";
    }).join("");
    return '<section class="sp-section"><div class="sp-wrap sp-prose sp-legal">' + out + "</div></section>";
  },
};

export function headerHtml(t, active = "", links = t.ui.nav) {
  const nav = links.map((n) => '<a href="' + esc(n.href) + '"' + (n.id === active ? ' aria-current="page"' : "") + ">" + esc(plain(t, n.label)) + "</a>").join("");
  return '<a class="sp-skip" href="#main">' + esc(plain(t, t.ui.skip)) + "</a>" +
    '<header class="sp-header" id="sp-header"><div class="sp-wrap sp-header-row">' +
    '<a class="sp-brand" href="/" aria-label="' + esc(plain(t, t.ui.home_label)) + '"><img src="/assets/brand/sp-icon-48.png" width="36" height="36" alt=""><span>' + esc(plain(t, t.ui.brand)) + "</span></a>" +
    '<button type="button" class="sp-menu-toggle" aria-expanded="false" aria-controls="sp-nav">' + esc(plain(t, t.ui.menu)) + "</button>" +
    '<nav class="sp-nav" id="sp-nav" aria-label="' + esc(plain(t, t.ui.nav_label)) + '">' + nav +
    '<span class="sp-nav-actions"><a class="sp-btn sp-btn-ghost sp-btn-sm" href="/explore/slid-llm/" data-guide>' + esc(plain(t, t.ui.guide_button)) + '</a><a class="sp-btn sp-btn-sm" href="/box">' + esc(plain(t, t.ui.try_button)) + "</a></span>" +
    "</nav></div></header>";
}

export function dialogHtml(t) {
  const c = t.ui.chat;
  const url = subst(t, "{{guide.url}}");
  const backup = subst(t, "{{guide.backup_url}}");
  return '<dialog class="sp-dialog" id="sp-guide" aria-labelledby="sp-guide-title">' +
    '<div class="sp-dialog-head"><h2 id="sp-guide-title">' + esc(plain(t, c.title)) + '</h2><form method="dialog"><button type="submit" class="sp-dialog-close">' + esc(plain(t, t.ui.close)) + "</button></form></div>" +
    '<p class="sp-dialog-intro">' + esc(plain(t, c.intro)) + "</p>" +
    '<iframe class="sp-guide-frame" title="' + esc(plain(t, c.frame_title)) + '" data-src="' + esc(url) + '" referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
    '<p class="sp-chat-links"><a href="' + esc(url) + '" rel="noopener" target="_blank">' + esc(plain(t, c.open)) + '</a> <a href="' + esc(backup) + '" rel="noopener" target="_blank">' + esc(plain(t, c.backup)) + "</a></p>" +
    "</dialog>";
}

export function footerHtml(t) {
  const groups = t.ui.footer.groups.map((g) => '<div><h2>' + esc(plain(t, g.title)) + "</h2><ul>" +
    g.links.map(([label, href]) => '<li><a href="' + esc(href) + '">' + esc(plain(t, label)) + "</a></li>").join("") + "</ul></div>").join("");
  const email = subst(t, "{{contact.email}}");
  return '<footer class="sp-footer"><div class="sp-wrap"><div class="sp-footer-grid"><div class="sp-footer-brand">' +
    '<img src="/assets/brand/sp-logo-120.png" width="120" height="105" alt="' + esc(plain(t, t.ui.brand)) + '">' +
    "<p>" + esc(plain(t, t.ui.footer.tagline)) + '</p><p><a href="mailto:' + esc(email) + '">' + esc(email) + "</a></p></div>" + groups + "</div>" +
    '<p class="sp-footer-note"><a href="/sources">' + esc(plain(t, t.ui.footer.honesty)) + "</a></p>" +
    (t.ui.footer.social_hashtag ? '<p class="sp-footer-social"><a href="' + esc(subst(t, "{{contact.x_url}}")).trim() + '" rel="noopener">' + esc(plain(t, t.ui.footer.social_hashtag)) + '</a> <a href="' + esc(subst(t, "{{contact.x_url}}")) + '" rel="noopener">' + esc(plain(t, t.ui.footer.social_handle)) + "</a></p>" : "") +
    "</div></footer>";
}

export const SHELL_ASSETS = '<link rel="stylesheet" href="/assets/sp-site.css?v=' + ASSET_V + '"><script defer src="/assets/sp-site.js?v=' + ASSET_V + '"><\/script>';

function jsonLd(t, page) {
  const site = subst(t, "{{site.url}}");
  const url = site + (page.path === "/" ? "/" : page.path);
  const graph = [
    { "@type": "Organization", "@id": site + "/#org", name: subst(t, "{{lab.name}}"), url: site + "/", email: subst(t, "{{contact.email}}"), logo: site + "/assets/brand/sp-logo-240.png" },
    { "@type": "WebPage", "@id": url, url, name: plain(t, page.title), description: plain(t, page.description), isPartOf: { "@type": "WebSite", name: subst(t, "{{lab.name}}"), url: site + "/" } },
  ];
  for (const o of t.offers || []) {
    if (!o.pages.includes(page.id)) continue;
    // Offer prices come only from a repo-json proof with a number; a price
    // without one is left out here and flagged by scripts/check-truth.mjs.
    const offers = o.prices.flatMap((id) => {
      const proof = (t.facts[id]?.proof || []).find((p) => p.type === "repo-json" && typeof p.equals === "number");
      if (!proof) return [];
      return [{ "@type": "Offer", price: String(proof.equals), priceCurrency: "USD", url: url, description: plain(t, "{{" + id + "}}") }];
    });
    if (!offers.length) continue;
    graph.push({ "@type": "Product", name: plain(t, o.name), ...(o.sku ? { sku: o.sku } : {}), description: plain(t, o.description), brand: { "@id": site + "/#org" }, offers });
  }
  const faq = page.sections.find((s) => s.type === "faq");
  if (faq) graph.push({ "@type": "FAQPage", mainEntity: faq.items.map((q) => ({ "@type": "Question", name: plain(t, q.q), acceptedAnswer: { "@type": "Answer", text: plain(t, q.a) } })) });
  return '<script type="application/ld+json">' + JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") + "<\/script>";
}

export function renderPage(t, page) {
  const site = subst(t, "{{site.url}}");
  const url = site + (page.path === "/" ? "/" : page.path);
  const title = plain(t, page.title);
  const desc = plain(t, page.description);
  const body = page.sections.map((s) => {
    const fn = SECTION[s.type];
    if (!fn) throw new Error("unknown section type " + s.type + " on " + page.path);
    return fn(t, s);
  }).join("\n");
  const extra = page.sections.some((s) => s.type === "box") ? '<script defer src="/assets/sp-box.js?v=' + ASSET_V + '"><\/script>' : "";
  return "<!doctype html>\n" +
    '<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    BUILD_MARK + "\n" + (page.id === "home" ? '<meta name="business-profile-verification" content="b-GLbbwaSl6Etw02xOFSSrNLHPrwkbl19l4htJdr6iI">\n' : "") +
    "<title>" + esc(title) + "</title>\n" +
    '<meta name="description" content="' + esc(desc) + '">\n' +
    '<link rel="canonical" href="' + esc(url) + '"/>\n' +
    '<meta property="og:type" content="website">\n<meta property="og:site_name" content="' + esc(subst(t, "{{lab.name}}")) + '">\n' +
    '<meta property="og:title" content="' + esc(title) + '">\n<meta property="og:description" content="' + esc(desc) + '">\n' +
    '<meta property="og:url" content="' + esc(url) + '">\n<meta property="og:image" content="' + esc(site) + '/assets/brand/sp-og.png">\n' +
    '<meta name="twitter:card" content="summary_large_image">\n<meta name="theme-color" content="#111013">\n' +
    '<link rel="icon" href="/assets/brand/favicon.ico" sizes="any">\n<link rel="apple-touch-icon" href="/assets/brand/sp-icon-180.png">\n' +
    '<link rel="preload" href="/assets/fonts/plex/ibm-plex-sans-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>\n' +
    SHELL_ASSETS + "\n" + (page.id === "home" || page.links ? '<link rel="stylesheet" href="/assets/divisions.css">' : '') +
    extra + "\n" + jsonLd(t, page) + "\n</head>\n" +
    '<body class="sp-body sp-page-' + esc(page.id) + '">\n' + (page.id === "home" ? "" : headerHtml(t, page.nav, page.links)) + '\n<main id="main">\n' + body + "\n</main>\n" + footerHtml(t) + "\n" + dialogHtml(t) + "\n</body>\n</html>\n";
}

function pageUrl(t, p) {
  return subst(t, "{{site.url}}") + (p.path === "/" ? "/" : p.path);
}

function absHref(t, href) {
  return href.startsWith("/") ? subst(t, "{{site.url}}") + href : href;
}

export function renderLlms(t, full = false) {
  const d = t.ui.discovery;
  const P = (s) => plain(t, s);
  const L = [];
  const home = t.pages.find((p) => p.id === "home");
  L.push("# " + P("{{lab.name}}"), "", "> " + P(home.description), "", P(d.built_from), P(d.contact), P(d.guide), "", "## " + P(d.pages));
  for (const p of t.pages) L.push("- [" + P(p.title) + "](" + pageUrl(t, p) + "): " + P(p.description));
  L.push("", "## " + P(d.facts));
  for (const [id, f] of Object.entries(t.facts)) {
    if (f.published === false) continue;
    const p = (f.proof && f.proof[0]) || {};
    const where = p.type === "owner" ? "confirmed by " + p.by + " on " + p.on : p.type === "url" ? p.url : p.type === "derived" ? P(d.from) + " " + p.from : (p.path ? t.meta.repo + "/blob/main/" + p.path : "");
    L.push("- " + id + ": " + f.value + " (" + P(d.proof) + ": " + where + ")");
  }
  L.push("", "## " + P(d.projects));
  for (const p of t.projects) L.push("- " + p.name + ": " + p.line + (p.href ? " " + absHref(t, p.href) : "") + (t.ui.store && t.ui.store.get_text ? " " + P(t.ui.store.get_text) : ""));
  L.push("", "## " + P(d.payments), P("{{payments.locked_line}}"));
  if (full) {
    L.push("", "## " + P(d.page_text));
    for (const p of t.pages) {
      L.push("", "### " + P(p.title) + " (" + pageUrl(t, p) + ")");
      for (const s of p.sections) for (const line of sectionText(t, s)) L.push(line);
    }
  }
  return L.join("\n") + "\n";
}

function sectionText(t, s) {
  const out = [];
  const add = (x) => { if (x) out.push(plain(t, x)); };
  add(s.kicker); add(s.title); add(s.lede); add(s.intro); add(s.text); add(s.body);
  if (s.type === "entrance") {
    if (s.engine) { add(s.engine.kicker); add(s.engine.title); add(s.engine.lede); add(s.engine.research); }
    add(s.name); add(s.company);
  }
  for (const p of s.paragraphs || []) add(p);
  if (s.code) add(s.code);
  for (const i of s.items || []) { add(i.title); add(i.name); add(i.price); add(i.body); add(i.q); add(i.a); }
  for (const r of s.rows || []) { add(r[0]); add(r[1]); }
  for (const b of s.blocks || []) { add(b.h2); add(b.p); for (const li of b.ul || []) add(li); }
  if (s.type === "projects") for (const p of t.projects) out.push(p.name + ": " + p.line);
  return out;
}

export function renderAgents(t) {
  const d = t.ui.discovery;
  const P = (s) => plain(t, s);
  const L = ["# " + P(d.agents_title), "# " + P(d.built_from), "", P(d.site), P(d.sources), P(d.full), P(d.discovery), P(d.guide), P(d.contact), "", "## " + P(d.products)];
  for (const id of ["mosaic", "telemetry", "inference", "cuni", "store", "pricing"]) {
    const p = t.pages.find((x) => x.id === id);
    L.push("- " + P(p.title) + ": " + pageUrl(t, p) + " - " + P(p.description));
  }
  L.push("- " + P(d.free_try), "", "## " + P(d.payments), P("{{payments.locked_line}}"));
  return L.join("\n") + "\n";
}

export function renderAi(t) {
  const d = t.ui.discovery;
  return ["# " + plain(t, "{{lab.name}}"), "# " + plain(t, d.built_from), plain(t, d.ai_line), plain(t, d.contact)].join("\n") + "\n";
}

export function renderHumans(t) {
  const d = t.ui.discovery;
  return ["/* " + plain(t, d.team) + " */", plain(t, "{{lab.founder}}"), plain(t, d.contact), plain(t, d.from_place), "", "/* " + plain(t, d.site_label) + " */", plain(t, d.built_from)].join("\n") + "\n";
}

export function renderRobots(t) {
  const L = ["# " + plain(t, t.ui.discovery.robots_title), "User-agent: *", "Allow: /"];
  for (const x of t.robots.disallow) L.push("Disallow: " + x);
  L.push("", "Sitemap: " + subst(t, "{{site.url}}") + "/sitemap.xml");
  for (const e of t.robots.extra) L.push(e);
  return L.join("\n") + "\n";
}

export function sitemapPaths(t) {
  const paths = t.pages.map((p) => p.path);
  for (const f of t.kept.sitemap) paths.push("/" + f.replace(/index\.html$/, "").replace(/\.html$/, ""));
  return [...new Set(paths)];
}

export function renderSitemap(t) {
  const site = subst(t, "{{site.url}}");
  const urls = sitemapPaths(t).map((p) => "  <url><loc>" + site + (p === "/" ? "/" : p) + "</loc><lastmod>" + t.meta.updated + "</lastmod></url>");
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join("\n") + "\n</urlset>\n";
}

export function renderShellModule(t) {
  return "// Generated by docs/site/scripts/build-site.mjs from content/truth.json. Do not edit.\n" +
    "export const BUILD_MARK = " + JSON.stringify(BUILD_MARK) + ";\n" +
    "export const header = " + JSON.stringify(headerHtml(t)) + ";\n" +
    "export const dialog = " + JSON.stringify(dialogHtml(t)) + ";\n" +
    "export const footer = " + JSON.stringify(footerHtml(t)) + ";\n" +
    "export const assets = " + JSON.stringify(SHELL_ASSETS) + ";\n";
}

export function renderRedirects(t) {
  return JSON.stringify({ ...t.redirects, ...t.gone_updates }, null, 2) + "\n";
}

/** Every output file, keyed by path relative to docs/site. */
export function buildAll(t = loadTruth()) {
  const out = {};
  for (const p of t.pages) out[p.file] = renderPage(t, p);
  out["llms.txt"] = renderLlms(t);
  out["llms-full.txt"] = renderLlms(t, true);
  out["agents.txt"] = renderAgents(t);
  out[".well-known/agents.txt"] = renderAgents(t);
  out["ai.txt"] = renderAi(t);
  out["humans.txt"] = renderHumans(t);
  out["robots.txt"] = renderRobots(t);
  out["sitemap.xml"] = renderSitemap(t);
  out["lib/site-shell.mjs"] = renderShellModule(t);
  out["lib/site-redirects.json"] = renderRedirects(t);
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const check = process.argv.includes("--check");
  const out = buildAll();
  const stale = [];
  for (const [rel, body] of Object.entries(out)) {
    const file = join(SITE, rel);
    const cur = existsSync(file) ? readFileSync(file, "utf8") : null;
    if (cur === body) continue;
    if (check) { stale.push(rel); continue; }
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, body);
    console.log("wrote " + rel);
  }
  if (check && stale.length) {
    console.error("Stale built files (run node docs/site/scripts/build-site.mjs): " + stale.join(", "));
    process.exit(1);
  }
  if (check) console.log("built files are up to date (" + Object.keys(out).length + ")");
}
