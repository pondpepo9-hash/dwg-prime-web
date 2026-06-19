import { STATUS } from "../constants.js?v=manager-delivery-approval-1";
import { showToast } from "../components/toast.js";
import { openModal } from "../components/modal.js?v=delivery-close-fix-1";
import { createRequestFromExisting, sampleRequests, transitionRequest } from "../services/request-service.js?v=real-drawing-team-1";
import { uploadRequestFiles } from "../services/drawing-service.js?v=delivery-flow-2";
import { isMockMode } from "../services/mock-data-service.js";
import { assigneeName, getDrawingTeamMembers } from "../services/team-service.js?v=real-drawing-team-2";
import { appConfig } from "../../../config/config.js";
import { setRequests } from "../state.js";
import { escapeHtml, formatDate, formatDateOnly } from "../utils.js?v=due-date-only-1";

const TRACK_STATUSES = [
  { value: STATUS.PENDING_MANAGER_APPROVAL, label: "รอผู้จัดการอนุมัติ" },
  { value: STATUS.APPROVED, label: "รอดำเนินการ" },
  { value: STATUS.WORKING, label: "กำลังดำเนินการ" },
  { value: STATUS.DONE, label: "เสร็จสิ้น" },
  { value: STATUS.PENDING_REQUESTER_REVIEW, label: "รอผู้ส่งคำร้องตรวจสอบ" },
  { value: STATUS.CANCELLED, label: "ยกเลิก" },
];

