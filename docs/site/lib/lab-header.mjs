import { readFileSync } from "node:fs";
import { extname } from "node:path";

const destinations = [
  ["/pquec", "PqueC"],
  ["/pcc", "PCC: Mosaic"],
  ["https://spl-arn.fly.dev/", "Agent Rider Network"],
  ["/persist", "PSi"],
  ["/explore/slid-llm/", "Slid-llm/FAQ chatbox"],
];
export const header = `<header id="lab-mast">
  <a class="lab-home" href="https://www.slidphilabs.com/"><img src="/assets/brand/sp-logo-240.png" width="87" height="76" alt="Slid Phi Labs home"></a>
  <nav aria-label="Lab navigation">${destinations.map(([url, label], i) =>
    `<a href="${url}"${i === destinations.length - 1 ? " data-lab-chat" : ""}>${label}</a>`).join("\n")}</nav>
</header>`;
const faq = `<dialog id="lab-faq" aria-labelledby="lab-faq-title">
  <form method="dialog" class="faq-close"><button type="submit" aria-label="Close FAQ">Close</button></form>
  <h2 id="lab-faq-title">Slid-LLM / FAQ</h2>
  <iframe title="Slid-LLM chatbox" data-chat-src="https://spl-slid-llm-well.fly.dev/#prompt" referrerpolicy="strict-origin-when-cross-origin"></iframe>
  <p><a href="https://spl-slid-llm-well.fly.dev/#prompt" target="_blank" rel="noopener">Open chat in its own window</a></p>
  <details><summary>Which account do I use?</summary><p>Use your Agent Rider Network account to access the private chat.</p></details>
  <details><summary>What does a token cost?</summary><p>One lab token is worth $0.01.</p></details>
  <p><a href="/explore/slid-llm/#help-title">All Slid-LLM FAQs</a></p>
</dialog>`;
const assets = '<link rel="stylesheet" href="/assets/lab-nav.css"><script defer src="/assets/lab-nav.js"></script>';

export function renderLabPage(html) {
  if (!/<body\b/i.test(html) || !/<\/head>/i.test(html) || /<meta\b[^>]*http-equiv=["']refresh/i.test(html)) return html;
  const landing = /<header class="mast">[\s\S]*?<\/header>/i;
  const branded = landing.test(html)
    ? html.replace(landing, () => header)
    : html.replace(/<body\b[^>]*>/i, tag => tag + "\n" + header);
  return branded.replace(/<\/head>/i, assets + "</head>").replace(/<\/body>/i, faq + "\n</body>");
}

export function readSiteFile(file) {
  const data = readFileSync(file);
  return extname(file).toLowerCase() === ".html" ? Buffer.from(renderLabPage(data.toString("utf8"))) : data;
}
