export function updateActiveNavigation(root, selector, dataKey, value, currentAttribute = "aria-current") {
  root.querySelectorAll(selector).forEach((item) => {
    const active = item.dataset[dataKey] === value;
    item.classList.toggle("active", active);
    if (currentAttribute) {
      if (active) item.setAttribute(currentAttribute, "page");
      else item.removeAttribute(currentAttribute);
    }
  });
}
