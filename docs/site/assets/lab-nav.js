const chatLink = document.querySelector("#lab-mast [data-lab-chat]");
const dialog = document.getElementById("lab-faq");
if (chatLink && typeof dialog?.showModal === "function") {
  chatLink.setAttribute("aria-haspopup", "dialog");
  function openChat() {
    const frame = dialog.querySelector("[data-chat-src]");
    if (frame && !frame.hasAttribute("src")) frame.src = frame.dataset.chatSrc;
    dialog.showModal();
  }
  chatLink.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    openChat();
  });
  if (new URLSearchParams(location.search).get("chat") === "1") openChat();
  dialog.addEventListener("close", () => {
    const trigger = chatLink.getClientRects().length ? chatLink : document.getElementById("lab-mobile-toggle");
    trigger?.focus();
  });
}

const mast = document.getElementById("lab-mast");
if (mast) {
  const mobile = matchMedia("(max-width: 58rem)");
  const mobileButton = mast.querySelector("#lab-mobile-toggle");
  const nav = mast.querySelector("#lab-primary");
  const toggles = [...nav.querySelectorAll(".lab-toggle")];
  let active = null;

  function expand(button, open) {
    button.setAttribute("aria-expanded", String(open));
    document.getElementById(button.getAttribute("aria-controls")).hidden = !open;
  }
  function closePanel() {
    if (active) expand(active, false);
    active = null;
  }
  function setMobile(open) {
    closePanel();
    mobileButton.setAttribute("aria-expanded", String(open));
    nav.hidden = mobile.matches && !open;
  }
  function fit() {
    mobileButton.hidden = !mobile.matches;
    setMobile(false);
  }
  toggles.forEach(button => {
    button.hidden = false;
    button.addEventListener("click", () => {
      const open = button !== active;
      closePanel();
      if (open) {
        active = button;
        expand(button, true);
      }
    });
  });
  mobileButton.addEventListener("click", () => setMobile(nav.hidden));
  mast.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (active) {
      const button = active;
      closePanel();
      button.focus();
    } else if (mobile.matches && !nav.hidden) {
      setMobile(false);
      mobileButton.focus();
    }
  });
  mast.addEventListener("focusout", event => {
    if (active && !active.parentElement.contains(event.relatedTarget)) closePanel();
    if (event.relatedTarget && !mast.contains(event.relatedTarget) && mobile.matches) setMobile(false);
  });
  document.addEventListener("pointerdown", event => {
    if (active && !active.parentElement.contains(event.target)) closePanel();
    if (!mast.contains(event.target) && mobile.matches) setMobile(false);
  });
  mobile.addEventListener("change", fit);
  fit();
}

// Show where you are: the destination for this page gets aria-current.
(function () {
  const here = location.pathname.replace(/\/+$/, "") || "/";
  document.querySelectorAll("#lab-mast .lab-destination").forEach((a) => {
    let path;
    try { const u = new URL(a.href, location.href); if (u.origin !== location.origin) return; path = u.pathname.replace(/\/+$/, "") || "/"; } catch { return; }
    if (path !== "/" && (here === path || here.startsWith(path + "/"))) a.setAttribute("aria-current", "page");
  });
})();
