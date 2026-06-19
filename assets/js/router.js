import { NAV_ITEMS, PAGE_TITLES } from "./constants.js?v=public-viewer-1";
import { setState, state } from "./state.js";
import { qs, qsa } from "./utils.js";
import { renderDashboard } from "./pages/dashboard.js?v=public-viewer-1";
import { renderSubmit } from "./pages/submit.js?v=submit-file-drop-2";
import { renderTrack } from "./pages/track.js?v=public-viewer-1";
import { renderAdmin } from "./pages/admin.js?v=real-drawing-team-2";
import { renderReport } from "./pages/report.js?v=person-close-performance-1";
import { renderGuide } from "./pages/guide.js?v=delivery-return-reason-1";

const routes = {
  "/dashboard": renderDashboard,
  "/submit": renderSubmit,
  "/track": renderTrack,
  "/admin": renderAdmin,
  "/sendwork": renderAdmin,
  "/review": renderAdmin,
  "/report": renderReport,
  "/guide": renderGuide,
};

export function initRouter() {
  renderNav();
  window.addEventListener("hashchange", navigate);
  navigate();
}

export function navigate() {
  renderNav();
  const requestedRoute = location.hash.replace("#", "");
  const route = normalizeRoute(requestedRoute);
  if (requestedRoute !== route) {
    history.replaceState(null, "", `${location.pathname}${location.search}#${route}`);
  }
  const view = qs("#app-view");
  const renderer = routes[route] || routes["/dashboard"];

  setState({ currentRoute: route });
  qs("#page-title").textContent = PAGE_TITLES[route] || "Dashboard";
  qsa(".nav-link").forEach((link) => link.classList.toggle("is-active", link.dataset.route === route));
  renderer(view, state);
  view.focus({ preventScroll: true });
}

function normalizeRoute(route) {
  const allowedRoutes = availableNavItems().map((item) => item.route);
  return routes[route] && allowedRoutes.includes(route) ? route : "/dashboard";
}

function renderNav() {
  qs("#main-nav").innerHTML = availableNavItems().map(
    (item) => `
      <a class="nav-link" href="#${item.route}" data-route="${item.route}">
        <span class="nav-icon" aria-hidden="true">${item.icon}</span>
        <span>${item.label}</span>
      </a>
    `
  ).join("");
}

function availableNavItems() {
  const role = state.user?.role || "requester";
  return NAV_ITEMS.filter((item) => (item.roles || ["admin", "manager", "requester", "designer"]).includes(role));
}