export function renderTrack(view, state) {
  if (!state.requests?.length) setRequests(sampleRequests);
  if (state.user?.role === "viewer") {
    renderPublicTrack(view, state);
    return;
  }
  if (state.user?.role === "requester") {
    renderRequesterTrack(view, state);
    return;
  }
  const scopedRequests = roleScopedRequests(state.requests, state.user);
  const departmentRequests = departmentScopedRequests(state.requests, state.user);
  const rows = activeTrackRows(scopedRequests);
  const requestTypes = [...new Set(departmentRequests.map((request) => request.requestType).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "th"));
  view.innerHTML = `
    <section class="content-section track-workbook">
      <div class="section-header requester-track-header">
        <h2>
          ติดตามงาน
          <span id="track-result-summary" class="requester-result-count">งานปัจจุบัน ${rows.length} รายการ</span>
        </h2>
      </div>
      <div class="track-filter-bar requester-filter-bar">
        <div class="requester-search-row">
          <label for="track-search">ค้นหางาน</label>
          <input id="track-search" class="search-input" type="search" placeholder="ค้นหาเลขที่คำร้อง โครงการ หรือ Drawing..." />
          <label class="track-select-filter search-project-filter">
            <span>ประเภทงาน</span>
            <select id="track-request-type">
              <option value="all">ทุกโครงการ</option>
              ${requestTypes.map((type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`).join("")}
            </select>
          </label>
          <button id="clear-track-filters" class="text-button search-clear-filter" type="button">ล้าง</button>
        </div>
        <div class="requester-filter-row">
          <div class="track-scope-groups">
            ${trackScopeGroup("งานของฉัน", "", true)}
            <div class="track-scope-group department-scope-group">
              <span class="track-scope-title">งานในฝ่าย</span>
              <div class="track-scope-filter" role="group" aria-label="กรองงานในฝ่าย">
                ${trackScopeButton("department_active", "งานปัจจุบัน")}
                ${trackScopeButton("department_done", "เสร็จสิ้น")}
                ${trackScopeButton("department_cancelled", "ยกเลิก")}
                ${trackScopeButton("department_all", "ทั้งหมด")}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="track-table-wrap">
        <table class="track-sheet">
          <thead>
            <tr>
              <th>เหลือ/เกินกำหนด</th>
              <th>เลขที่คำร้อง</th>
              <th>โครงการ</th>
              <th>Drawing</th>
              <th>กำหนดส่ง</th>
              <th>ลิงก์เก็บไฟล์</th>
              <th>สถานะ</th>
            </tr>
          </thead>
          <tbody id="track-rows">
            ${renderTrackRows(rows, state.user)}
          </tbody>
        </table>
      </div>
    </section>
  `;

  bindTrackTable(view, state, scopedRequests, departmentRequests);
}

function renderPublicTrack(view, state) {
  const requests = state.requests.filter((request) => request.requestNo);
  const rows = filterTrackRows(requests, "all", "all", "");
  const requestTypes = [...new Set(requests.map((request) => request.requestType).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "th"));
  view.innerHTML = `
    <section class="content-section track-workbook public-track">
      <div class="section-header requester-track-header">
        <h2>
          ติดตามงานทั้งหมด
          <span id="public-track-result-summary" class="requester-result-count">งานทั้งหมด ${rows.length} รายการ</span>
        </h2>
      </div>
      <div class="track-filter-bar requester-filter-bar">
        <div class="requester-search-row">
          <label for="public-track-search">ค้นหางาน</label>
          <input id="public-track-search" class="search-input" type="search" placeholder="ค้นหาเลขที่คำร้อง โครงการ หรือ Drawing..." />
          <label class="track-select-filter search-project-filter">
            <span>ประเภทงาน</span>
            <select id="public-track-request-type">
              <option value="all">ทุกโครงการ</option>
              ${requestTypes.map((type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`).join("")}
            </select>
          </label>
          <button id="clear-public-track-filters" class="text-button search-clear-filter" type="button">ล้าง</button>
        </div>
        <div class="requester-filter-row">
          <div class="track-scope-group public-track-scope">
            <span class="track-scope-title">สถานะงานทั้งหมด</span>
            <div class="track-scope-filter" role="group" aria-label="กรองสถานะงานทั้งหมด">
              ${trackScopeButton("active", "งานปัจจุบัน")}
              ${trackScopeButton("done", "เสร็จสิ้น")}
              ${trackScopeButton("cancelled", "ยกเลิก")}
              ${trackScopeButton("all", "ทั้งหมด", true)}
            </div>
          </div>
        </div>
      </div>
      <div class="track-table-wrap">
        <table class="track-sheet">
          <thead>
            <tr>
              <th>เหลือ/เกินกำหนด</th>
              <th>เลขที่คำร้อง</th>
              <th>โครงการ</th>
              <th>Drawing</th>
              <th>กำหนดส่ง</th>
              <th>ลิงก์เก็บไฟล์</th>
              <th>สถานะ</th>
            </tr>
          </thead>
          <tbody id="public-track-rows">${renderTrackRows(rows, state.user, true)}</tbody>
        </table>
      </div>
    </section>
  `;

  const search = view.querySelector("#public-track-search");
  const requestTypeSelect = view.querySelector("#public-track-request-type");
  const summary = view.querySelector("#public-track-result-summary");
  const tbody = view.querySelector("#public-track-rows");
  let scope = "all";

  const applyFilters = () => {
    const filtered = filterTrackRows(
      requests,
      scope,
      "all",
      search.value.trim().toLowerCase(),
      requestTypeSelect.value
    );
    tbody.innerHTML = renderTrackRows(filtered, state.user, true);
    summary.textContent = `${trackScopeLabel(scope)} ${filtered.length} รายการ`;
  };

  search.addEventListener("input", applyFilters);
  requestTypeSelect.addEventListener("change", applyFilters);
  view.addEventListener("click", (event) => {
    const scopeButton = event.target.closest("[data-track-scope]");
    if (scopeButton) {
      scope = scopeButton.dataset.trackScope;
      view.querySelectorAll("[data-track-scope]").forEach((button) => {
        const active = button.dataset.trackScope === scope;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      applyFilters();
      return;
    }
    if (event.target.closest("#clear-public-track-filters")) {
      scope = "all";
      search.value = "";
      requestTypeSelect.value = "all";
      view.querySelectorAll("[data-track-scope]").forEach((button) => {
        const active = button.dataset.trackScope === scope;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      applyFilters();
      return;
    }
    const detailButton = event.target.closest("[data-request-detail]");
    if (!detailButton) return;
    const request = state.requests.find((item) => item.requestNo === detailButton.dataset.requestDetail);
    if (request) openRequestDetail(view, state, request);
  });
}

function renderRequesterTrack(view, state) {
  const requests = roleScopedRequests(state.requests, state.user);
  const departmentRequests = departmentScopedRequests(state.requests, state.user);
  const activeRequests = filterTrackRows(requests, "active", "all", "");
  const requestTypes = [...new Set(departmentRequests.map((request) => request.requestType).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "th"));
  view.innerHTML = `
    <section class="content-section requester-track">
      <div class="section-header requester-track-header">
        <h2>
          คำร้องของฉัน
          <span id="requester-result-summary" class="requester-result-count">งานปัจจุบัน ${activeRequests.length} รายการ</span>
        </h2>
      </div>
      <div class="track-filter-bar requester-filter-bar">
        <div class="requester-search-row">
          <label for="requester-track-search">ค้นหาคำร้อง</label>
          <input id="requester-track-search" class="search-input" type="search" placeholder="ค้นหาเลขที่คำร้อง โครงการ หรือ Drawing..." />
          <label class="track-select-filter search-project-filter">
            <span>ประเภทงาน</span>
            <select id="requester-track-request-type">
              <option value="all">ทุกโครงการ</option>
              ${requestTypes.map((type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`).join("")}
            </select>
          </label>
          <button id="clear-requester-filters" class="text-button search-clear-filter" type="button">ล้าง</button>
        </div>
        <div class="requester-filter-row">
          <div class="track-scope-groups">
            ${trackScopeGroup("งานของฉัน", "", true)}
            <div class="track-scope-group department-scope-group">
              <span class="track-scope-title">งานในฝ่าย</span>
              <div class="track-scope-filter" role="group" aria-label="กรองงานในฝ่าย">
                ${trackScopeButton("department_active", "งานปัจจุบัน")}
                ${trackScopeButton("department_done", "เสร็จสิ้น")}
                ${trackScopeButton("department_cancelled", "ยกเลิก")}
                ${trackScopeButton("department_all", "ทั้งหมด")}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="track-table-wrap">
        <table class="track-sheet requester-track-table">
          <thead>
            <tr>
              <th>เลขที่คำร้อง</th>
              <th>โครงการ</th>
              <th>Drawing</th>
              <th>กำหนดส่ง</th>
              <th>สถานะ</th>
              <th>ไฟล์งาน</th>
              <th>ดำเนินการ</th>
            </tr>
          </thead>
          <tbody id="requester-track-rows">${renderRequesterRows(activeRequests)}</tbody>
        </table>
      </div>
    </section>
  `;

  const search = view.querySelector("#requester-track-search");
  const requestTypeSelect = view.querySelector("#requester-track-request-type");
  const summary = view.querySelector("#requester-result-summary");
  const tbody = view.querySelector("#requester-track-rows");
  let scope = "active";

  const applyFilters = () => {
    const query = search.value.trim().toLowerCase();
    const departmentMode = isDepartmentScope(scope);
    const source = departmentMode ? departmentRequests : requests;
    const rows = filterTrackRows(source, scope, "all", query, requestTypeSelect.value);
    tbody.innerHTML = renderRequesterRows(rows, departmentMode);
    summary.textContent = `${trackScopeLabel(scope)} ${rows.length} รายการ`;
  };

  search.addEventListener("input", applyFilters);
  requestTypeSelect.addEventListener("change", applyFilters);
  view.addEventListener("click", (event) => {
    const scopeButton = event.target.closest("[data-track-scope]");
    if (scopeButton) {
      scope = scopeButton.dataset.trackScope;
      view.querySelectorAll("[data-track-scope]").forEach((button) => {
        const active = button.dataset.trackScope === scope;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      applyFilters();
      return;
    }

    if (event.target.closest("#clear-requester-filters")) {
      scope = "active";
      search.value = "";
      requestTypeSelect.value = "all";
      view.querySelectorAll("[data-track-scope]").forEach((button) => {
        const active = button.dataset.trackScope === scope;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      applyFilters();
      return;
    }

    const cancelButton = event.target.closest("[data-requester-cancel]");
    if (cancelButton) {
      const request = state.requests.find((item) => item.requestNo === cancelButton.dataset.requesterCancel);
      if (request && canRequesterCancel(request)) openCancelWorkModal(view, state, request);
      return;
    }

    const approveButton = event.target.closest("[data-requester-approve]");
    if (approveButton) {
      const request = state.requests.find((item) => item.requestNo === approveButton.dataset.requesterApprove);
      if (request) openRequesterApprovalModal(view, state, request);
      return;
    }

    const reviseButton = event.target.closest("[data-requester-revise]");
    if (reviseButton) {
      const request = state.requests.find((item) => item.requestNo === reviseButton.dataset.requesterRevise);
      if (request) openRequesterRevisionChoice(view, state, request);
      return;
    }

    const detailButton = event.target.closest("[data-request-detail]");
    if (!detailButton) return;
    const request = state.requests.find((item) => item.requestNo === detailButton.dataset.requestDetail);
    if (request) openRequestDetail(view, state, request);
  }, { once: false });
}

function renderRequesterRows(rows, readOnly = false) {
  if (!rows.length) return `<tr><td class="track-empty" colspan="7">ยังไม่มีคำร้องของคุณในระบบ</td></tr>`;
  return rows.map((row) => {
    const link = fileLink(row);
    const status = requesterStatus(row);
    return `
      <tr>
        <td>
          <button class="track-request-link" data-request-detail="${escapeHtml(row.requestNo)}" type="button">${escapeHtml(row.requestNo)}</button>
          <small>${escapeHtml(row.requestType || "-")}</small>
        </td>
        <td><strong>${escapeHtml(row.projectName || "-")}</strong></td>
        <td><strong>${escapeHtml(row.drawingNo || "-")}</strong><small>${escapeHtml(row.drawingName || "")}</small></td>
        <td>${formatDateOnly(row.dueDate)}</td>
        <td><span class="workflow-status ${status.className}">${status.label}</span></td>
        <td>${link && [STATUS.DONE, STATUS.PENDING_REQUESTER_REVIEW].includes(row.status) ? `<a class="track-file-link" href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">FILE</a>` : `<span class="track-no-file">-</span>`}</td>
        <td>
          ${readOnly ? `<span class="track-no-file">ดูข้อมูล</span>` : row.status === STATUS.PENDING_REQUESTER_REVIEW ? `
            <div class="requester-review-actions">
              <button class="small-button" data-requester-approve="${escapeHtml(row.requestNo)}" type="button">ยืนยันถูกต้อง</button>
              <button class="small-button warning" data-requester-revise="${escapeHtml(row.requestNo)}" type="button">ขอแก้ไข</button>
            </div>
          ` : canRequesterCancel(row)
            ? `<button class="small-button danger requester-cancel-button" data-requester-cancel="${escapeHtml(row.requestNo)}" type="button">ยกเลิกคำร้อง</button>`
            : `<span class="track-no-file">-</span>`}
        </td>
      </tr>
    `;
  }).join("");
}

function canRequesterCancel(request) {
  return ![STATUS.DONE, STATUS.CANCELLED, STATUS.REJECTED, STATUS.PENDING_REQUESTER_REVIEW].includes(request.status);
}

function openRequesterApprovalModal(view, state, request) {
  openModal({
    title: "ยืนยันรับงาน",
    body: `
      <div class="decision-reason-form">
        <div class="decision-request-summary">
          <span>${escapeHtml(request.requestNo)}</span>
          <strong>${escapeHtml(request.projectName || "-")}</strong>
          <small>${escapeHtml(request.drawingNo || "-")} · ${escapeHtml(request.drawingName || "-")}</small>
        </div>
        <p>ยืนยันว่าแบบและไฟล์ที่ได้รับถูกต้อง งานนี้จะเปลี่ยนเป็น “เสร็จสิ้น”</p>
      </div>
    `,
    onClose: () => renderTrack(view, state),
    actions: [
      { label: "กลับ", className: "secondary-button" },
      {
        label: "ยืนยันถูกต้อง",
        className: "primary-button",
        onClick: async (close) => {
          await transitionRequest(request, STATUS.DONE, "requester-approve-delivery", {
            requesterReviewedAt: new Date().toISOString(),
            doneAt: new Date().toISOString(),
            comment: "ผู้ส่งคำร้องตรวจสอบและยืนยันรับงานแล้ว",
          });
          close();
          showToast(`${request.requestNo} เสร็จสิ้นแล้ว`, "success");
        },
      },
    ],
  });
}

function openRequesterRevisionChoice(view, state, request) {
  openModal({
    title: "แจ้งแก้ไขงาน",
    body: `
      <div class="requester-revision-choice">
        <div class="revision-choice-summary">
          <span class="revision-choice-request">${escapeHtml(request.requestNo)}</span>
          <div>
            <strong>${escapeHtml(request.projectName || "-")}</strong>
            <small>${escapeHtml(request.drawingNo || "-")} · ${escapeHtml(request.drawingName || "-")}</small>
          </div>
        </div>
        <div class="revision-choice-heading">
          <strong>ต้องการแก้ไขจากสาเหตุใด?</strong>
          <p>เลือกรายการที่ตรงกับสาเหตุ ระบบจะดำเนินการต่อให้ถูกขั้นตอน</p>
        </div>
        <div class="revision-choice-grid">
          <button class="revision-choice-card requester-origin" data-revision-origin="requester" type="button">
            <span class="revision-choice-icon">↗</span>
            <span>
              <strong>ข้อมูลผู้ส่งคำร้องเปลี่ยน</strong>
              <small>เปิดคำร้องใหม่ด้วยข้อมูลเดิมบางส่วน และออกเลขคำร้องใหม่</small>
            </span>
            <b>เลือก</b>
          </button>
          <button class="revision-choice-card designer-origin" data-revision-origin="designer" type="button">
            <span class="revision-choice-icon">↶</span>
            <span>
              <strong>ฝ่ายแบบต้องแก้ไข</strong>
              <small>ส่งงานกลับฝ่ายแบบ พร้อมเปลี่ยนเลขเป็น Revision ถัดไป</small>
            </span>
            <b>เลือก</b>
          </button>
        </div>
      </div>
    `,
    onClose: () => renderTrack(view, state),
    actions: [
      { label: "ยกเลิก", className: "secondary-button" },
    ],
  });
  document.querySelector('[data-revision-origin="requester"]')?.addEventListener("click", () => {
    openReopenRequestModal(view, state, request);
  });
  document.querySelector('[data-revision-origin="designer"]')?.addEventListener("click", () => {
    openDesignerRevisionModal(view, state, request);
  });
}

function openDesignerRevisionModal(view, state, request) {
  const revisedRequestNo = nextRevisionRequestNo(request.requestNo);
  const previousRevision = requestRevision(request);
  openModal({
    title: "ส่งกลับฝ่ายแบบแก้ไข",
    body: `
      <form id="requester-designer-revision-form" class="reopen-request-form designer-revision-form">
        <div class="revision-return-summary">
          <div>
            <span>เลขคำร้องเดิม</span>
            <strong>${escapeHtml(request.requestNo)}</strong>
          </div>
          <div>
            <span>โครงการ / Drawing</span>
            <strong>${escapeHtml(request.projectName || "-")}</strong>
            <small>${escapeHtml(request.drawingNo || "-")} · ${escapeHtml(request.drawingName || "-")}</small>
          </div>
          <div class="revision-new-number">
            <span>เลข Revision ใหม่</span>
            <strong>${escapeHtml(revisedRequestNo)}</strong>
          </div>
        </div>
        <div class="reopen-form-heading">
          <strong>ข้อมูลการแก้ไข</strong>
          <p>ประวัติคำร้องเดิมทั้งหมดจะติดตามไปกับเลข Revision ใหม่</p>
        </div>
        <div class="reopen-form-grid">
          <label class="field">
            <span>Revise ก่อนหน้า</span>
            <input name="previousRevision" type="text" value="${escapeHtml(previousRevision)}" readonly />
          </label>
          <label class="field">
            <span>Revise ใหม่ <b class="req">*</b></span>
            <input name="newRevision" type="text" required placeholder="เช่น Rev.01" />
          </label>
          <label class="field">
            <span>วันที่ต้องการรับงาน <b class="req">*</b></span>
            <input name="dueDate" type="date" required />
          </label>
          <label class="field reopen-description-field">
            <span>เหตุผลที่ต้องแก้ไข <b class="req">*</b></span>
            <textarea name="reason" rows="3" required placeholder="ระบุจุดที่ฝ่ายแบบต้องแก้ไข"></textarea>
          </label>
        </div>
      </form>
    `,
    onClose: () => renderTrack(view, state),
    actions: [
      { label: "กลับ", className: "secondary-button" },
      {
        label: "ยืนยันส่งกลับแก้ไข",
        className: "danger-button",
        onClick: async (close) => {
          const form = document.querySelector("#requester-designer-revision-form");
          if (!form?.reportValidity()) return;
          const data = new FormData(form);
          const reason = String(data.get("reason") || "").trim();
          const newRevision = String(data.get("newRevision") || "").trim();
          const dueDate = String(data.get("dueDate") || "");
          await transitionRequest(request, STATUS.WORKING, "requester-return-designer-revision", {
            requestNo: revisedRequestNo,
            revisionNo: revisionSequence(revisedRequestNo),
            revisionReason: newRevision,
            returnReason: reason,
            dueDate,
            requesterReviewedAt: new Date().toISOString(),
            deliveredAt: null,
            doneAt: null,
            description: [
              request.description || "",
              `Previous revision: ${previousRevision}`,
              `New revision: ${newRevision}`,
              `Requester revision reason: ${reason}`,
            ].filter(Boolean).join("\n"),
            comment: reason,
          });
          close();
          showToast(`${revisedRequestNo} ส่งกลับฝ่ายแบบแก้ไขแล้ว`, "warning");
        },
      },
    ],
  });
}

function openReopenRequestModal(view, state, request) {
  const previousRevision = requestRevision(request) === "-" ? "" : requestRevision(request);
  openModal({
    title: "เปิดคำร้องใหม่จากข้อมูลเดิม",
    body: `
      <form id="reopen-request-form" class="reopen-request-form">
        <div class="reopen-prefill-card">
          <div class="reopen-summary-row">
            <span>ประเภทงาน</span>
            <strong>${escapeHtml(request.requestType || "-")}</strong>
            <span>ชื่อโครงการ</span>
            <strong>${escapeHtml(request.projectName || "-")}</strong>
          </div>
          <div class="reopen-summary-row">
            <span>รายการ Drawing เดิม</span>
            <strong>${escapeHtml(request.drawingNo || "-")}</strong>
            <small>${escapeHtml(request.drawingName || "-")}</small>
          </div>
        </div>
        <div class="reopen-form-heading">
          <strong>กรอกข้อมูลสำหรับคำร้องใหม่</strong>
          <p>ระบบจะสร้างเลขคำร้องใหม่อัตโนมัติ โดยไม่แก้ไขข้อมูลของคำร้องเดิม</p>
        </div>
        <div class="reopen-form-grid">
          <label class="field">
            <span>Revise ก่อนหน้า</span>
            <input name="previousRevision" type="text" value="${escapeHtml(previousRevision)}" readonly />
          </label>
          <label class="field">
            <span>Revise ใหม่ <b class="req">*</b></span>
            <input name="newRevision" type="text" required placeholder="เช่น Rev.01" />
          </label>
          <div class="field reopen-attachment-field">
            <span>แนบข้อมูล</span>
            <div class="reopen-attachment-panel">
              <label class="field reopen-link-field">
                <span>แนบลิงก์</span>
                <input name="referenceLink" type="url" placeholder="Google Drive, OneDrive, SharePoint..." />
              </label>
              <label class="reopen-file-drop" id="reopen-file-drop">
                <input id="reopen-files" name="attachments" type="file" multiple />
                <span class="reopen-drop-icon">⇪</span>
                <strong>ลากไฟล์มาวาง หรือคลิกเลือกไฟล์</strong>
                <small id="reopen-file-list">DWG, PDF, รูปภาพ และเอกสารประกอบ</small>
              </label>
            </div>
          </div>
          <label class="field">
            <span>วันที่ต้องการรับงาน <b class="req">*</b></span>
            <input name="dueDate" type="date" required />
          </label>
          <label class="field">
            <span>ระดับความเร่งด่วน</span>
            <select name="priority">
              <option value="Normal">ปกติ</option>
              <option value="Urgent">เร่งด่วน</option>
              <option value="Critical">เร่งด่วนมาก</option>
            </select>
          </label>
          <label class="field reopen-description-field">
            <span>รายละเอียดเพิ่มเติม</span>
            <textarea name="description" rows="3" placeholder="ระบุข้อมูลใหม่หรือรายละเอียดที่ต้องการแก้ไข"></textarea>
          </label>
        </div>
      </form>
    `,
    onClose: () => renderTrack(view, state),
    actions: [
      { label: "กลับ", className: "secondary-button" },
      {
        label: "ตรวจสอบข้อมูล",
        className: "primary-button",
        onClick: (close) => {
          const form = document.querySelector("#reopen-request-form");
          if (!form?.reportValidity()) return;
          const data = new FormData(form);
          close();
          openReopenConfirmation(view, state, request, {
            previousRevision: String(data.get("previousRevision") || "").trim(),
            newRevision: String(data.get("newRevision") || "").trim(),
            referenceLink: String(data.get("referenceLink") || "").trim(),
            files: Array.from(form.querySelector("#reopen-files")?.files || []),
            dueDate: String(data.get("dueDate") || ""),
            priority: String(data.get("priority") || "Normal"),
            description: String(data.get("description") || "").trim(),
          });
        },
      },
    ],
  });
  bindReopenFileDrop();
}

function openReopenConfirmation(view, state, request, values) {
  openModal({
    title: "ตรวจสอบคำร้องใหม่",
    body: `
      <div class="reopen-confirmation">
        <div class="reopen-confirm-banner">
          <span>เลขคำร้องใหม่</span>
          <strong>ระบบจะสร้างให้อัตโนมัติ</strong>
        </div>
        <div class="reopen-confirm-grid">
          ${reopenConfirmItem("ประเภทงาน", request.requestType)}
          ${reopenConfirmItem("ชื่อโครงการ", request.projectName)}
          ${reopenConfirmItem("Drawing", `${request.drawingNo || "-"} · ${request.drawingName || "-"}`)}
          ${reopenConfirmItem("Revision", `${values.previousRevision || "-"} → ${values.newRevision || "-"}`)}
          ${reopenConfirmItem("วันที่ต้องการรับงาน", formatDateOnly(values.dueDate))}
          ${reopenConfirmItem("ความเร่งด่วน", priorityLabel(values.priority))}
          ${reopenConfirmItem("แนบข้อมูล", reopenAttachmentSummary(values))}
          ${reopenConfirmItem("รายละเอียดเพิ่มเติม", values.description || "-")}
        </div>
      </div>
    `,
    onClose: () => renderTrack(view, state),
    actions: [
      {
        label: "กลับไปแก้ไข",
        className: "secondary-button",
        onClick: () => openReopenRequestModalWithValues(view, state, request, values),
      },
      {
        label: "ยืนยันสร้างคำร้องใหม่",
        className: "primary-button",
        onClick: async (close) => {
          const created = await createRequestFromExisting(request, values);
          await transitionRequest(request, STATUS.DONE, "requester-close-and-reopen", {
            requesterReviewedAt: new Date().toISOString(),
            doneAt: new Date().toISOString(),
            reopenedAsRequestNo: created.requestNo,
            comment: `ข้อมูลผู้ส่งคำร้องเปลี่ยน เปิดคำร้องใหม่เป็น ${created.requestNo}`,
          });
          close();
          showToast(`สร้างคำร้องใหม่ ${created.requestNo} แล้ว`, "success");
        },
      },
    ],
  });
}

function openReopenRequestModalWithValues(view, state, request, values) {
  openReopenRequestModal(view, state, request);
  const form = document.querySelector("#reopen-request-form");
  if (!form) return;
  Object.entries(values).forEach(([name, value]) => {
    if (name === "files") return;
    const field = form.elements.namedItem(name);
    if (field) field.value = value;
  });
}

function bindReopenFileDrop() {
  const drop = document.querySelector("#reopen-file-drop");
  const input = document.querySelector("#reopen-files");
  const list = document.querySelector("#reopen-file-list");
  if (!drop || !input || !list) return;

  const updateList = () => {
    const files = Array.from(input.files || []);
    list.textContent = files.length
      ? files.map((file) => `${file.name} (${formatFileSize(file.size)})`).join(" · ")
      : "รองรับ DWG, PDF, รูปภาพ และเอกสารประกอบ";
    drop.classList.toggle("has-files", files.length > 0);
  };

  ["dragenter", "dragover"].forEach((eventName) => {
    drop.addEventListener(eventName, (event) => {
      event.preventDefault();
      drop.classList.add("is-dragging");
    });
  });
  ["dragleave", "drop"].forEach((eventName) => {
    drop.addEventListener(eventName, (event) => {
      event.preventDefault();
      drop.classList.remove("is-dragging");
    });
  });
  drop.addEventListener("drop", (event) => {
    if (!event.dataTransfer?.files?.length) return;
    input.files = event.dataTransfer.files;
    updateList();
  });
  input.addEventListener("change", updateList);
}

function reopenFileSummary(files = []) {
  const list = Array.from(files || []);
  if (!list.length) return "-";
  return list.map((file) => `${file.name} (${formatFileSize(file.size)})`).join(" · ");
}

function reopenAttachmentSummary(values = {}) {
  const parts = [];
  if (values.referenceLink) parts.push(values.referenceLink);
  const files = reopenFileSummary(values.files);
  if (files !== "-") parts.push(files);
  return parts.join(" · ") || "-";
}

function reopenConfirmItem(label, value) {
  return `
    <div>
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value || "-")}</strong>
    </div>
  `;
}

function priorityLabel(priority) {
  return { Normal: "ปกติ", Urgent: "เร่งด่วน", Critical: "เร่งด่วนมาก" }[priority] || priority || "-";
}

function nextRevisionRequestNo(requestNo) {
  const base = String(requestNo || "").replace(/-REV\d+$/i, "");
  const current = Number(String(requestNo || "").match(/-REV(\d+)$/i)?.[1] || 0);
  return `${base}-REV${String(current + 1).padStart(2, "0")}`;
}

function revisionSequence(requestNo) {
  return Number(String(requestNo || "").match(/-REV(\d+)$/i)?.[1] || 0);
}

function renderTrackRows(rows, user, readOnly = false) {
  if (!rows.length) {
    return `<tr><td class="track-empty" colspan="7">ยังไม่มีคำร้องในระบบ</td></tr>`;
  }
  return rows.map((row) => renderTrackRow(row, user, readOnly)).join("");
}

function renderTrackRow(row, user, readOnly = false) {
  const due = dueSummary(row.dueDate, row.status);
  const link = fileLink(row);
  return `
    <tr data-track-row="${escapeHtml(row.requestNo)}">
      <td><span class="due-chip ${due.className}">${escapeHtml(due.label)}</span></td>
      <td>
        <button class="track-request-link" data-request-detail="${escapeHtml(row.requestNo)}" type="button">${escapeHtml(row.requestNo)}</button>
        <small>${escapeHtml(row.requestType || "-")}</small>
      </td>
      <td>
        <strong>${escapeHtml(row.projectName || "-")}</strong>
        <small>${escapeHtml(row.kwp || "")}</small>
      </td>
      <td>
        <strong>${escapeHtml(row.drawingNo || "-")}</strong>
        <small>${escapeHtml(row.drawingName || "")}</small>
      </td>
      <td>${formatDateOnly(row.dueDate)}</td>
      <td>
        ${link
          ? `<a class="track-file-link" href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">FILE</a>`
          : `<span class="track-no-file">-</span>`}
      </td>
      <td>
        ${renderStatusControl(row, user, readOnly)}
      </td>
    </tr>
  `;
}

function renderStatusControl(row, user, readOnly = false) {
  if (readOnly) {
    const status = requesterStatus(row);
    return `<span class="workflow-status ${status.className}">${status.label}</span>`;
  }
  if (row.status === STATUS.PENDING_MANAGER_APPROVAL) {
    return `<span class="workflow-status approval">รอผู้จัดการอนุมัติ</span>`;
  }
  if (row.status === STATUS.DELIVERED) {
    return `<span class="workflow-status review">รอผู้จัดการตรวจส่งมอบ</span>`;
  }
  if (row.status === STATUS.PENDING_REQUESTER_REVIEW) {
    return `<span class="workflow-status review">รอผู้ส่งคำร้องตรวจสอบ</span>`;
  }
  if ([STATUS.DONE, STATUS.CANCELLED, STATUS.REJECTED].includes(row.status)) {
    const status = requesterStatus(row);
    return `<span class="workflow-status ${status.className}">${status.label}</span>`;
  }
  return `
    <select class="track-status-select" data-track-status="${escapeHtml(row.requestNo)}">
      ${TRACK_STATUSES
        .filter((status) => ![STATUS.PENDING_MANAGER_APPROVAL, STATUS.PENDING_REQUESTER_REVIEW].includes(status.value))
        .map((status) => `<option value="${status.value}" ${normalizeStatus(row.status) === status.value ? "selected" : ""}>${status.label}</option>`)
        .join("")}
    </select>
  `;
}

function bindTrackTable(view, state, scopedRequests, departmentRequests) {
  view._trackEvents?.abort();
  const eventController = new AbortController();
  view._trackEvents = eventController;
  const eventOptions = { signal: eventController.signal };
  const search = view.querySelector("#track-search");
  const tbody = view.querySelector("#track-rows");
  const requestTypeSelect = view.querySelector("#track-request-type");
  const summary = view.querySelector("#track-result-summary");
  let scope = "active";

  const applyFilters = () => {
    const query = search.value.trim().toLowerCase();
    const departmentMode = isDepartmentScope(scope);
    const source = departmentMode ? departmentRequests : scopedRequests;
    const rows = filterTrackRows(source, scope, "all", query, requestTypeSelect.value);
    tbody.innerHTML = renderTrackRows(rows, state.user, departmentMode);
    summary.textContent = `${trackScopeLabel(scope)} ${rows.length} รายการ`;
  };

  search.addEventListener("input", applyFilters, eventOptions);
  requestTypeSelect.addEventListener("change", applyFilters, eventOptions);

  view.addEventListener("click", (event) => {
    const scopeButton = event.target.closest("[data-track-scope]");
    if (scopeButton) {
      scope = scopeButton.dataset.trackScope;
      view.querySelectorAll("[data-track-scope]").forEach((button) => {
        const active = button.dataset.trackScope === scope;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      applyFilters();
      return;
    }

    if (event.target.closest("#clear-track-filters")) {
      scope = "active";
      search.value = "";
      requestTypeSelect.value = "all";
      view.querySelectorAll("[data-track-scope]").forEach((button) => {
        const active = button.dataset.trackScope === scope;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      applyFilters();
      return;
    }

    const detailButton = event.target.closest("[data-request-detail]");
    if (!detailButton) return;
    const request = state.requests.find((item) => item.requestNo === detailButton.dataset.requestDetail);
    if (request) openRequestDetail(view, state, request);
  }, eventOptions);

  view.addEventListener("change", async (event) => {
    const statusSelect = event.target.closest("[data-track-status]");
    if (statusSelect) {
      const request = state.requests.find((item) => item.requestNo === statusSelect.dataset.trackStatus);
      if (!request) return;
      if (request.status === STATUS.PENDING_MANAGER_APPROVAL) {
        showToast("ยังเริ่มงานไม่ได้ ต้องรอผู้จัดการอนุมัติก่อน", "warning");
        renderTrack(view, state);
        return;
      }
      if (statusSelect.value === STATUS.DONE) {
        openDeliveryModal(view, state, request);
        return;
      }
      if (statusSelect.value === STATUS.CANCELLED) {
        openCancelWorkModal(view, state, request);
        return;
      }
      await transitionRequest(request, statusSelect.value, "track-status", {
        deliveredAt: request.deliveredAt,
        doneAt: request.doneAt,
      });
      showToast(`อัปเดตสถานะ ${request.requestNo} แล้ว`, "success");
      renderTrack(view, state);
      return;
    }

  }, eventOptions);
}

function trackScopeButton(value, label, active = false) {
  return `
    <button class="track-scope-button ${active ? "is-active" : ""}" data-track-scope="${value}" type="button" aria-pressed="${active}">
      ${label}
    </button>
  `;
}

function trackScopeGroup(title, prefix = "", active = false) {
  return `
    <div class="track-scope-group">
      <span class="track-scope-title">${escapeHtml(title)}</span>
      <div class="track-scope-filter" role="group" aria-label="${escapeHtml(title)}">
        ${trackScopeButton(`${prefix}active`, "งานปัจจุบัน", active)}
        ${trackScopeButton(`${prefix}done`, "เสร็จสิ้น")}
        ${trackScopeButton(`${prefix}cancelled`, "ยกเลิก")}
        ${trackScopeButton(`${prefix}all`, "ทั้งหมด")}
      </div>
    </div>
  `;
}

function isDepartmentScope(scope) {
  return String(scope).startsWith("department_");
}

function baseTrackScope(scope) {
  return isDepartmentScope(scope) ? String(scope).replace("department_", "") : scope;
}

function trackScopeLabel(scope) {
  const department = isDepartmentScope(scope);
  const baseScope = baseTrackScope(scope);
  const label = {
    active: "งานปัจจุบัน",
    done: "งานเสร็จสิ้น",
    cancelled: "งานยกเลิก",
    all: "งานทั้งหมด",
  }[baseScope] || "งาน";
  return department ? `${label}ในฝ่าย` : label;
}

function filterTrackRows(requests, scope, period, query, requestType = "all") {
  const baseScope = baseTrackScope(scope);
  const scoped = requests.filter((row) => {
    if (baseScope === "active") return ![STATUS.DONE, STATUS.CANCELLED, STATUS.REJECTED].includes(row.status);
    if (baseScope === "done") return row.status === STATUS.DONE;
    if (baseScope === "cancelled") return [STATUS.CANCELLED, STATUS.REJECTED].includes(row.status);
    return true;
  });
  return scoped
    .filter((row) => matchesTrackPeriod(row, period))
    .filter((row) => requestType === "all" || row.requestType === requestType)
    .filter((row) =>
      [row.requestNo, row.projectName, row.drawingNo, row.drawingName, row.requestType, row.requesterName, row.requesterEmail, row.assignedToName, row.assignedToEmail]
        .some((value) => String(value || "").toLowerCase().includes(query))
    )
    .sort((a, b) => new Date(trackReferenceDate(b) || 0) - new Date(trackReferenceDate(a) || 0));
}

function matchesTrackPeriod(row, period) {
  if (period === "all") return true;
  const date = new Date(trackReferenceDate(row));
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  if (period === "year") return date.getFullYear() === now.getFullYear();
  const days = Number(period);
  return date >= new Date(now.getTime() - days * 86400000);
}

function trackReferenceDate(row) {
  return row.cancelledAt || row.doneAt || row.deliveredAt || row.submittedAt || row.dueDate;
}

function openRequestDetail(view, state, request) {
  const link = fileLink(request);
  const cancellation = cancellationInfo(request);
  const canReassign = ["designer", "manager"].includes(state.user?.role)
    && ![STATUS.DONE, STATUS.CANCELLED, STATUS.REJECTED].includes(request.status);
  const closeDetail = openModal({
    title: request.requestNo,
    body: `
      <article class="request-detail-panel">
        <div class="request-detail-heading">
          <strong>${escapeHtml(request.requestNo)}</strong>
          <span class="detail-status ${normalizeStatus(request.status)}">${statusLabel(request.status)}</span>
        </div>
        <div class="request-detail-layout">
          <div class="request-detail-main">
            <div class="request-detail-grid">
              ${detailItem("โครงการ", request.projectName)}
              ${detailItem("ประเภทแบบ", request.requestType)}
              ${detailItem("Drawing Number", request.drawingNo)}
              ${detailItem("Drawing Name", request.drawingName)}
              ${detailItem("ผู้ส่งคำร้อง (ชื่อ)", request.requesterName || "Demo User")}
              ${detailItem("ผู้ส่งคำร้อง (อีเมล)", request.requesterEmail || "-")}
              ${detailAssigneeItem(request, canReassign)}
              ${detailItem("กำหนดส่ง", formatDateOnly(request.dueDate))}
              ${detailItem("วันที่รับงาน", formatDate(request.submittedAt))}
              ${detailItem("ความเร่งด่วน", request.priority || "-")}
              ${request.parentRequestNo ? detailItem("เปิดใหม่จากคำร้อง", request.parentRequestNo) : ""}
              ${cancellation ? detailItem("ผู้ยกเลิก", cancellation.actor) : ""}
              ${cancellation ? detailItem("วันที่ยกเลิก", formatDate(cancellation.date)) : ""}
            </div>
            ${cancellation ? `
              <div class="request-detail-note cancellation-detail">
                <span>เหตุผลในการยกเลิก</span>
                <strong>${escapeHtml(cancellation.reason)}</strong>
              </div>
            ` : ""}
            <div class="request-detail-note">
              <span>รายละเอียด</span>
              <strong>${escapeHtml(cleanDescription(request.description) || "-")}</strong>
            </div>
            <div class="request-detail-files">
              <strong>เอกสาร/ลิงก์ผู้ส่งคำร้อง</strong>
              ${link ? `<a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">FILE</a>` : `<span>-</span>`}
            </div>
          </div>
          ${renderRequestHistory(request)}
        </div>
      </article>
    `,
    actions: [],
  });
  document.querySelector("[data-edit-assignee]")?.addEventListener("click", () => {
    closeDetail();
    openReassignDesignerModal(view, state, request);
  });
}

function detailAssigneeItem(request, canReassign) {
  return `
    <div class="request-detail-item request-detail-assignee">
      <span>ผู้รับผิดชอบ (เขียนแบบ)</span>
      <div>
        <strong>${escapeHtml(assigneeName(request) || request.assignedToEmail || "-")}</strong>
        ${canReassign ? `<button class="inline-edit-assignee" data-edit-assignee type="button">แก้ไข</button>` : ""}
      </div>
    </div>
  `;
}

function openReassignDesignerModal(view, state, request) {
  const currentEmail = String(request.assignedToEmail || "").toLowerCase();
  const currentName = assigneeName(request) || request.assignedToName || request.assignedToEmail || "-";
  const members = getDrawingTeamMembers().filter((member) =>
    member.email && member.email.toLowerCase() !== currentEmail
  );

  openModal({
    title: "เปลี่ยนผู้รับผิดชอบ",
    onClose: () => renderTrack(view, state),
    body: `
      <form id="reassign-designer-form" class="reassign-designer-form">
        <div class="reassign-request-summary">
          <div>
            <span>เลขที่คำร้อง</span>
            <strong>${escapeHtml(request.requestNo)}</strong>
          </div>
          <div>
            <span>โครงการ / Drawing</span>
            <strong>${escapeHtml(request.projectName || "-")}</strong>
            <small>${escapeHtml(request.drawingNo || "-")} · ${escapeHtml(request.drawingName || "-")}</small>
          </div>
          <div>
            <span>ผู้รับผิดชอบปัจจุบัน</span>
            <strong>${escapeHtml(currentName)}</strong>
          </div>
        </div>
        <label class="field">
          <span>ผู้รับผิดชอบคนใหม่ <b class="req">*</b></span>
          <select name="newAssignee" required>
            <option value="">เลือกพนักงานฝ่ายเขียนแบบ</option>
            ${members.map((member) => `
              <option value="${escapeHtml(member.email)}">
                ${escapeHtml(member.name || member.email)}${member.role ? ` · ${escapeHtml(member.role)}` : ""}
              </option>
            `).join("")}
          </select>
        </label>
        <label class="field">
          <span>เหตุผลในการเปลี่ยนผู้รับผิดชอบ <b class="req">*</b></span>
          <textarea name="reason" rows="3" required placeholder="เช่น ผู้รับผิดชอบเดิมลา หรือต้องการโอนงานให้ทีมอื่น"></textarea>
        </label>
        <p class="reassign-history-note">ระบบจะบันทึกผู้เปลี่ยน ผู้รับผิดชอบเดิม ผู้รับผิดชอบใหม่ และเหตุผลลงในประวัติคำร้อง</p>
      </form>
    `,
    actions: [
      { label: "ยกเลิก", className: "secondary-button" },
      {
        label: "บันทึกการเปลี่ยน",
        className: "primary-button",
        onClick: async (close) => {
          const form = document.querySelector("#reassign-designer-form");
          if (!form?.reportValidity()) return;
          const data = new FormData(form);
          const email = String(data.get("newAssignee") || "").trim();
          const reason = String(data.get("reason") || "").trim();
          const member = members.find((item) => item.email === email);
          if (!member) {
            showToast("กรุณาเลือกพนักงานฝ่ายเขียนแบบคนใหม่", "warning");
            return;
          }
          const comment = `เปลี่ยนผู้รับผิดชอบจาก ${currentName} เป็น ${member.name || member.email} — ${reason}`;
          await transitionRequest(request, request.status, "designer-reassign", {
            assignedToName: member.name || member.email,
            assignedToEmail: member.email,
            comment,
          });
          close();
          showToast(`เปลี่ยนผู้รับผิดชอบ ${request.requestNo} เป็น ${member.name || member.email} แล้ว`, "success");
        },
      },
    ],
  });
}

function openCancelWorkModal(view, state, request) {
  const requesterCancelling = state.user?.role === "requester";
  const modalTitle = requesterCancelling ? "ยกเลิกคำร้อง" : "ยกเลิกงาน";
  openModal({
    title: modalTitle,
    onClose: () => renderTrack(view, state),
    body: `
      <form id="cancel-work-form" class="decision-reason-form">
        <div class="decision-request-summary">
          <span>${escapeHtml(request.requestNo)}</span>
          <strong>${escapeHtml(request.projectName || "-")}</strong>
          <small>${escapeHtml(request.drawingNo || "-")} · ${escapeHtml(request.drawingName || "-")}</small>
        </div>
        <label class="field">
          <span>เหตุผลในการยกเลิก <b class="req">*</b></span>
          <textarea name="cancellationReason" rows="5" required placeholder="${requesterCancelling ? "ระบุเหตุผลที่ต้องยกเลิกคำร้องนี้" : "ระบุเหตุผลที่ต้องยกเลิกงานนี้"}"></textarea>
        </label>
      </form>
    `,
    actions: [
      { label: "กลับ", className: "secondary-button" },
      {
        label: requesterCancelling ? "ยืนยันยกเลิกคำร้อง" : "ยืนยันยกเลิกงาน",
        className: "danger-button",
        onClick: async (close) => {
          const form = document.querySelector("#cancel-work-form");
          if (!form?.reportValidity()) return;
          const reason = String(new FormData(form).get("cancellationReason") || "").trim();
          if (!reason) {
            showToast("กรุณาระบุเหตุผลในการยกเลิก", "warning");
            return;
          }
          await transitionRequest(
            request,
            STATUS.CANCELLED,
            requesterCancelling
              ? "requester-cancel-request"
              : state.user?.role === "designer"
                ? "designer-cancel-request"
                : "cancel-request",
            {
              cancellationReason: reason,
              cancelledByName: state.user?.name || "",
              cancelledByEmail: state.user?.email || "",
              cancelledAt: new Date().toISOString(),
              comment: reason,
            }
          );
          close();
          showToast(`${request.requestNo} ถูกยกเลิกแล้ว`, "warning");
        },
      },
    ],
  });
}

function cancellationInfo(request) {
  if (request.status !== STATUS.CANCELLED) return null;
  const event = [...(request.statusHistory || [])].reverse().find((item) =>
    item.toStatus === STATUS.CANCELLED
    || ["cancel-request", "designer-cancel-request", "requester-cancel-request"].includes(item.action)
  );
  const actorName = request.cancelledByName || event?.actorName || "";
  const actorEmail = request.cancelledByEmail || event?.actorEmail || "";
  return {
    reason: request.cancellationReason || event?.comment || request.rejectionReason || "ไม่ระบุเหตุผล",
    actor: actorName && actorEmail ? `${actorName} (${actorEmail})` : actorName || actorEmail || "ไม่ระบุผู้ยกเลิก",
    date: request.cancelledAt || event?.createdAt || request.doneAt || request.deliveredAt,
  };
}

function renderRequestHistory(request) {
  const history = request.statusHistory || [];
  if (!history.length) return "";
  return `
    <section class="request-detail-history">
      <strong>ประวัติคำร้อง</strong>
      <ol class="request-history-list">
        ${[...history].reverse().map((event) => `
          <li class="request-history-item ${event.toStatus === STATUS.CANCELLED ? "is-cancelled" : ""}">
            <span class="request-history-dot" aria-hidden="true"></span>
            <div class="request-history-content">
              <div class="request-history-heading">
                <b>${escapeHtml(historyActionLabel(event))}</b>
                <time>${escapeHtml(formatDate(event.createdAt))}</time>
              </div>
              <span class="request-history-actor">${escapeHtml(event.actorName || event.actorEmail || "System")}</span>
              ${event.comment ? `<p>${escapeHtml(event.comment)}</p>` : ""}
            </div>
          </li>
        `).join("")}
      </ol>
    </section>
  `;
}

function historyActionLabel(event) {
  if (["cancel-request", "designer-cancel-request", "requester-cancel-request"].includes(event.action) || event.toStatus === STATUS.CANCELLED) {
    return event.action === "requester-cancel-request" ? "ผู้ร้องขอยกเลิกคำร้อง" : "ยกเลิกงาน";
  }
  const actionLabels = {
    submit: "ส่งคำร้อง",
    "designer-accept": "รับงาน",
    "designer-accept-and-request-approval": "รับงานและส่งอนุมัติ",
    "assign-and-request-manager-approval": "มอบหมายงาน",
    "manager-approve-start": "อนุมัติเริ่มงาน",
    "start-work": "เริ่มดำเนินการ",
    "submit-delivery": "ส่งงานให้ตรวจ",
    "submit-delivery-for-manager-approval": "ส่งงานให้ตรวจ",
    "manager-approve-delivery": "อนุมัติส่งออก",
    "requester-approve-delivery": "ผู้ส่งคำร้องยืนยันรับงาน",
    "requester-return-designer-revision": "ผู้ส่งคำร้องส่งกลับฝ่ายแบบแก้ไข",
    "requester-close-and-reopen": "ปิดงานเดิมและเปิดคำร้องใหม่",
    "manager-return-delivery": "ส่งกลับแก้ไข",
    "manager-reject-start": "ไม่อนุมัติเริ่มงาน",
    "designer-reassign": "เปลี่ยนผู้รับผิดชอบ",
  };
  if (actionLabels[event.action]) return actionLabels[event.action];
  if (event.toStatus === STATUS.DELIVERED) return "ส่งงานให้ตรวจ";
  if (event.toStatus === STATUS.DONE) return "เสร็จสิ้น";
  return statusLabel(event.toStatus) || event.action || "อัปเดตคำร้อง";
}

function detailItem(label, value) {
  return `
    <div class="request-detail-item">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value || "-")}</strong>
    </div>
  `;
}

function statusLabel(status) {
  return TRACK_STATUSES.find((item) => item.value === normalizeStatus(status))?.label || status || "-";
}

function cleanDescription(description = "") {
  return String(description)
    .split("\n")
    .filter((line) => !/^Reference link:/i.test(line) && !/^Batch:/i.test(line) && !/^Batch item:/i.test(line))
    .join("\n")
    .trim();
}

function normalizeStatus(status) {
  if ([STATUS.PENDING, "inprogress_lv1"].includes(status)) return STATUS.APPROVED;
  if (status === STATUS.REJECTED) return STATUS.CANCELLED;
  return status || STATUS.APPROVED;
}

function openDeliveryModal(view, state, request) {
  const deliveryTime = new Date();
  const timing = deliveryTiming(request.dueDate, deliveryTime);
  const revision = requestRevision(request);
  const folderPath = `${appConfig.sharePoint.uploadFolder}/${request.requestNo}`;
  openModal({
    title: "ส่งมอบงาน",
    onClose: () => renderTrack(view, state),
    body: `
      <form id="delivery-form" class="delivery-form">
        <div class="delivery-summary">
          <span>${escapeHtml(request.requestNo)}</span>
          <strong>${escapeHtml(request.projectName || "-")}</strong>
          <small>${escapeHtml(request.drawingNo || "-")} · ${escapeHtml(request.drawingName || "-")}</small>
        </div>

        <section class="delivery-section">
          <span class="delivery-section-title">ข้อมูลการส่งมอบ</span>
          <div class="delivery-auto-info">
            <div><span>Revision รอบนี้</span><strong>${escapeHtml(revision)}</strong></div>
            <div><span>เวลาส่งมอบ</span><strong>${escapeHtml(formatDeliveryDateTime(deliveryTime))}</strong></div>
            <div><span>กำหนดส่ง</span><strong>${escapeHtml(formatDateOnly(request.dueDate))}</strong></div>
            <div><span>ผลเทียบกำหนด</span><strong class="delivery-timing ${timing.className}">${escapeHtml(timing.label)}</strong></div>
          </div>
          <div class="delivery-folder-note">
            <span>โฟลเดอร์งาน</span>
            <strong>${escapeHtml(folderPath)}</strong>
            <small>ไฟล์ที่เลือกจะถูกจัดเก็บในโฟลเดอร์ของงานนี้</small>
          </div>
        </section>

        <section class="delivery-section">
          <span class="delivery-section-title">แนบผลงาน</span>
          <div class="delivery-attachments-grid">
            <label class="field delivery-link-field">
              <span>ลิงก์ไฟล์งานที่ส่งมอบ</span>
              <textarea name="deliveryLinks" rows="3" placeholder="SharePoint, OneDrive หรือ Google Drive แยกบรรทัด"></textarea>
            </label>

            <label class="delivery-file-drop" id="delivery-file-drop">
              <input id="delivery-files" name="deliveryFiles" type="file" multiple />
              <span class="delivery-drop-icon">⇪</span>
              <strong>ลากไฟล์มาวาง หรือคลิกเลือกไฟล์</strong>
              <small id="delivery-file-list">DWG, PDF, รูปภาพ และเอกสารประกอบ</small>
            </label>
          </div>
        </section>

        <label class="field delivery-note-field">
          <span>รายละเอียดการส่งมอบ <b class="req">*</b></span>
          <textarea name="deliveryNote" rows="2" required placeholder="ระบุไฟล์ที่ส่งมอบหรือหมายเหตุสำหรับผู้รับงาน"></textarea>
        </label>
      </form>
    `,
    actions: [
      {
        label: "ยกเลิก",
        className: "secondary-button",
        onClick: (close) => {
          close();
        },
      },
      {
        label: "ส่งให้ผู้จัดการตรวจ",
        className: "primary-button",
        onClick: async (close) => {
          const form = document.querySelector("#delivery-form");
          if (!form?.reportValidity()) return;
          const data = new FormData(form);
          const deliveredAt = new Date().toISOString();
          const deliveryNote = String(data.get("deliveryNote") || "").trim();
          const deliveryLinks = String(data.get("deliveryLinks") || "")
            .split("\n")
            .map((link) => link.trim())
            .filter(Boolean);
          const files = Array.from(form.querySelector("#delivery-files")?.files || []);
          let uploadedLinks = [];
          if (files.length) {
            try {
              if (isMockMode()) {
                uploadedLinks = files.map((file) => `${folderPath}/${file.name}`);
              } else {
                const uploaded = await uploadRequestFiles(request.requestNo, files);
                uploadedLinks = uploaded.map((file) => file.webUrl).filter(Boolean);
              }
            } catch {
              showToast("อัปโหลดไฟล์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", "warning");
              return;
            }
          }
          if (!deliveryLinks.length && !uploadedLinks.length) {
            showToast("กรุณาเพิ่มลิงก์หรือลากไฟล์งานที่ส่งมอบลงในช่อง", "warning");
            return;
          }
          const finalTiming = deliveryTiming(request.dueDate, new Date(deliveredAt));
          await transitionRequest(request, STATUS.DELIVERED, "submit-delivery-for-manager-approval", {
            attachmentLinks: [...deliveryLinks, ...uploadedLinks].join("\n"),
            revisionReason: revision,
            deliveryNote,
            description: `${request.description || ""}\nDelivery note: ${deliveryNote}\nDelivery timing: ${finalTiming.label}`.trim(),
            deliveredAt,
            doneAt: null,
          });
          close();
          showToast(`${request.requestNo} ส่งให้ผู้จัดการตรวจส่งมอบแล้ว`, "success");
        },
      },
    ],
  });
  bindDeliveryFileDrop();
}

function bindDeliveryFileDrop() {
  const drop = document.querySelector("#delivery-file-drop");
  const input = document.querySelector("#delivery-files");
  const list = document.querySelector("#delivery-file-list");
  if (!drop || !input || !list) return;

  const updateList = () => {
    const files = Array.from(input.files || []);
    list.textContent = files.length
      ? files.map((file) => `${file.name} (${formatFileSize(file.size)})`).join(" · ")
      : "รองรับ DWG, PDF, รูปภาพ และเอกสารประกอบ";
    drop.classList.toggle("has-files", files.length > 0);
  };

  ["dragenter", "dragover"].forEach((eventName) => {
    drop.addEventListener(eventName, (event) => {
      event.preventDefault();
      drop.classList.add("is-dragging");
    });
  });
  ["dragleave", "drop"].forEach((eventName) => {
    drop.addEventListener(eventName, (event) => {
      event.preventDefault();
      drop.classList.remove("is-dragging");
    });
  });
  drop.addEventListener("drop", (event) => {
    if (!event.dataTransfer?.files?.length) return;
    input.files = event.dataTransfer.files;
    updateList();
  });
  input.addEventListener("change", updateList);
}

function requestRevision(request) {
  if (request.revisionReason && request.revisionReason !== "Revision requested by reviewer") {
    return request.revisionReason;
  }
  return String(request.description || "").match(/^New revision:\s*(.+)$/im)?.[1]?.trim() || "-";
}

function deliveryTiming(dueDate, deliveredAt = new Date()) {
  if (!dueDate) return { label: "ไม่มีกำหนดส่ง", className: "neutral" };
  const due = new Date(dueDate);
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const deliveryDay = new Date(deliveredAt.getFullYear(), deliveredAt.getMonth(), deliveredAt.getDate());
  const dayDiff = Math.round((dueDay - deliveryDay) / 86400000);
  const dueEnd = new Date(dueDay);
  dueEnd.setHours(23, 59, 59, 999);
  if (deliveredAt <= dueEnd) {
    return {
      label: dayDiff > 0 ? `ส่งทันกำหนด (ก่อน ${dayDiff} วัน)` : "ส่งทันกำหนด",
      className: "on-time",
    };
  }
  const days = Math.max(1, Math.abs(dayDiff));
  return { label: `ล่าช้า ${days} วัน`, className: "late" };
}

function formatDeliveryDateTime(value) {
  return new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short" }).format(value);
}

function formatFileSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function activeTrackRows(requests = []) {
  return requests.filter((request) =>
    (request.assignedToEmail || request.assignedToName)
    && ![STATUS.DONE, STATUS.CANCELLED, STATUS.REJECTED].includes(request.status)
  );
}

function roleScopedRequests(requests, user) {
  if (!user || ["admin", "viewer"].includes(user.role)) return requests;
  const email = String(user.email || "").toLowerCase();
  if (["designer", "manager"].includes(user.role)) {
    return requests.filter((request) =>
      String(request.assignedToEmail || "").toLowerCase() === email
      || request.assignedToName === user.name
    );
  }
  return requests.filter((request) => String(request.requesterEmail || "").toLowerCase() === email);
}

function departmentScopedRequests(requests, user) {
  if (!user) return [];
  // Current data has no department column, so every Drawing request belongs to the shared department view.
  return requests.filter((request) => request.requestNo);
}

function requesterStatus(row) {
  if ([STATUS.CANCELLED, STATUS.REJECTED].includes(row.status)) return { label: "ยกเลิก", className: "cancelled" };
  if (row.status === STATUS.DONE) return { label: "ส่งออกแล้ว / เสร็จสิ้น", className: "done" };
  if (!row.assignedToEmail && !row.assignedToName) return { label: "รอฝ่ายแบบรับงาน", className: "waiting" };
  if (row.status === STATUS.PENDING_MANAGER_APPROVAL) return { label: "รอผู้จัดการอนุมัติ", className: "approval" };
  if (row.status === STATUS.DELIVERED) return { label: "รอผู้จัดการตรวจส่งมอบ", className: "review" };
  if (row.status === STATUS.PENDING_REQUESTER_REVIEW) return { label: "รอผู้ส่งคำร้องตรวจสอบ", className: "review" };
  if (row.status === STATUS.WORKING) return { label: "กำลังดำเนินการ", className: "working" };
  return { label: "รอดำเนินการ", className: "assigned" };
}

function historicalTrackRows(requests = []) {
  return requests.filter((request) => request.requestNo);
}

function fileLink(row) {
  if (row.attachmentLinks) return String(row.attachmentLinks).split("\n").find(Boolean) || "";
  const match = String(row.description || "").match(/Reference link:\s*(.+)/i);
  const value = match?.[1]?.trim();
  return value && value !== "-" ? value : "";
}

function dueSummary(dueDate, status) {
  if ([STATUS.DONE, STATUS.CANCELLED, STATUS.REJECTED].includes(status)) {
    return { label: "ปิดแล้ว", className: "done" };
  }
  if (!dueDate) return { label: "-", className: "neutral" };

  const now = new Date();
  const due = new Date(dueDate);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();
  const diff = Math.round((dueDay - today) / 86400000);

  if (diff < 0) return { label: `เกินกำหนด ${Math.abs(diff)} วัน`, className: "overdue" };
  if (diff === 0) return { label: "ส่งวันนี้", className: "today" };
  return { label: `เหลืออีก ${diff} วัน`, className: "soon" };
}
