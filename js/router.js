const appUrl = new URL("../", import.meta.url);
const appBase = appUrl.pathname.replace(/\/$/, "");

export const rolePaths = Object.freeze({
  login: `${appBase}/pages/login.html`,
  user: `${appBase}/pages/member.html`,
  admin: `${appBase}/pages/admin.html`,
});

export function navigateToRole(role, replace = false) {
  const path = rolePaths[role] || rolePaths.login;
  if (window.location.pathname === path) return;
  window.history[replace ? "replaceState" : "pushState"]({ role }, "", path);
}

export function pageRoleForPath(pathname) {
  if (pathname === rolePaths.login) return "login";
  if (pathname === rolePaths.user) return "user";
  if (pathname === rolePaths.admin) return "admin";
  return null;
}

async function loadSharedShell(route) {
  const loadingMessage = document.getElementById("route-loading");
  try {
    const shellUrl = new URL("../index.html", import.meta.url);
    const response = await fetch(shellUrl);
    if (!response.ok) {
      throw new Error(`Could not load the GymCare app shell (${response.status}).`);
    }

    const shellDocument = new DOMParser().parseFromString(await response.text(), "text/html");
    document.title = shellDocument.title;
    document.body.innerHTML = shellDocument.body.innerHTML;
    document.body.dataset.entry = route;
    await import("./app.js");
  } catch (error) {
    console.error("GymCare could not load this page.", error);
    if (loadingMessage?.isConnected) {
      loadingMessage.textContent = "GymCare could not load this page. Please refresh and try again.";
      loadingMessage.setAttribute("role", "alert");
      loadingMessage.removeAttribute("aria-busy");
    }
  }
}

if (document.body.dataset.route) {
  void loadSharedShell(document.body.dataset.route);
}
