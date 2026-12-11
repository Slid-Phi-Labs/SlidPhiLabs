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
  dialog.addEventListener("close", () => chatLink.focus());
}
