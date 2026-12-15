import { readFileSync } from "node:fs";
import { extname } from "node:path";

const destinations = [
  { url: "/pcc", label: "PCC: Mosaic", links: [
    ["/pcc", "PCC: Mosaic", "Lossless compression. Every byte comes back."],
    ["/pcc/mosaic", "How it works", "Three steps, a real before and after, and the prices."],
    ["/trustream", "TRUSTREAM", "Compress a log as it grows. Included with PCC: Mosaic."],
    ["/pulsar", "pulsar", "The free, open-source compressor."],
    ["/box", "Try it for 24 hours", "Start a one-day try in your browser."],
  ] },
  { url: "/telemetry", label: "Telemetry", links: [
    ["/telemetry", "Logs, metrics and events", "What we are building it for, and how to test your own data."],
    ["/persist", "PSi", "Trace what AI agents did and what each task cost."],
    ["/mcp-service", "MCP connector", "Use the lab's tools from Claude, Cursor or VS Code."],
    ["/contact", "Send us a sample", "Test PCC: Mosaic on your own logs."],
  ] },
  { url: "/cuni", label: "CuNi", links: [
    ["/cuni", "CuNi", "Write the rules once. Every language gives the same answer, or refuses."],
    ["/cuni-studio", "CuNi Studio", "Try CuNi free in your browser."],
    ["/chamber", "Chamber", "Seal a JSON secret with two keys."],
  ] },
  { url: "/pricing", label: "Pricing", links: [
    ["/pricing", "Plans and pricing", "Every price in one place."],
    ["/docs", "Docs", "Install, connect and check your results."],
    ["/projects", "Other lab projects", "Earlier products that are still online."],
    ["/about", "About the lab", "Who we are and how to reach us."],
  ] },
  { url: "/explore/slid-llm/", label: "Slid-llm/FAQ chatbox", chat: true },
];

function navItem({ url, label, chat, links }, i) {
  const link = `<a class="lab-destination" href="${url}"${chat ? " data-lab-chat" : ""}>${label}</a>`;
  if (chat) return `<div class="lab-section lab-chat-item">${link}</div>`;
  const id = `lab-links-${i}`;
  const panel = links.map(([href, name, description]) =>
    `<a href="${href}"><strong>${name}</strong><small>${description}</small></a>`).join("");
  return `<div class="lab-section">${link}<button type="button" hidden class="lab-toggle" aria-label="More about ${label}" aria-controls="${id}" aria-expanded="false"><i aria-hidden="true"></i></button><div hidden class="lab-panel" id="${id}">${panel}</div></div>`;
}

export const header = `<header id="lab-mast">
  <a class="lab-home" href="https://www.slidphilabs.com/"><img src="/assets/brand/sp-logo-240.png" width="87" height="76" alt="Slid Phi Labs home"></a>
  <button hidden type="button" id="lab-mobile-toggle" aria-expanded="false" aria-controls="lab-primary">Menu</button>
  <nav id="lab-primary" aria-label="Lab navigation">${destinations.map(navItem).join("\n")}</nav>
</header><div id="lab-watermark" aria-hidden="true"></div><div id="lab-frame" aria-hidden="true"></div>`;
const faq = `<dialog id="lab-faq" aria-labelledby="lab-faq-title">
  <form method="dialog" class="faq-close"><button type="submit" aria-label="Close FAQ">Close</button></form>
  <h2 id="lab-faq-title">Slid-llm/FAQ chatbox</h2>
  <iframe title="Slid-LLM chatbox" data-chat-src="https://spl-slid-llm-well.fly.dev/#prompt" referrerpolicy="strict-origin-when-cross-origin"></iframe>
  <p><a href="https://spl-slid-llm-well.fly.dev/#prompt" target="_blank" rel="noopener">Open chat in its own window</a></p>
  <details><summary>Do I need an account?</summary><p>No. The chatbox is a free product guide anyone can ask, with no sign-in.</p></details>
  <details><summary>What can I ask it?</summary><p>Anything about PCC: Mosaic, telemetry, CuNi, Chamber or pricing. If it doesn't know, it should say so.</p></details>
  <p><a href="/explore/slid-llm/#help-title">All Slid-LLM FAQs</a></p>
</dialog>`;
const assets = '<link rel="stylesheet" href="/assets/lab-nav.css?v=editorial-5"><script defer src="/assets/lab-nav.js?v=editorial-5"></script>';

