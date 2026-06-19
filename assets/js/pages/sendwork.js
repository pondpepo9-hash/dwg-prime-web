import { STATUS } from "../constants.js";
import { statusBadge } from "../components/badge.js";
import { renderTable } from "../components/table.js";
import { transitionRequest } from "../services/request-service.js";
import { showToast } from "../components/toast.js";

export function renderSendWork(view, state) {
  const rows = state.requests.filter((item) => [STATUS.APPROVED, STATUS.WORKING].includes(item.status));
  view.innerHTML = `
    <section class="content-section">
      <div class="section-header">
        <div>
          <h2>มอบหมายและส่งงาน</h2>
          <p>มอบหมายผู้รับผิดชอบและส่งงานกลับหลังจัดทำ Drawing</p>
        </div>
      </div>
      ${renderTable({
        columns: [
          { label: "Request No", key: "requestNo" },
          { label: "Drawing", key: "drawingNo" },
          { label: "Assigned To", render: (row) => row.assignedToEmail || assignInput(row) },
          { label: "Status", render: (row) => statusBadge(row.status) },
          { label: "Action", render: (row) => sendActions(row) },
        ],
        rows,
        empty: "No work item",
      })}
    </section>
  `;
  view.querySelectorAll("[data-send-action]").forEach((button) => {
    button.addEventListener("click", async () => {
      const request = state.requests.find((item) => item.requestNo === button.dataset.request);
      const assignee = view.querySelector(`[data-assignee="${request.requestNo}"]`)?.value;
      const next = button.dataset.sendAction === "deliver" ? STATUS.DELIVERED : STATUS.WORKING;
      await transitionRequest(request, next, button.dataset.sendAction, {
        assignedToEmail: assignee || request.assignedToEmail,
        deliveredAt: next === STATUS.DELIVERED ? new Date().toISOString() : request.deliveredAt,
      });
      showToast(`${request.requestNo} moved to ${next}`, "success");
      renderSendWork(view, state);
    });
  });
}

function assignInput(row) {
  return `<input class="inline-input" data-assignee="${row.requestNo}" type="email" placeholder="name@company.com" />`;
}

function sendActions(row) {
  return `
    <div class="row-actions">
      <button class="small-button" data-send-action="assign" data-request="${row.requestNo}" type="button">Assign</button>
      <button class="small-button" data-send-action="deliver" data-request="${row.requestNo}" type="button">Deliver</button>
    </div>
  `;
}
