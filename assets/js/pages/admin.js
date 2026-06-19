import { STATUS } from "../constants.js?v=manager-delivery-approval-1";
import { openModal } from "../components/modal.js?v=modal-singleton-1";
import { sampleRequests, transitionRequest } from "../services/request-service.js?v=real-drawing-team-1";
import { getDrawingTeamMembers } from "../services/team-service.js?v=real-drawing-team-2";
import { showToast } from "../components/toast.js";
import { setRequests } from "../state.js";
import { escapeHtml } from "../utils.js";

const selectedQueueRequests = new Set();
const queueFilters = {
  project: new Set(),
  drawing: new Set(),
  requestType: new Set(),
  requester: new Set(),
};
let openQueueFilter = "";
let activeQueueTab = "";
let activeQueueRole = "";

export function renderAdmin(view, state, keepFilterOpen = false) {
  if (!keepFilterOpen) openQueueFilter = "";
  if (!state.requests?.length) setRequests(sampleRequests);
  const role = state.user?.role || "designer";
  const canApprove = ["admin", "manager"].includes(role);
  const canAssignOthers = ["admin", "manager"].includes(role);
  const availableTabs = canApprove ? ["receive", "approval", "delivery"] : ["receive"];
  if (activeQueueRole !== role) {
    activeQueueRole = role;
    activeQueueTab = role === "manager" ? "approval" : "receive";
  }
  if (!availableTabs.includes(activeQueueTab)) activeQueueTab = role === "manager" ? "approval" : "receive";
  const allStartApprovalRows = getManagerApprovalRows(state.requests);
  const allDeliveryApprovalRows = getDeliveryApprovalRows(state.requests);
  const pendingRows = getPendingRows(state.requests);
  const startApprovalRows = filterRequestTypeRows(allStartApprovalRows);
  const deliveryApprovalRows = filterRequestTypeRows(allDeliveryApprovalRows);
  const filteredRows = filterQueueRows(pendingRows);

  pruneSelection(pendingRows);
  view.innerHTML = `
    <section class="content-section queue-page">
      <div class="section-header queue-page-header">
        <h2>
          รับงานและอนุมัติ
          <span class="queue-page-hint">${canApprove ? "3 ขั้นตอน" : "รับงาน"}</span>
        </h2>
      </div>

      <div class="queue-workflow-tabs" role="tablist" aria-label="ขั้นตอนงานฝ่ายแบบ">
        <button class="queue-workflow-tab ${activeQueueTab === "receive" ? "is-active" : ""}" data-queue-tab="receive" role="tab" aria-selected="${activeQueueTab === "receive"}" type="button">
          รับงาน <span>${pendingRows.length}</span>
        </button>
        ${canApprove ? `
          <button class="queue-workflow-tab ${activeQueueTab === "approval" ? "is-active" : ""}" data-queue-tab="approval" role="tab" aria-selected="${activeQueueTab === "approval"}" type="button">
            อนุมัติเริ่มงาน <span>${startApprovalRows.length}</span>
          </button>
          <button class="queue-workflow-tab ${activeQueueTab === "delivery" ? "is-active" : ""}" data-queue-tab="delivery" role="tab" aria-selected="${activeQueueTab === "delivery"}" type="button">
            ตรวจและอนุมัติส่งมอบ <span>${deliveryApprovalRows.length}</span>
          </button>
        ` : ""}
      </div>

      ${activeQueueTab === "receive" ? `
        <div class="assignment-queue-block">
          <div class="queue-subheader">
            <div>
              <h3>รอฝ่ายแบบรับงาน</h3>
              <p>${canAssignOthers ? "เลือกผู้รับผิดชอบให้คำร้อง หรือให้ผู้เขียนแบบเข้ามารับงานเอง" : "เลือกงานที่ต้องการรับผิดชอบ งานจะถูกส่งต่อให้ผู้จัดการอนุมัติ"}</p>
            </div>
          </div>
          <div class="queue-summary-bar ${selectedQueueRequests.size ? "has-selection" : ""}">
            <span>
              ${selectedQueueRequests.size
                ? `เลือกแล้ว <b>${selectedQueueRequests.size}</b> รายการ`
                : `รอฝ่ายแบบรับงาน <b>${filteredRows.length}</b> รายการ`}
            </span>
            ${hasActiveFilters() ? `<button id="clear-queue-filters" class="text-button" type="button">ล้างตัวกรอง</button>` : ""}
            <button id="assign-selected" class="primary-button" type="button" ${selectedQueueRequests.size ? "" : "disabled"}>
              ${canAssignOthers ? "เลือกผู้รับผิดชอบ" : "รับงานที่เลือก"}
            </button>
          </div>

          <div id="queue-table-slot">
            ${renderQueueTable(filteredRows, pendingRows, state.user, canAssignOthers)}
          </div>
        </div>
      ` : activeQueueTab === "approval" ? `
        <div class="manager-approval-block">
          <div class="queue-subheader">
            <div>
              <h3>
                รอผู้จัดการอนุมัติเริ่มงาน
                <span class="approval-count">${startApprovalRows.length} รายการ</span>
              </h3>
              <p>งานมีผู้รับผิดชอบแล้ว ตรวจสอบขอบเขต Revision และกำหนดส่งก่อนอนุมัติให้เริ่มงาน</p>
            </div>
          </div>
          ${renderManagerApprovalTable(startApprovalRows, "start", allStartApprovalRows)}
        </div>
      ` : `
        <div class="manager-approval-block">
          <div class="queue-subheader">
            <div>
              <h3>
                ตรวจและอนุมัติส่งมอบ
                <span class="approval-count">${deliveryApprovalRows.length} รายการ</span>
              </h3>
              <p>ตรวจไฟล์ Revision และรายละเอียดจากฝ่ายแบบ ก่อนอนุมัติส่งออกหรือส่งกลับแก้ไข</p>
            </div>
          </div>
          ${renderManagerApprovalTable(deliveryApprovalRows, "delivery", allDeliveryApprovalRows)}
        </div>
      `}
    </section>
  `;

  bindAdminEvents(view, state);
}

