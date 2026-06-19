import { initRouter, navigate } from "./router.js?v=person-close-performance-1";
import { sampleRequests } from "./services/request-service.js?v=real-drawing-team-1";
import { initializeMockData, MOCK_USERS, resetMockData, switchMockUser } from "./services/mock-data-service.js?v=public-viewer-1";
import { state, subscribe } from "./state.js";
import { qs } from "./utils.js";
import { showToast } from "./components/toast.js";

document.addEventListener("DOMContentLoaded", boot);

function boot() {
  document.documentElement.dataset.theme = state.theme;
  initializeMockData(sampleRequests);
  bindChrome();
  initRouter();
  subscribe(updateShell);
  updateShell(state);
}

function bindChrome() {
  const userSelect = qs("#mock-user-select");
  userSelect.innerHTML = roleGroups().map((group) => `
    <optgroup label="${group.label}">
      ${group.users.map((user) => `<option value="${user.id}">${user.name}</option>`).join("")}
    </optgroup>
  `).join("");
  userSelect.value = state.user.id;

  userSelect.addEventListener("change", () => {
    const user = switchMockUser(userSelect.value);
    showToast(`เปลี่ยนมุมมองเป็น ${user.name} · ${user.roleLabel}`, "success");
    navigate();
  });

  qs("#reset-mock-data").addEventListener("click", () => {
    resetMockData(sampleRequests);
    showToast("รีเซ็ตข้อมูลทดสอบแล้ว", "success");
    navigate();
  });
  qs("#theme-toggle").addEventListener("click", toggleTheme);
  qs("#menu-toggle").addEventListener("click", () => document.body.classList.toggle("nav-open"));
}

function roleGroups() {
  return [
    { label: "ผู้เข้าชม", users: MOCK_USERS.filter((user) => user.role === "viewer") },
    { label: "ผู้ดูแลระบบ", users: MOCK_USERS.filter((user) => user.role === "admin") },
    { label: "ผู้จัดการ", users: MOCK_USERS.filter((user) => user.role === "manager") },
    { label: "ผู้ร้องขอ", users: MOCK_USERS.filter((user) => user.role === "requester") },
    { label: "ฝ่ายเขียนแบบ", users: MOCK_USERS.filter((user) => user.role === "designer") },
  ];
}

function toggleTheme() {
  const theme = state.theme === "light" ? "dark" : "light";
  localStorage.setItem("ppg-theme", theme);
  document.documentElement.dataset.theme = theme;
  state.theme = theme;
}

function updateShell(nextState) {
  const select = qs("#mock-user-select");
  if (select && nextState.user) select.value = nextState.user.id;
  qs("#user-role-chip").textContent = nextState.user?.roleLabel || "";
  qs("#auth-panel").hidden = true;
}
