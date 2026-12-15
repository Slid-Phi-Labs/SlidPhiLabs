import { readFileSync } from "node:fs";
import { extname } from "node:path";

const destinations = [
  { url: "/pquec", label: "PqueC", links: [
    ["/pquec", "The PqueC project", "Read the post-quantum partnership brief."],
    ["/sentinel", "Sentinel Gate", "PqueC protection for a blue team."],
    ["/contact", "Talk to the lab", "Discuss a validation or integration pilot."],
  ] },
  { url: "/pcc", label: "PCC: Mosaic", links: [
    ["/pcc", "PCC: Mosaic", "Compress a file and recover its original bytes."],
    ["/pcc/mosaic", "How it works", "Three steps, a real before and after, and the prices."],
    ["/pcc#diner-check", "Inspect a receipt", "See the evidence from a compression run."],
    ["/explore/trustream/", "TRUSTREAM", "Compress a log as it grows. Included with PCC: Mosaic."],
  ] },
  { url: "https://spl-arn.fly.dev/", label: "Agent Rider Network", links: [
    ["/explore/arn/", "Agent Rider Network", "See how mandates, spending limits and receipts fit together."],
    ["https://spl-arn.fly.dev/", "Open the workspace", "Sign in to work with your agents."],
    ["/explore/hq/", "AgentHQ", "Follow the work while it runs."],
  ] },
  { url: "/persist", label: "PSi", links: [
    ["/persist", "PSi", "Trace what agents did and what each task cost."],
    ["/pricing", "Plans and pricing", "Compare seats, meters and lab tokens."],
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
  <details><summary>Which account do I use?</summary><p>Use your Agent Rider Network account to access the private chat.</p></details>
  <details><summary>What does a token cost?</summary><p>The base rate is 100 tokens per dollar. From $20 to $60, each step adds 5 percent: 2,100, 3,300, 4,600, 6,000, then 7,500 tokens. The ladder is on the pricing page.</p></details>
  <p><a href="/explore/slid-llm/#help-title">All Slid-LLM FAQs</a></p>
</dialog>`;
const assets = '<link rel="stylesheet" href="/assets/lab-nav.css?v=editorial-5"><script defer src="/assets/lab-nav.js?v=editorial-5"></script>';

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