function getManagerApprovalRows(requests) {
  return requests.filter((item) => item.status === STATUS.PENDING_MANAGER_APPROVAL);
}

function getDeliveryApprovalRows(requests) {
  return requests.filter((item) => item.status === STATUS.DELIVERED);
}

function getPendingRows(requests) {
  return requests.filter((item) =>
    !item.assignedToEmail
    && !item.assignedToName
    && [STATUS.PENDING, "inprogress_lv1"].includes(item.status)
  );
}

function renderManagerApprovalTable(rows, type, allRows) {
  if (!rows.length) {
    return `<div class="empty-state approval-empty">${type === "delivery" ? "ไม่มีงานรอตรวจส่งมอบ" : "ไม่มีงานรออนุมัติให้เริ่มงาน"}</div>`;
  }
  return `
    <div class="table-wrap approval-table-wrap">
      <table class="approval-table">
        <thead>
          <tr>
            <th>เลขที่คำร้อง</th>
            <th>
              <span>ประเภทงาน</span>
              ${filterButton("requestType", "กรองประเภทงาน")}
              ${filterMenu("requestType", distinctValues(allRows, (row) => row.requestType || "ไม่ระบุประเภท"))}
            </th>
            <th>โครงการ / Drawing</th>
            <th>ผู้รับผิดชอบ</th>
            <th>${type === "delivery" ? "ไฟล์ส่งมอบ" : "กำหนดส่ง"}</th>
            <th>ดำเนินการ</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((row) => `
            <tr>
              <td>
                <button class="track-request-link" data-approval-detail="${escapeHtml(row.requestNo)}" type="button">${escapeHtml(row.requestNo)}</button>
                <br><small>${escapeHtml(row.requesterName || "-")}</small>
              </td>
              <td><span class="queue-work-type-label">${escapeHtml(row.requestType || "ไม่ระบุประเภท")}</span></td>
              <td><strong>${escapeHtml(row.projectName || "-")}</strong><br><small>${escapeHtml(row.drawingNo || "-")} · ${escapeHtml(row.drawingName || "-")}</small></td>
              <td>${escapeHtml(row.assignedToName || row.assignedToEmail || "-")}</td>
              <td>${type === "delivery" ? deliveryFileCell(row) : escapeHtml(formatApprovalDate(row.dueDate))}</td>
              <td>
                <div class="row-actions">
                  <button class="small-button" data-manager-action="${type === "delivery" ? "approve-delivery" : "approve-start"}" data-request="${escapeHtml(row.requestNo)}" type="button">
                    ${type === "delivery" ? "อนุมัติส่งออก" : "อนุมัติเริ่มงาน"}
                  </button>
                  <button class="small-button danger" data-manager-action="${type === "delivery" ? "return-delivery" : "reject-start"}" data-request="${escapeHtml(row.requestNo)}" type="button">
                    ${type === "delivery" ? "ส่งกลับแก้ไข" : "ไม่อนุมัติ"}
                  </button>
                </div>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function deliveryFileCell(row) {
  const link = String(row.attachmentLinks || "").split("\n").find(Boolean);
  return link
    ? `<a class="track-file-link" href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">เปิดไฟล์</a>`
    : "-";
}

function formatApprovalDate(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("th-TH", { dateStyle: "medium" }).format(new Date(value));
}

function queueDueSummary(dueDate) {
  if (!dueDate) return { label: "ไม่มีกำหนด", className: "neutral" };
  const now = new Date();
  const due = new Date(dueDate);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();
  const diff = Math.round((dueDay - today) / 86400000);
  if (diff < 0) return { label: `เกิน ${Math.abs(diff)} วัน`, className: "overdue" };
  if (diff === 0) return { label: "ส่งวันนี้", className: "today" };
  if (diff <= 3) return { label: `เหลือ ${diff} วัน`, className: "soon" };
  return { label: `เหลือ ${diff} วัน`, className: "neutral" };
}

function filterQueueRows(rows) {
  return rows.filter((row) => {
    const projectMatches = !queueFilters.project.size || queueFilters.project.has(row.projectName || "-");
    const drawingValue = `${row.drawingNo || "-"} · ${row.drawingName || "-"}`;
    const drawingMatches = !queueFilters.drawing.size || queueFilters.drawing.has(drawingValue);
    const requestTypeMatches = !queueFilters.requestType.size || queueFilters.requestType.has(row.requestType || "ไม่ระบุประเภท");
    const requesterMatches = !queueFilters.requester.size || queueFilters.requester.has(row.requesterName || "-");
    return projectMatches && drawingMatches && requestTypeMatches && requesterMatches;
  });
}

function filterRequestTypeRows(rows) {
  if (!queueFilters.requestType.size) return rows;
  return rows.filter((row) => queueFilters.requestType.has(row.requestType || "ไม่ระบุประเภท"));
}

function pruneSelection(rows) {
  const pendingRequestNos = new Set(rows.map((row) => row.requestNo));
  selectedQueueRequests.forEach((requestNo) => {
    if (!pendingRequestNos.has(requestNo)) selectedQueueRequests.delete(requestNo);
  });
}

function renderQueueTable(rows, allRows, user, canAssignOthers) {
  if (!rows.length) {
    return `<div class="empty-state">ไม่พบงานที่ยังไม่ได้มอบหมายตามเงื่อนไขที่เลือก</div>`;
  }

  const allSelected = rows.every((row) => selectedQueueRequests.has(row.requestNo));
  const someSelected = rows.some((row) => selectedQueueRequests.has(row.requestNo));
  return `
    <div class="table-wrap queue-table-wrap">
      <table class="queue-table">
        <thead>
          <tr>
            <th>กำหนด</th>
            <th>
              <label class="queue-select-all">
                <input id="queue-select-all" type="checkbox" ${allSelected ? "checked" : ""} data-indeterminate="${someSelected && !allSelected}" />
                <span>เลขที่คำร้อง</span>
              </label>
              ${filterButton("project", "กรองโครงการ")}
              ${filterMenu("project", distinctValues(allRows, (row) => row.projectName || "-"))}
            </th>
            <th>
              <span>Drawing</span>
              ${filterButton("drawing", "กรอง Drawing")}
              ${filterMenu("drawing", distinctValues(allRows, (row) => `${row.drawingNo || "-"} · ${row.drawingName || "-"}`))}
            </th>
            <th>
              <span>ประเภทงาน</span>
              ${filterButton("requestType", "กรองประเภทงาน")}
              ${filterMenu("requestType", distinctValues(allRows, (row) => row.requestType || "ไม่ระบุประเภท"))}
            </th>
            <th>
              <span>ผู้ขอ</span>
              ${filterButton("requester", "กรองผู้ขอ")}
              ${filterMenu("requester", distinctValues(allRows, (row) => row.requesterName || "-"))}
            </th>
            <th>ดำเนินการ</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((row) => `
            <tr class="${selectedQueueRequests.has(row.requestNo) ? "is-selected" : ""}">
              <td><span class="due-chip ${queueDueSummary(row.dueDate).className}">${escapeHtml(queueDueSummary(row.dueDate).label)}</span></td>
              <td>
                <label class="queue-request-check">
                  <input type="checkbox" data-queue-select="${escapeHtml(row.requestNo)}" ${selectedQueueRequests.has(row.requestNo) ? "checked" : ""} />
                  <span>
                    <button class="track-request-link" data-queue-detail="${escapeHtml(row.requestNo)}" type="button">${escapeHtml(row.requestNo)}</button>
                    <small>${escapeHtml(row.projectName || "-")}</small>
                  </span>
                </label>
              </td>
              <td>${drawingInfo(row)}</td>
              <td><span class="queue-work-type-label">${escapeHtml(row.requestType || "ไม่ระบุประเภท")}</span></td>
              <td>${escapeHtml(row.requesterName || "-")}</td>
              <td>${actions(row, user, canAssignOthers)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function bindAdminEvents(view, state) {
  view._adminEvents?.abort();
  const eventController = new AbortController();
  view._adminEvents = eventController;
  const eventOptions = { signal: eventController.signal };

  const selectAll = view.querySelector("#queue-select-all");
  if (selectAll) selectAll.indeterminate = selectAll.dataset.indeterminate === "true";

  document.addEventListener("click", (event) => {
    if (!openQueueFilter) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest("[data-filter-menu], [data-open-filter]")) return;
    openQueueFilter = "";
    view.querySelector("[data-filter-menu]")?.remove();
  }, eventOptions);

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !openQueueFilter) return;
    openQueueFilter = "";
    view.querySelector("[data-filter-menu]")?.remove();
  }, eventOptions);

  view.addEventListener("change", (event) => {
    const selectAllInput = event.target.closest("#queue-select-all");
    if (selectAllInput) {
      const filteredRows = filterQueueRows(getPendingRows(state.requests));
      filteredRows.forEach((row) => {
        if (selectAllInput.checked) selectedQueueRequests.add(row.requestNo);
        else selectedQueueRequests.delete(row.requestNo);
      });
      renderAdmin(view, state);
      return;
    }

    const filterAll = event.target.closest("[data-filter-all]");
    if (filterAll) {
      const key = filterAll.dataset.filterAll;
      queueFilters[key].clear();
      renderAdmin(view, state, true);
      return;
    }

    const filterOption = event.target.closest("[data-filter-option]");
    if (filterOption) {
      const key = filterOption.dataset.filterOption;
      const value = filterOption.value;
      if (filterOption.checked) queueFilters[key].add(value);
      else queueFilters[key].delete(value);
      renderAdmin(view, state, true);
      return;
    }

    const rowCheckbox = event.target.closest("[data-queue-select]");
    if (!rowCheckbox) return;
    if (rowCheckbox.checked) selectedQueueRequests.add(rowCheckbox.dataset.queueSelect);
    else selectedQueueRequests.delete(rowCheckbox.dataset.queueSelect);
    renderAdmin(view, state);
  }, eventOptions);

  view.addEventListener("click", async (event) => {
    const queueDetailButton = event.target.closest("[data-queue-detail]");
    if (queueDetailButton) {
      const request = state.requests.find((item) => item.requestNo === queueDetailButton.dataset.queueDetail);
      if (request) openApprovalRequestDetail(request);
      return;
    }

    const detailButton = event.target.closest("[data-approval-detail]");
    if (detailButton) {
      const request = state.requests.find((item) => item.requestNo === detailButton.dataset.approvalDetail);
      if (request) openApprovalRequestDetail(request);
      return;
    }

    const tabButton = event.target.closest("[data-queue-tab]");
    if (tabButton) {
      activeQueueTab = tabButton.dataset.queueTab;
      renderAdmin(view, state);
      return;
    }

    const managerButton = event.target.closest("[data-manager-action]");
    if (managerButton) {
      const request = state.requests.find((item) => item.requestNo === managerButton.dataset.request);
      if (!request) return;
      const action = managerButton.dataset.managerAction;
      if (action === "approve-start" || action === "reject-start") {
        if (request.status !== STATUS.PENDING_MANAGER_APPROVAL) return;
        if (action === "reject-start") {
          openRejectStartModal(view, state, request);
          return;
        }
        await transitionRequest(request, STATUS.APPROVED, "manager-approve-start", {
          approverLv2Email: state.user?.email || "",
          approvedLv2At: new Date().toISOString(),
          managerDecisionAt: new Date().toISOString(),
        });
        showToast(`${request.requestNo} อนุมัติให้เริ่มงานแล้ว`, "success");
      }
      if (action === "approve-delivery" || action === "return-delivery") {
        if (request.status !== STATUS.DELIVERED) return;
        if (action === "return-delivery") {
          openReturnDeliveryModal(view, state, request);
          return;
        }
        await transitionRequest(request, STATUS.PENDING_REQUESTER_REVIEW, "manager-approve-delivery", {
          reviewerEmail: state.user?.email || "",
          managerApprovedDeliveryAt: new Date().toISOString(),
          doneAt: null,
        });
        showToast(`${request.requestNo} ส่งให้ผู้ร้องขอตรวจสอบแล้ว`, "success");
      }
      renderAdmin(view, state);
      return;
    }

    const filterButton = event.target.closest("[data-open-filter]");
    if (filterButton) {
      openQueueFilter = openQueueFilter === filterButton.dataset.openFilter ? "" : filterButton.dataset.openFilter;
      renderAdmin(view, state, true);
      return;
    }

    if (openQueueFilter && !event.target.closest("[data-filter-menu]")) {
      openQueueFilter = "";
      view.querySelector("[data-filter-menu]")?.remove();
    }

    if (event.target.closest("#clear-queue-filters")) {
      Object.values(queueFilters).forEach((filter) => filter.clear());
      openQueueFilter = "";
      renderAdmin(view, state);
      return;
    }

    const bulkButton = event.target.closest("#assign-selected");
    if (bulkButton) {
      const requests = state.requests.filter((request) => selectedQueueRequests.has(request.requestNo));
      if (!requests.length) return;
      if (state.user?.role === "designer") {
        await acceptRequests(view, state, requests, state.user);
      } else {
        openAssignModal(view, state, requests);
      }
      return;
    }

    const button = event.target.closest("[data-queue-action]");
    if (!button) return;
    const request = state.requests.find((item) => item.requestNo === button.dataset.request);
    if (!request) return;

    if (button.dataset.queueAction === "accept") {
      await acceptRequests(view, state, [request], state.user);
      return;
    }

    if (button.dataset.queueAction === "accept-self") {
      await acceptRequests(view, state, [request], state.user);
      return;
    }

    if (button.dataset.queueAction === "assign") {
      openAssignModal(view, state, [request]);
      return;
    }

    if (button.dataset.queueAction === "cancel") {
      openCancelRequestModal(view, state, request);
    }
  }, eventOptions);
}

