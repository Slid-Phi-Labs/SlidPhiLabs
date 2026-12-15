// Shared site behaviour: mobile menu and the product guide dialog.
(() => {
  const GUIDE_URL = "https://spl-slid-llm-well.fly.dev/";
  document.documentElement.classList.add("js");
  const header = document.getElementById("sp-header");
  const toggle = header && header.querySelector(".sp-menu-toggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const open = !header.classList.contains("sp-open");
      header.classList.toggle("sp-open", open);
      toggle.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && header.classList.contains("sp-open")) {
        header.classList.remove("sp-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }
  const dialog = document.getElementById("sp-guide");
  if (!dialog || typeof dialog.showModal !== "function") return;
  const onGuidePage = location.pathname.replace(/\/$/, "") === "/explore/slid-llm";
  document.addEventListener("click", (e) => {
    const link = e.target.closest && e.target.closest("[data-guide]");
    if (!link || onGuidePage) return;
    e.preventDefault();
    const frame = dialog.querySelector("iframe[data-src]");
    // Only ever load the open guide; the frame's data-src just has to agree.
    if (frame && !frame.getAttribute("src") && frame.getAttribute("data-src") === GUIDE_URL) frame.src = GUIDE_URL;
    if (header) { header.classList.remove("sp-open"); if (toggle) toggle.setAttribute("aria-expanded", "false"); }
    dialog.showModal();
  });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
})();
