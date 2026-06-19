import { STATUS } from "../constants.js";
import { statusBadge } from "../components/badge.js";
import { renderTable } from "../components/table.js";
import { transitionRequest } from "../services/request-service.js";
import { showToast } from "../components/toast.js";

export function renderReview(view, state) {
  const rows = state.requests.filter((item) => item.status === STATUS.DELIVERED);
  view.innerHTML = `
    <section class="content-section">
      <div class="section-header">
        <div>
          <h2>ผู้จัดการตรวจส่งมอบ</h2>
          <p>ตรวจไฟล์ที่ฝ่ายแบบส่งมา อนุมัติส่งออก หรือส่งกลับแก้ไข</p>
        </div>
      </div>
      ${renderTable({
        columns: [
          { label: "Request No", key: "requestNo" },
          { label: "Title", key: "title" },
          { label: "Delivered", render: (row) => row.deliveredAt || "-" },
          { label: "Status", render: (row) => statusBadge(row.status) },
          { label: "Action", render: (row) => reviewActions(row) },
        ],
        rows,
        empty: "No delivered work",
      })}
    </section>
  `;
  view.querySelectorAll("[data-review-action]").forEach((button) => {
    button.addEventListener("click", async () => {
      const request = state.requests.find((item) => item.requestNo === button.dataset.request);
      const revision = button.dataset.reviewAction === "revision";
      await transitionRequest(request, revision ? STATUS.WORKING : STATUS.DONE, revision ? "manager-return-delivery" : "manager-approve-delivery", {
        doneAt: revision ? null : new Date().toISOString(),
        deliveredAt: revision ? null : request.deliveredAt,
      });
      showToast(`${request.requestNo} reviewed`, "success");
      renderReview(view, state);
    });
  });
}

function reviewActions(row) {
  return `
    <div class="row-actions">
      <button class="small-button" data-review-action="done" data-request="${row.requestNo}" type="button">อนุมัติส่งออก</button>
      <button class="small-button warning" data-review-action="revision" data-request="${row.requestNo}" type="button">ส่งกลับแก้ไข</button>
    </div>
  `;
}