function openCancelRequestModal(view, state, request) {
  openModal({
    title: "ยกเลิกคำร้อง",
    body: decisionReasonForm({
      id: "cancel-request-form",
      request,
      label: "สาเหตุที่ยกเลิก",
      placeholder: "ระบุสาเหตุที่ต้องยกเลิกคำร้องนี้",
      fieldName: "cancellationReason",
    }),
    actions: [
      { label: "กลับ", className: "secondary-button" },
      {
        label: "ยืนยันยกเลิก",
        className: "danger-button",
        onClick: async (close) => {
          const form = document.querySelector("#cancel-request-form");
          if (!form?.reportValidity()) return;
          const reason = String(new FormData(form).get("cancellationReason") || "").trim();
          if (!reason) {
            showToast("กรุณาระบุสาเหตุที่ยกเลิก", "warning");
            return;
          }
          await transitionRequest(request, STATUS.CANCELLED, "cancel-request", {
            cancellationReason: reason,
            cancelledByName: state.user?.name || "",
            cancelledByEmail: state.user?.email || "",
            cancelledAt: new Date().toISOString(),
            comment: reason,
          });
          selectedQueueRequests.delete(request.requestNo);
          close();
          showToast(`${request.requestNo} ถูกยกเลิกแล้ว`, "warning");
          renderAdmin(view, state);
        },
      },
    ],
  });
}

