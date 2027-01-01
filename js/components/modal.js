export function showModal(root, title, content, escapeHtml) {
  root.innerHTML = `<div class="modal-backdrop" data-close-modal><section class="modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}"><button class="modal-close" aria-label="Close dialog" data-close-modal><svg class="icon small"><use href="#i-plus"/></svg></button>${content}</section></div>`;
  root.querySelector(".modal-backdrop").addEventListener("click", (event) => {
    if (event.target.matches(".modal-backdrop") || event.target.closest("[data-close-modal]")) {
      root.replaceChildren();
    }
  });
}