// Old page-level headers that the shared lab header replaces.
const legacyHeader = /<header\b[^>]*class="(?:mast|site-nav|pf-top|site-header|spl-header)"[^>]*>[\s\S]*?<\/header>/i;
// Stylesheets and scripts that drew those old headers.
const legacyAsset = /\s*<link\b[^>]*href="\/assets\/(?:site-header|brand-header)\.css[^"]*"[^>]*>|\s*<script\b[^>]*src="\/assets\/site-header\.js[^"]*"[^>]*><\/script>/gi;
const shellCss = '<link rel="stylesheet" href="/assets/chrome.css?v=55">';
const shellJs = '<script src="/assets/chrome.js?v=55" defer><\/script>';
const shellTheme = '<link rel="stylesheet" href="/assets/site-shell.css?v=1">';

/** Puts every public page in the same shell: one header, one footer, one theme. */
export function renderLabPage(html) {
  if (!/<body\b/i.test(html) || !/<\/head>/i.test(html) || /<meta\b[^>]*http-equiv=["']refresh/i.test(html)) return html;
  if (/<body\b[^>]*data-lab-shell="none"/i.test(html)) return html;
  // Repeat until nothing changes, so a tag can't be rebuilt from the pieces left behind.
  let page = html;
  for (let before = ""; before !== page;) { before = page; page = page.replace(legacyAsset, ""); }
  const landing = /<header class="mast">[\s\S]*?<\/header>/i;
  if (landing.test(page)) page = page.replace(landing, () => header);
  else if (legacyHeader.test(page)) page = page.replace(legacyHeader, () => header);
  else page = page.replace(/<body\b[^>]*>/i, tag => tag + "\n" + header);
  // An old page footer after the main content gives way to the shared footer.
  const mainEnd = page.search(/<\/main>/i);
  if (mainEnd >= 0) {
    const tail = page.slice(mainEnd).replace(/<footer\b(?![^>]*class="[^"]*(?:spl-footer|terminal))[^>]*>[\s\S]*?<\/footer>/gi, "");
    page = page.slice(0, mainEnd) + tail;
  }
  page = page.replace(/(<body\b[^>]*?)\s+data-agentic-landing(?:="[^"]*")?/i, "$1");
  // A page hero that sat above the main content moves inside it, so every page has one content panel.
  page = page.replace(/(<header class="hero">[\s\S]*?<\/header>)\s*(<main\b[^>]*>)/i, (all, hero, main) => main + "\n" + hero);
  // A page with no main content element gets one, between the shared header and footer.
  if (!/<main\b/i.test(page)) {
    const start = page.indexOf('<div id="lab-frame" aria-hidden="true"></div>');
    if (start >= 0) {
      const from = start + '<div id="lab-frame" aria-hidden="true"></div>'.length;
      const rest = page.slice(from);
      const stop = rest.search(/<footer\b|<\/body>/i);
      page = page.slice(0, from) + '\n<main class="spl-page" id="main">' + rest.slice(0, stop) + "</main>\n" + rest.slice(stop);
    }
  }
  let headAssets = "";
  if (!/\/assets\/chrome\.css/.test(page)) headAssets += shellCss;
  headAssets += assets + shellTheme;
  if (!/\/assets\/chrome\.js/.test(page)) headAssets += shellJs;
  return page.replace(/<\/head>/i, headAssets + "</head>").replace(/<\/body>/i, faq + "\n</body>");
}

export function readSiteFile(file) {
  const data = readFileSync(file);
  return extname(file).toLowerCase() === ".html" ? Buffer.from(renderLabPage(data.toString("utf8"))) : data;
}