function openApprovalRequestDetail(request) {
  const links = deliveryLinks(request);
  openModal({
    title: request.requestNo,
    body: `
      <article class="request-detail-panel approval-detail-panel">
        <div class="request-detail-heading">
          <strong>${escapeHtml(request.requestNo)}</strong>
          <span class="detail-status ${escapeHtml(request.status || "")}">${escapeHtml(approvalStatusLabel(request.status))}</span>
        </div>
        <div class="request-detail-grid">
          ${approvalDetailItem("โครงการ", request.projectName)}
          ${approvalDetailItem("ประเภทงาน", request.requestType)}
          ${approvalDetailItem("Drawing Number", request.drawingNo)}
          ${approvalDetailItem("Drawing Name", request.drawingName)}
          ${approvalDetailItem("Revision", requestRevision(request))}
          ${approvalDetailItem("กำหนดส่ง", formatApprovalDate(request.dueDate))}
          ${approvalDetailItem("ผู้ร้องขอ", request.requesterName)}
          ${approvalDetailItem("อีเมลผู้ร้องขอ", request.requesterEmail)}
          ${approvalDetailItem("ผู้รับผิดชอบ", request.assignedToName || request.assignedToEmail)}
          ${approvalDetailItem("ความเร่งด่วน", request.priority)}
          ${approvalDetailItem("วันที่ส่งคำร้อง", formatApprovalDateTime(request.submittedAt))}
          ${approvalDetailItem("วันที่ฝ่ายแบบส่งงาน", formatApprovalDateTime(request.deliveredAt))}
        </div>
        <div class="request-detail-note">
          <span>รายละเอียดคำร้อง</span>
          <strong>${escapeHtml(cleanApprovalDescription(request.description) || "-")}</strong>
        </div>
        ${request.deliveryNote ? `
          <div class="request-detail-note">
            <span>รายละเอียดการส่งมอบ</span>
            <strong>${escapeHtml(request.deliveryNote)}</strong>
          </div>
        ` : ""}
        <div class="request-detail-files">
          <strong>ไฟล์ / ลิงก์ที่เกี่ยวข้อง</strong>
          ${links.length
            ? `<div class="approval-file-list">${links.map((link, index) => `<a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">ไฟล์ ${index + 1}</a>`).join("")}</div>`
            : `<span>-</span>`}
        </div>
      </article>
    `,
    actions: [],
  });
}

function approvalDetailItem(label, value) {
  return `
    <div class="request-detail-item">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value || "-")}</strong>
    </div>
  `;
}

function approvalStatusLabel(status) {
  if (status === STATUS.PENDING_MANAGER_APPROVAL) return "รออนุมัติเริ่มงาน";
  if (status === STATUS.DELIVERED) return "รอตรวจและอนุมัติส่งมอบ";
  if (status === STATUS.PENDING_REQUESTER_REVIEW) return "รอผู้ส่งคำร้องตรวจสอบ";
  return status || "-";
}

function requestRevision(request) {
  if (request.revisionReason && request.revisionReason !== "Revision requested by reviewer") return request.revisionReason;
  return String(request.description || "").match(/^New revision:\s*(.+)$/im)?.[1]?.trim() || "-";
}

function deliveryLinks(request) {
  return String(request.attachmentLinks || "")
    .split("\n")
    .map((link) => link.trim())
    .filter(Boolean);
}

function cleanApprovalDescription(description = "") {
  return String(description)
    .split("\n")
    .filter((line) =>
      !/^Batch:/i.test(line)
      && !/^Batch item:/i.test(line)
      && !/^Reference link:/i.test(line)
      && !/^Delivery note:/i.test(line)
      && !/^Delivery timing:/i.test(line)
    )
    .join("\n")
    .trim();
}

function formatApprovalDateTime(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function openRejectStartModal(view, state, request) {
  openModal({
    title: "ไม่อนุมัติให้เริ่มงาน",
    body: decisionReasonForm({
      id: "reject-start-form",
      request,
      label: "สาเหตุที่ไม่อนุมัติ",
      placeholder: "ระบุเหตุผลหรือข้อมูลที่ต้องแก้ไขก่อนส่งคำร้องใหม่",
    }),
    actions: [
      { label: "ยกเลิก", className: "secondary-button" },
      {
        label: "ยืนยันไม่อนุมัติ",
        className: "danger-button",
        onClick: async (close) => {
          const form = document.querySelector("#reject-start-form");
          if (!form?.reportValidity()) return;
          const reason = String(new FormData(form).get("decisionReason") || "").trim();
          if (!reason) {
            showToast("กรุณาระบุสาเหตุที่ไม่อนุมัติ", "warning");
            return;
          }
          await transitionRequest(request, STATUS.REJECTED, "manager-reject-start", {
            approverLv2Email: state.user?.email || "",
            managerDecisionAt: new Date().toISOString(),
            rejectionReason: reason,
            description: `${request.description || ""}\nRejection reason: ${reason}`.trim(),
            comment: reason,
          });
          close();
          showToast(`${request.requestNo} ไม่ได้รับอนุมัติ`, "warning");
          renderAdmin(view, state);
        },
      },
    ],
  });
}

function openReturnDeliveryModal(view, state, request) {
  openModal({
    title: "ส่งงานกลับแก้ไข",
    body: decisionReasonForm({
      id: "return-delivery-form",
      request,
      label: "สาเหตุที่ส่งกลับแก้ไข",
      placeholder: "ระบุจุดที่ต้องแก้ไขหรือข้อมูลที่ยังไม่ถูกต้อง",
      fieldName: "returnReason",
    }),
    actions: [
      { label: "ยกเลิก", className: "secondary-button" },
      {
        label: "ยืนยันส่งกลับแก้ไข",
        className: "primary-button",
        onClick: async (close) => {
          const form = document.querySelector("#return-delivery-form");
          if (!form?.reportValidity()) return;
          const reason = String(new FormData(form).get("returnReason") || "").trim();
          if (!reason) {
            showToast("กรุณาระบุสาเหตุที่ส่งกลับแก้ไข", "warning");
            return;
          }
          await transitionRequest(request, STATUS.WORKING, "manager-return-delivery", {
            reviewerEmail: state.user?.email || "",
            deliveredAt: null,
            doneAt: null,
            returnReason: reason,
            description: `${request.description || ""}\nReturn reason: ${reason}`.trim(),
            comment: reason,
          });
          close();
          showToast(`${request.requestNo} ส่งกลับให้ฝ่ายแบบแก้ไขแล้ว`, "warning");
          renderAdmin(view, state);
        },
      },
    ],
  });
}

function decisionReasonForm({ id, request, label, placeholder, fieldName = "decisionReason" }) {
  return `
    <form id="${id}" class="decision-reason-form">
      <div class="assign-work-summary">
        <span>${escapeHtml(request.requestNo)}</span>
        <strong>${escapeHtml(request.projectName || "-")}</strong>
        <small>${escapeHtml(request.drawingNo || "-")} · ${escapeHtml(request.drawingName || "-")}</small>
      </div>
      <label class="field decision-reason-field">
        <span>${escapeHtml(label)} <b class="req">*</b></span>
        <textarea name="${fieldName}" rows="5" required placeholder="${escapeHtml(placeholder)}"></textarea>
      </label>
    </form>
  `;
}

function distinctValues(rows, getter) {
  return [...new Set(rows.map(getter))].sort((a, b) => a.localeCompare(b, "th"));
}

function hasActiveFilters() {
  return Object.values(queueFilters).some((filter) => filter.size);
}

function filterButton(key, label) {
  const active = queueFilters[key].size > 0;
  return `
    <button class="excel-filter-button ${active ? "is-active" : ""}" data-open-filter="${key}" type="button" title="${label}" aria-label="${label}">
      ▼
    </button>
  `;
}

function filterMenu(key, values) {
  if (openQueueFilter !== key) return "";
  return `
    <div class="excel-filter-menu" data-filter-menu="${key}">
      <div class="excel-filter-title">ตัวกรอง</div>
      <label class="excel-filter-option select-all-option">
        <input type="checkbox" data-filter-all="${key}" ${queueFilters[key].size ? "" : "checked"} />
        <span>เลือกทั้งหมด</span>
      </label>
      <div class="excel-filter-values">
        ${values.map((value) => `
          <label class="excel-filter-option">
            <input type="checkbox" data-filter-option="${key}" value="${escapeHtml(value)}" ${queueFilters[key].has(value) ? "checked" : ""} />
            <span>${escapeHtml(value)}</span>
          </label>
        `).join("")}
      </div>
    </div>
  `;
}

function drawingInfo(row) {
  return `
    <strong>${escapeHtml(row.drawingNo || "-")}</strong>
    <br><small>${escapeHtml(row.drawingName || row.title || "")}</small>
  `;
}

function actions(row, user, canAssignOthers) {
  const canManagerAcceptSelf = user?.role === "manager";
  return `
    <div class="row-actions">
      ${canManagerAcceptSelf ? `
        <button class="small-button" data-queue-action="accept-self" data-request="${escapeHtml(row.requestNo)}" type="button">
          รับเอง
        </button>
      ` : ""}
      <button class="small-button" data-queue-action="${canAssignOthers ? "assign" : "accept"}" data-request="${escapeHtml(row.requestNo)}" type="button">
        ${canAssignOthers ? "มอบหมาย" : "รับเอง"}
      </button>
      ${canAssignOthers ? `<button class="small-button danger" data-queue-action="cancel" data-request="${escapeHtml(row.requestNo)}" type="button">ยกเลิก</button>` : ""}
    </div>
  `;
}

async function acceptRequests(view, state, requests, user) {
  for (const request of requests) {
    await transitionRequest(request, STATUS.PENDING_MANAGER_APPROVAL, "designer-accept-and-request-approval", {
      assignedToEmail: user.email,
      assignedToName: user.name,
      approverLv2Email: "",
      approvedLv2At: null,
    });
    selectedQueueRequests.delete(request.requestNo);
  }
  showToast(
    user.role === "manager"
      ? `รับงาน ${requests.length} รายการแล้ว ไปที่แท็บ “อนุมัติเริ่มงาน” เพื่ออนุมัติงานของคุณ`
      : `รับงาน ${requests.length} รายการแล้ว และส่งรอผู้จัดการอนุมัติ`,
    "success"
  );
  renderAdmin(view, state);
}

function openAssignModal(view, state, requests) {
  const members = getDrawingTeamMembers();
  const isBulk = requests.length > 1;
  openModal({
    title: isBulk ? `มอบหมายงาน ${requests.length} รายการ` : "มอบหมายงาน",
    body: `
      <div class="assign-work-panel">
        ${assignmentSummary(requests)}
        <p class="assign-work-label">เลือกพนักงานฝ่ายเขียนแบบ</p>
        <div class="assignee-choice-grid">
          ${members.map((member, index) => `
            <label class="assignee-choice">
              <input type="radio" name="queueAssignee" value="${index}" />
              <span class="assignee-avatar">${escapeHtml(initials(member.name || member.email))}</span>
              <span>
                <strong>${escapeHtml(member.name || member.email)}</strong>
                <small>${escapeHtml(member.role || member.email || "ฝ่ายเขียนแบบ")}</small>
              </span>
            </label>
          `).join("")}
        </div>
      </div>
    `,
    actions: [
      { label: "ยกเลิก", className: "secondary-button" },
      {
        label: isBulk ? `ยืนยันมอบหมาย ${requests.length} รายการ` : "ยืนยันมอบหมาย",
        className: "primary-button",
        onClick: async (close) => {
          const selected = document.querySelector('input[name="queueAssignee"]:checked');
          if (!selected) {
            showToast("กรุณาเลือกพนักงานฝ่ายเขียนแบบ", "warning");
            return;
          }
          const member = members[Number(selected.value)];
          for (const request of requests) {
            await transitionRequest(request, STATUS.PENDING_MANAGER_APPROVAL, "assign-and-request-manager-approval", {
              assignedToEmail: member.email || member.name,
              assignedToName: member.name,
              approverLv2Email: "",
              approvedLv2At: null,
            });
            selectedQueueRequests.delete(request.requestNo);
          }
          close();
          showToast(`มอบหมาย ${requests.length} รายการให้ ${member.name || member.email} และส่งรอผู้จัดการอนุมัติแล้ว`, "success");
          renderAdmin(view, state);
        },
      },
    ],
  });
}

function assignmentSummary(requests) {
  if (requests.length === 1) {
    const request = requests[0];
    return `
      <div class="assign-work-summary">
        <span>${escapeHtml(request.requestNo)}</span>
        <strong>${escapeHtml(request.projectName || "-")}</strong>
        <small>${escapeHtml(request.drawingNo || "-")} · ${escapeHtml(request.drawingName || "-")}</small>
      </div>
    `;
  }

  const projects = [...new Set(requests.map((request) => request.projectName).filter(Boolean))];
  return `
    <div class="assign-bulk-summary">
      <div>
        <span>รายการที่เลือก</span>
        <strong>${requests.length}</strong>
      </div>
      <div>
        <span>โครงการ</span>
        <strong>${escapeHtml(projects.length === 1 ? projects[0] : `${projects.length} โครงการ`)}</strong>
      </div>
      <div class="assign-bulk-list">
        ${requests.slice(0, 6).map((request) => `<span>${escapeHtml(request.requestNo)} · ${escapeHtml(request.drawingNo || "-")}</span>`).join("")}
        ${requests.length > 6 ? `<span>และอีก ${requests.length - 6} รายการ</span>` : ""}
      </div>
    </div>
  `;
}

function initials(name = "") {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part.slice(0, 1)).join("").toUpperCase() || "DW";
}
