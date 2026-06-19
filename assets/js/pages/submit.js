import { createRequest } from "../services/request-service.js?v=submit-file-drop-1";
import { escapeHtml, serializeForm } from "../utils.js";
import { showToast } from "../components/toast.js";
import { openModal } from "../components/modal.js";

const REQUEST_TYPES = {
  proposal: "เขียนแบบ Proposal",
  permit: "ขออนุญาตก่อสร้าง",
  construction: "เขียนแบบก่อสร้าง",
  asBuilt: "As-Built Drawing",
  other: "อื่นๆ",
};

const categoryMeta = {
  concept: { label: "Concept Design", short: "CD", className: "ap" },
  permit: { label: "Permit", short: "P", className: "apm" },
  e: { label: "Electrical", short: "E", className: "ae" },
  c: { label: "Civil", short: "C", className: "ac" },
  m: { label: "Mechanical", short: "M", className: "am" },
  a: { label: "Architecture", short: "A", className: "aa" },
  ge: { label: "General", short: "GE", className: "age" },
  other: { label: "อื่นๆ", short: "O", className: "ao" },
};

const requestTypeOptions = [
  REQUEST_TYPES.proposal,
  REQUEST_TYPES.permit,
  REQUEST_TYPES.construction,
  REQUEST_TYPES.asBuilt,
  REQUEST_TYPES.other,
];

const demoProjects = [
  {
    id: "p1",
    name: "IRPC Rayong Solar Rooftop",
    kwp: "1,000 kWp",
    location: "https://maps.google.com/?q=IRPC+Rayong",
    docs: {
      e: [
        { no: "E001-SLD", name: "Single Line Diagram", prev: "0" },
        { no: "E002-LAY", name: "Panel Layout Plan", prev: "A" },
        { no: "E003-GND", name: "Grounding Layout", prev: "0" },
      ],
      c: [
        { no: "C001-FND", name: "Foundation Plan", prev: "0" },
        { no: "C002-STR", name: "Steel Structure Detail", prev: "A" },
      ],
      m: [
        { no: "M001-RCK", name: "Racking System Detail", prev: "0" },
        { no: "M002-MTG", name: "Module Mounting Detail", prev: "0" },
      ],
    },
    docsByType: {},
  },
  {
    id: "p2",
    name: "PTT Solar Farm Khon Kaen",
    kwp: "2,000 kWp",
    location: "https://maps.google.com/?q=PTT+Khonkaen",
    docs: {
      e: [
        { no: "E001-SLD", name: "Single Line Diagram", prev: "1" },
        { no: "E002-PVA", name: "PV Array Layout", prev: "A" },
        { no: "E003-SCB", name: "String Combiner Box Detail", prev: "-" },
      ],
      c: [
        { no: "C001-PIL", name: "Pile Foundation Plan", prev: "B" },
        { no: "C002-RD", name: "Internal Road Plan", prev: "0" },
        { no: "C003-DRN", name: "Site Drainage Plan", prev: "-" },
      ],
      m: [
        { no: "M001-FT", name: "Fixed Tilt Racking System", prev: "0" },
        { no: "M002-CLP", name: "Module Clamp Detail", prev: "A" },
      ],
    },
    docsByType: {},
  },
];

let projects = [...demoProjects];
let selectedProject = null;
let activeCategory = null;
let selectedDrawings = [];
let drawingDetails = {};
let customCategoryCount = 0;

function ensureProjectDrawingStore(project) {
  if (!project.docsByType) project.docsByType = {};
  if (project.docs && !project.docsByType[REQUEST_TYPES.construction]) {
    project.docsByType[REQUEST_TYPES.construction] = project.docs;
  }
  return project.docsByType;
}

function currentTypeDocs(project, requestType) {
  return ensureProjectDrawingStore(project)[requestType] || {};
}

function setCurrentTypeDocs(project, requestType, docs) {
  ensureProjectDrawingStore(project)[requestType] = docs;
}

function makeCategoryKey() {
  return `custom${Date.now()}${customCategoryCount++}`;
}

export function renderSubmit(view) {
  document.querySelectorAll("body > #project-options").forEach((menu) => menu.remove());
  selectedProject = null;
  activeCategory = null;
  selectedDrawings = [];
  drawingDetails = {};

  view.innerHTML = `
    <form id="drawing-submit-form" class="submit-flow">
      <section class="content-section submit-card submit-project-card">
        <div class="submit-kicker">ระบบจัดการงานออกแบบ Solar PV / รายละเอียดโครงการ</div>
        <div class="card-header-line">ข้อมูลโครงการ</div>
        <div class="submit-project-grid">
          <div class="field request-type-field">
            <span>เลือกประเภท <b class="req">*</b></span>
            <div class="request-type-options">
              ${requestTypeOptions.map((type) => `
                <label class="request-type-check">
                  <input type="radio" name="requestType" value="${escapeHtml(type)}" />
                  <span>${escapeHtml(type)}</span>
                </label>
              `).join("")}
            </div>
          </div>
          <div class="field project-select-field">
            <span>ชื่อโครงการ <b class="req">*</b></span>
            <div class="project-picker">
              <div class="combo" id="project-combo">
                <span class="combo-icon">⌕</span>
                <input id="project-search" type="text" autocomplete="off" placeholder="พิมพ์ค้นหาหรือเลือกโครงการ..." />
                <button id="project-clear" class="combo-clear" type="button" hidden>×</button>
                <span class="combo-caret">▾</span>
                <div id="project-options" class="combo-menu"></div>
              </div>
              <div class="project-actions">
                <button id="add-project" class="primary-button small-flow-button" type="button">+ โครงการใหม่</button>
                <button id="edit-project" class="secondary-button small-flow-button" type="button" hidden>แก้ไข</button>
              </div>
            </div>
            <div id="project-info" class="project-info"></div>
          </div>
        </div>
      </section>

      <section class="content-section submit-card submit-drawing-card">
        <div class="card-header-line">รายการ Drawing - เลือกได้หลายรายการ</div>
        <div id="drawing-category-row" class="category-row request-category-row" hidden>
          ${renderCategoryButtons("")}
        </div>
        <div id="drawing-list" class="drawing-list-empty">เลือกโครงการที่สร้างไว้แล้วก่อน เพื่อดูรายการ Drawing</div>
      </section>

      <section class="content-section submit-card submit-queue-card">
        <div class="card-header-line">รายการที่จะส่ง</div>
        <div id="selected-drawing-queue" class="selected-drawing-empty">ติ๊ก Drawing อย่างน้อย 1 รายการ เพื่อกรอกรายละเอียดรายชีท</div>
        <div class="submit-area">
          <button id="reset-submit" class="secondary-button" type="button">ล้างข้อมูล</button>
          <button class="primary-button" type="submit">✓ ส่งทั้งหมด</button>
        </div>
      </section>
    </form>
  `;

  bindSubmitFlow(view);
}

function bindSubmitFlow(view) {
  const form = view.querySelector("#drawing-submit-form");
  const search = view.querySelector("#project-search");
  const menu = view.querySelector("#project-options");
  document.body.appendChild(menu);

  search.addEventListener("focus", () => maybeRenderProjectOptions(view));
  search.addEventListener("click", () => maybeRenderProjectOptions(view));
  search.addEventListener("input", () => renderProjectOptions(view));
  window.addEventListener("resize", () => positionProjectMenu(view));
  window.addEventListener("scroll", () => positionProjectMenu(view), true);
  view.querySelector("#project-clear").addEventListener("click", () => clearProject(view));
  view.querySelector("#add-project").addEventListener("click", () => openAddProjectModal(view));
  view.querySelector("#edit-project").addEventListener("click", () => openEditProjectModal(view));
  view.querySelector("#reset-submit").addEventListener("click", () => renderSubmit(view));
  view.querySelectorAll("input[name='requestType']").forEach((radio) => {
    radio.addEventListener("change", () => {
      activeCategory = null;
      selectedDrawings = [];
      drawingDetails = {};
      renderCategoryOptions(view);
      renderSelectedDrawingQueue(view);
    });
  });

  document.addEventListener("click", function closeMenu(event) {
    if (!view.isConnected) {
      document.removeEventListener("click", closeMenu);
      return;
    }
    if (!view.querySelector(".project-picker")?.contains(event.target) && !menu.contains(event.target)) closeProjectMenu(view);
  });

  view.querySelector("#drawing-category-row").addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    syncSelectedDrawingDetails(view);
    view.querySelector("#drawing-category-row").innerHTML = renderCategoryButtons(getSelectedRequestType(form));
    renderDrawingList(view);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!getSelectedRequestType(form)) {
      showToast("กรุณาเลือกประเภทคำร้อง", "warning");
      return;
    }
    syncVisibleDrawingRows(view);
    syncSelectedDrawingDetails(view);
    if (!selectedProject) {
      showToast("กรุณาเลือกโครงการก่อนส่งงาน", "warning");
      return;
    }
    if (!selectedDrawings.length) {
      showToast("กรุณาเลือก Drawing อย่างน้อย 1 รายการก่อนส่งงาน", "warning");
      return;
    }
    if (!validateSelectedDrawingDetails(view)) {
      showToast("กรุณากรอก Drawing No., Drawing Name และวันที่ต้องการรับงานให้ครบ", "warning");
      return;
    }
    if (!validateSelectedDrawingSources(view)) {
      showToast("กรุณาแนบลิงก์หรือไฟล์อย่างน้อย 1 อย่างในแต่ละ Drawing", "warning");
      return;
    }
    openConfirmSubmit(view, form);
  });
}

function renderProjectOptions(view) {
  const query = view.querySelector("#project-search").value.toLowerCase().trim();
  const menu = getProjectMenu(view);
  const filtered = projects.filter((project) => project.name.toLowerCase().includes(query));
  menu.innerHTML = filtered.length
    ? filtered.map((project) => `
      <button class="combo-option" data-project="${project.id}" type="button">
        <strong>${escapeHtml(project.name)}</strong>
        <small>${escapeHtml(project.kwp)}</small>
      </button>
    `).join("")
    : `<div class="combo-empty">ไม่พบโครงการ</div>`;
  openProjectMenu(view);

  menu.querySelectorAll("[data-project]").forEach((option) => {
    option.addEventListener("click", () => pickProject(view, option.dataset.project));
  });
}

function maybeRenderProjectOptions(view) {
  const currentText = view.querySelector("#project-search").value.trim();
  if (selectedProject && currentText === selectedProject.name) {
    closeProjectMenu(view);
    return;
  }
  renderProjectOptions(view);
}

function getProjectMenu(view) {
  return document.querySelector("body > #project-options") || view.querySelector("#project-options");
}

function openProjectMenu(view) {
  const menu = getProjectMenu(view);
  const form = view.querySelector("#drawing-submit-form");
  if (!menu || !form) return;
  menu.classList.add("open");
  positionProjectMenu(view);
  form.classList.add("project-menu-open");
  form.style.setProperty("--project-menu-space", `${menu.offsetHeight + 16}px`);
}

function closeProjectMenu(view) {
  const menu = getProjectMenu(view);
  const form = view.querySelector("#drawing-submit-form");
  menu?.classList.remove("open");
  form?.classList.remove("project-menu-open");
  form?.style.removeProperty("--project-menu-space");
}

function positionProjectMenu(view) {
  const combo = view.querySelector("#project-combo");
  const menu = getProjectMenu(view);
  if (!combo || !menu?.classList.contains("open")) return;
  const rect = combo.getBoundingClientRect();
  menu.style.left = `${Math.round(rect.left)}px`;
  menu.style.top = `${Math.round(rect.bottom + 6)}px`;
  menu.style.width = `${Math.round(rect.width)}px`;
}

function pickProject(view, projectId) {
  selectedProject = projects.find((project) => project.id === projectId);
  activeCategory = null;
  selectedDrawings = [];
  drawingDetails = {};
  view.querySelector("#project-search").value = selectedProject.name;
  view.querySelector("#project-clear").hidden = false;
  view.querySelector("#add-project").hidden = true;
  view.querySelector("#edit-project").hidden = false;
  closeProjectMenu(view);
  renderCategoryOptions(view);
  view.querySelector("#project-info").innerHTML = `
    <div><span>ขนาด Solar</span><strong>${escapeHtml(selectedProject.kwp)}</strong></div>
    <div><span>ที่ตั้งโครงการ</span><a href="${escapeHtml(selectedProject.location)}" target="_blank" rel="noreferrer">${escapeHtml(selectedProject.location)}</a></div>
  `;
  view.querySelector("#project-info").classList.add("show");
  renderSelectedDrawingQueue(view);
}

function clearProject(view) {
  selectedProject = null;
  activeCategory = null;
  selectedDrawings = [];
  drawingDetails = {};
  view.querySelector("#project-search").value = "";
  view.querySelector("#project-clear").hidden = true;
  view.querySelector("#add-project").hidden = false;
  view.querySelector("#edit-project").hidden = true;
  view.querySelector("#project-info").classList.remove("show");
  view.querySelector("#project-info").innerHTML = "";
  renderCategoryOptions(view);
  renderSelectedDrawingQueue(view);
}

function renderCategoryButtons(requestType) {
  if (!requestType) {
    return `<span class="category-hint">เลือกประเภทคำร้อง เพื่อแสดงหมวด Drawing ที่เกี่ยวข้อง</span>`;
  }
  return getCategoriesForRequestType(requestType).filter((key) => categoryMeta[key]).map((key) => {
    const item = categoryMeta[key];
    const docs = selectedProject ? currentTypeDocs(selectedProject, requestType)[key] || [] : [];
    const activeClass = activeCategory === key ? item.className : "";
    return `
      <button class="category-pill ${activeClass}" data-category="${key}" type="button">
        <b class="doc-badge ${item.className}">${escapeHtml(item.short)}</b>
        <span>${escapeHtml(item.label)}</span>
        <small>${docs.length} รายการ</small>
      </button>
    `;
  }).join("");
}

function getCategoriesForRequestType(requestType) {
  if (!requestType || !selectedProject) return [];
  return Object.keys(currentTypeDocs(selectedProject, requestType)).filter((key) => currentTypeDocs(selectedProject, requestType)[key]?.length);
}

function renderCategoryOptions(view) {
  const requestType = getSelectedRequestType(view.querySelector("#drawing-submit-form"));
  const categoryRow = view.querySelector("#drawing-category-row");
  if (!selectedProject) {
    activeCategory = null;
    categoryRow.innerHTML = "";
    categoryRow.hidden = true;
    view.querySelector("#drawing-list").innerHTML = `<p class="drawing-list-empty">เลือกโครงการที่สร้างไว้แล้วก่อน เพื่อดูรายการ Drawing</p>`;
    return;
  }
  if (!requestType) {
    activeCategory = null;
    categoryRow.innerHTML = "";
    categoryRow.hidden = true;
    view.querySelector("#drawing-list").innerHTML = `<p class="drawing-list-empty">เลือกประเภทคำร้องก่อน เพื่อดูรายการ Drawing</p>`;
    return;
  }
  const categories = getCategoriesForRequestType(requestType).filter((key) => categoryMeta[key]);
  if (!categories.length) {
    activeCategory = null;
    categoryRow.hidden = true;
    view.querySelector("#drawing-list").innerHTML = `<p class="drawing-list-empty">ยังไม่มีหมวด Drawing สำหรับประเภทงานนี้ กด “แก้ไข” เพื่อเพิ่มหมวดและรายการ</p>`;
    return;
  }
  activeCategory = null;
  categoryRow.innerHTML = renderCategoryButtons(requestType);
  categoryRow.hidden = false;
  view.querySelector("#drawing-list").innerHTML = `<p class="drawing-list-empty">เลือกหมวดด้านบน เพื่อแสดงรายการ Drawing</p>`;
}

function getDrawingDocs(view, category) {
  const requestType = getSelectedRequestType(view.querySelector("#drawing-submit-form"));
  return selectedProject ? currentTypeDocs(selectedProject, requestType)[category] || [] : [];
}

function renderDrawingList(view) {
  const requestType = getSelectedRequestType(view.querySelector("#drawing-submit-form"));
  if (!activeCategory) {
    view.querySelector("#drawing-list").innerHTML = `<p class="drawing-list-empty">เลือกหมวดด้านบน เพื่อแสดงรายการ Drawing</p>`;
    return;
  }
  renderDrawingGroups(view, [activeCategory]);
}

function renderDrawingGroups(view, categories) {
  const groups = categories
    .map((category) => ({ category, docs: getDrawingDocs(view, category), meta: categoryMeta[category] }))
    .filter((group) => group.meta);
  if (!groups.length) {
    view.querySelector("#drawing-list").innerHTML = `<p class="drawing-list-empty">ยังไม่มีหมวด Drawing สำหรับประเภทงานนี้</p>`;
    return;
  }
  view.querySelector("#drawing-list").innerHTML = groups.map((group) => renderDrawingGroup(group.category, group.docs, group.meta)).join("");

  view.querySelectorAll("input[name='drawingChoice']").forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      const [category, indexText] = checkbox.dataset.drawingChoice.split(":");
      syncVisibleDrawingRows(view);
      syncSelectedDrawingDetails(view);
      toggleDrawingSelection(category, Number(indexText), checkbox.checked);
      renderDrawingGroups(view, [category]);
      renderSelectedDrawingQueue(view);
    });
  });

  view.querySelectorAll("[data-revision]").forEach((input) => {
    input.addEventListener("input", () => {
      const detail = getDrawingDetail(input.dataset.revision);
      drawingDetails[input.dataset.revision] = { ...detail, revision: input.value.trim() };
      renderSelectedDrawingQueue(view);
    });
  });

  view.querySelectorAll("[data-drawing-no], [data-drawing-name]").forEach((input) => {
    input.addEventListener("input", () => {
      syncVisibleDrawingRows(view);
      renderSelectedDrawingQueue(view);
    });
  });
}

function renderDrawingGroup(category, docs, meta) {
  if (!docs.length || !meta) {
    return `
      <section class="drawing-category-group">
        <p class="drawing-list-empty">ยังไม่มี Drawing List สำหรับหมวดนี้</p>
      </section>
    `;
  }
  return `
    <section class="drawing-category-group">
      <div class="drawing-head">
        <span></span><span>Drawing No.</span><span>Drawing Name</span><span>Revise ก่อนหน้า</span><span>Revise ใหม่</span>
      </div>
      ${docs.map((doc, index) => `
      <label class="drawing-row ${isDrawingSelected(category, index) ? "selected" : ""}">
        <input type="checkbox" name="drawingChoice" data-drawing-choice="${drawingKey(category, index)}" value="${index}" ${isDrawingSelected(category, index) ? "checked" : ""} />
        <span class="drawing-code"><b class="doc-badge ${meta.className}">${meta.short}</b>${renderDrawingNoCell(category, index, doc)}</span>
        ${renderDrawingNameCell(category, index, doc)}
        <span class="rev-prev">${escapeHtml(doc.prev)}</span>
        <input class="rev-new" data-revision="${drawingKey(category, index)}" type="text" placeholder="-" value="${escapeHtml(getDrawingDetail(drawingKey(category, index)).revision)}" ${isDrawingSelected(category, index) ? "" : "disabled"} />
      </label>
      `).join("")}
    </section>
  `;
}

function renderDrawingNoCell(category, index, doc) {
  if (!doc.noEditable) return escapeHtml(doc.no);
  return `<input class="drawing-inline-input drawing-no-input" data-drawing-no="${drawingKey(category, index)}" type="text" placeholder="Drawing No." value="${escapeHtml(doc.no)}" />`;
}

function renderDrawingNameCell(category, index, doc) {
  if (!doc.nameEditable) return `<span>${escapeHtml(doc.name)}</span>`;
  return `<input class="drawing-inline-input" data-drawing-name="${drawingKey(category, index)}" type="text" placeholder="Drawing Name" value="${escapeHtml(doc.name)}" />`;
}

function syncVisibleDrawingRows(view) {
  view.querySelectorAll("[data-drawing-no], [data-drawing-name]").forEach((input) => {
    const [category, indexText] = input.dataset.drawingNo ? input.dataset.drawingNo.split(":") : input.dataset.drawingName.split(":");
    const doc = getDrawingDocs(view, category)[Number(indexText)];
    if (!doc) return;
    if (input.dataset.drawingNo) doc.no = input.value.trim();
    if (input.dataset.drawingName) doc.name = input.value.trim();
  });
}

function drawingKey(category, index) {
  return `${category}:${index}`;
}

function isDrawingSelected(category, index) {
  const key = drawingKey(category, index);
  return selectedDrawings.some((item) => item.key === key);
}

function getDrawingDetail(key) {
  return drawingDetails[key] || {
    sequence: selectedDrawings.findIndex((item) => item.key === key) + 1,
    revision: "",
    referenceLink: "",
    files: [],
    dueDate: "",
    priority: "Normal",
    description: "",
  };
}

function toggleDrawingSelection(category, index, checked) {
  const key = drawingKey(category, index);
  const existing = selectedDrawings.some((item) => item.key === key);
  if (checked && !existing) {
    selectedDrawings.push({ key, category, index });
    drawingDetails[key] = { ...getDrawingDetail(key), sequence: selectedDrawings.length };
  }
  if (!checked) {
    selectedDrawings = selectedDrawings.filter((item) => item.key !== key);
    delete drawingDetails[key];
    selectedDrawings.forEach((item, itemIndex) => {
      drawingDetails[item.key] = { ...getDrawingDetail(item.key), sequence: itemIndex + 1 };
    });
  }
}

function syncSelectedDrawingDetails(view) {
  view.querySelectorAll("[data-selected-drawing]").forEach((row) => {
    const key = row.dataset.selectedDrawing;
    drawingDetails[key] = {
      ...getDrawingDetail(key),
      referenceLink: row.querySelector("[data-detail='referenceLink']")?.value.trim() || "",
      files: getDrawingDetail(key).files || [],
      dueDate: row.querySelector("[data-detail='dueDate']")?.value || "",
      priority: row.querySelector("[data-detail='priority']")?.value || "Normal",
      description: row.querySelector("[data-detail='description']")?.value.trim() || "",
    };
  });
}

function selectedDrawingRows(view) {
  return selectedDrawings
    .map((item, itemIndex) => {
      const doc = getDrawingDocs(view, item.category)[item.index];
      const detail = { ...getDrawingDetail(item.key), sequence: itemIndex + 1 };
      return { ...item, doc, meta: categoryMeta[item.category], detail };
    })
    .filter((item) => item.doc && item.meta);
}

function validateSelectedDrawingDetails(view) {
  return selectedDrawingRows(view).every((item) => item.detail.dueDate && item.doc.no && item.doc.name);
}

function validateSelectedDrawingSources(view) {
  return selectedDrawingRows(view).every((item) => item.detail.referenceLink || item.detail.files?.length);
}

function renderSelectedDrawingQueue(view) {
  const target = view.querySelector("#selected-drawing-queue");
  if (!target) return;
  if (!selectedDrawings.length) {
    target.className = "selected-drawing-empty";
    target.innerHTML = "ติ๊ก Drawing อย่างน้อย 1 รายการ เพื่อกรอกรายละเอียดรายชีท";
    return;
  }

  target.className = "selected-drawing-list";
  target.innerHTML = selectedDrawingRows(view).map((item, itemIndex) => {
    const detail = item.detail;
    return `
      <article class="selected-drawing-card" data-selected-drawing="${item.key}">
        <div class="selected-drawing-title">
          <span class="auto-request-no">เลขที่คำร้อง: อัตโนมัติ-${String(itemIndex + 1).padStart(2, "0")}</span>
          <div>
            <strong><b class="doc-badge ${item.meta.className}">${item.meta.short}</b>${escapeHtml(item.doc.no)}</strong>
            <small>${escapeHtml(item.doc.name)}</small>
          </div>
          <button class="icon-button remove-selected-drawing" type="button" data-remove-selected="${item.key}" aria-label="Remove selected drawing">×</button>
        </div>
        <div class="selected-drawing-main-fields">
          <label class="field">
            <span>วันที่ต้องการรับงาน <b class="req">*</b></span>
            <input data-detail="dueDate" type="date" value="${escapeHtml(detail.dueDate)}" />
          </label>
          <label class="field">
            <span>ระดับความเร่งด่วน</span>
            <select data-detail="priority">
              <option value="Normal" ${detail.priority === "Normal" ? "selected" : ""}>ปกติ</option>
              <option value="Urgent" ${detail.priority === "Urgent" ? "selected" : ""}>เร่งด่วน</option>
              <option value="Critical" ${detail.priority === "Critical" ? "selected" : ""}>เร่งด่วนมาก</option>
            </select>
          </label>
          <label class="field">
            <span>รายละเอียดเพิ่มเติม</span>
            <input data-detail="description" type="text" placeholder="รายละเอียดเฉพาะ Drawing นี้..." value="${escapeHtml(detail.description)}" />
          </label>
        </div>
        <div class="selected-drawing-source-fields">
          <label class="field">
            <span>แนบลิงก์ข้อมูล <small>ถ้ามี</small></span>
            <input data-detail="referenceLink" type="text" placeholder="Google Drive, OneDrive, SharePoint..." value="${escapeHtml(detail.referenceLink)}" />
          </label>
          <span class="attachment-or">หรือ</span>
          <label class="drawing-file-drop ${detail.files?.length ? "has-files" : ""}" data-file-drop="${item.key}">
            <input data-detail="files" type="file" multiple accept=".pdf,.dwg,.dxf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.zip" />
            <span class="drawing-file-drop-icon">⇧</span>
            <span class="drawing-file-drop-copy">
              <strong>${detail.files?.length ? `${detail.files.length} ไฟล์` : "ลากไฟล์มาวาง หรือคลิกเลือก"}</strong>
              <small>${detail.files?.length ? escapeHtml(detail.files.map((file) => file.name).join(", ")) : "PDF, DWG, Office, รูปภาพ หรือ ZIP"}</small>
            </span>
          </label>
        </div>
      </article>
    `;
  }).join("");

  target.querySelectorAll("[data-remove-selected]").forEach((button) => {
    button.addEventListener("click", () => {
      syncSelectedDrawingDetails(view);
      const item = selectedDrawings.find((drawing) => drawing.key === button.dataset.removeSelected);
      if (!item) return;
      toggleDrawingSelection(item.category, item.index, false);
      renderDrawingList(view);
      renderSelectedDrawingQueue(view);
    });
  });

  target.querySelectorAll("[data-file-drop]").forEach((dropZone) => {
    const input = dropZone.querySelector("input[type='file']");
    const key = dropZone.dataset.fileDrop;
    const saveFiles = (files) => {
      syncSelectedDrawingDetails(view);
      drawingDetails[key] = { ...getDrawingDetail(key), files: Array.from(files || []) };
      renderSelectedDrawingQueue(view);
    };
    input.addEventListener("change", () => saveFiles(input.files));
    dropZone.addEventListener("dragover", (event) => {
      event.preventDefault();
      dropZone.classList.add("is-dragging");
    });
    dropZone.addEventListener("dragleave", () => dropZone.classList.remove("is-dragging"));
    dropZone.addEventListener("drop", (event) => {
      event.preventDefault();
      dropZone.classList.remove("is-dragging");
      saveFiles(event.dataTransfer?.files);
    });
  });
}

function openConfirmSubmit(view, form) {
  syncVisibleDrawingRows(view);
  syncSelectedDrawingDetails(view);
  const requestType = getSelectedRequestType(form);
  const rows = selectedDrawingRows(view);
  const body = `
    <div class="confirm-stack">
      ${confirmRow("ประเภทคำร้อง", requestType)}
      ${confirmRow("ชื่อโครงการ", selectedProject.name)}
      ${confirmRow("ขนาด Solar", selectedProject.kwp)}
      ${confirmRow("จำนวนคำร้องที่จะสร้าง", `${rows.length} Drawing`)}
      <div class="confirm-batch-list">
        ${rows.map((item, itemIndex) => `
          <article>
            <b>เลขที่คำร้อง: อัตโนมัติ-${String(itemIndex + 1).padStart(2, "0")} · ${escapeHtml(item.doc.no)}</b>
            <span>${escapeHtml(item.doc.name)}</span>
            <small>${escapeHtml(item.meta.label)} · Revise ${escapeHtml(item.doc.prev)} → ${escapeHtml(item.detail.revision || "-")} · ${escapeHtml(item.detail.dueDate)} · ${escapeHtml(priorityLabel(item.detail.priority))} · ${item.detail.files?.length || 0} ไฟล์</small>
          </article>
        `).join("")}
      </div>
    </div>
  `;

  openModal({
    title: "ยืนยันการส่งงาน",
    body,
    actions: [
      { label: "แก้ไข", className: "secondary-button" },
      {
        label: "✓ ยืนยันส่งงาน",
        className: "primary-button",
        onClick: async (close) => {
          await submitConfirmed(view, form);
          close();
        },
      },
    ],
  });
}

async function submitConfirmed(view, form) {
  syncVisibleDrawingRows(view);
  syncSelectedDrawingDetails(view);
  const requestType = getSelectedRequestType(form);
  const batchNo = `BATCH-${Date.now()}`;
  const rows = selectedDrawingRows(view);
  const created = [];
  for (const [itemIndex, item] of rows.entries()) {
    const request = await createRequest({
      title: `${selectedProject.name} - ${item.doc.no}`,
      requestType,
      projectCode: selectedProject.id,
      projectName: selectedProject.name,
      drawingNo: item.doc.no,
      drawingName: item.doc.name,
      kwp: selectedProject.kwp,
      priority: item.detail.priority,
      dueDate: item.detail.dueDate,
      revisionReason: item.detail.revision || "-",
      description: [
        `Batch: ${batchNo}`,
        `Batch item: AUTO-${String(itemIndex + 1).padStart(2, "0")}`,
        `Request type: ${requestType}`,
        `Category: ${item.meta.label}`,
        `Previous revision: ${item.doc.prev}`,
        `New revision: ${item.detail.revision || "-"}`,
        `Reference link: ${item.detail.referenceLink || "-"}`,
        `Attached files: ${item.detail.files?.map((file) => file.name).join(", ") || "-"}`,
        item.detail.description || "",
      ].join("\n"),
    }, item.detail.files || []);
    created.push(request);
  }
  showToast(`ส่งงานสำเร็จ ${created.length} รายการ`, "success");
  location.hash = "#/track";
}

function getSelectedRequestType(form) {
  return new FormData(form).get("requestType") || "";
}

function openAddProjectModal(view) {
  openProjectCatalogModal(view);
}

function openEditProjectModal(view) {
  if (!selectedProject) return;
  openProjectCatalogModal(view, selectedProject);
}

function openProjectCatalogModal(view, project = null) {
  const requestType = getSelectedRequestType(view.querySelector("#drawing-submit-form"));
  if (!requestType) {
    showToast("กรุณาเลือกประเภทงานก่อนเพิ่มหมวด Drawing", "warning");
    return;
  }
  const initialDocs = project ? currentTypeDocs(project, requestType) : {};
  const body = `
    <form id="new-project-form" class="new-project-form">
      <div class="submit-kicker">ประเภทงาน: ${escapeHtml(requestType)}</div>
      <label class="field"><span>ชื่อโครงการ <b class="req">*</b></span><input name="name" type="text" required value="${escapeHtml(project?.name || "")}" /></label>
      <div class="form-grid">
        <label class="field"><span>ขนาด Solar (kWp)</span><input name="kwp" type="text" placeholder="500" value="${escapeHtml((project?.kwp || "").replace(" kWp", ""))}" /></label>
        <label class="field"><span>Google Maps link</span><input name="location" type="text" value="${escapeHtml(project?.location || "")}" /></label>
      </div>
      <div class="new-doc-picker">
        <span>สร้างหมวดและรายการ Drawing สำหรับประเภทงานนี้</span>
        <div class="new-doc-tabs">
          ${renderProjectDocTabs(initialDocs)}
          <button class="category-pill add-category-pill project-add-category" data-add-project-category type="button">+ เพิ่มหมวด</button>
        </div>
        <div class="custom-category-form" data-custom-category-form hidden>
          <input data-new-category-short type="text" maxlength="4" placeholder="รหัส เช่น SP" />
          <input data-new-category-label type="text" placeholder="ชื่อหมวด" />
          <button class="secondary-button" data-save-project-category type="button">เพิ่ม</button>
          <button class="icon-button" data-cancel-project-category type="button" aria-label="Cancel custom category">×</button>
        </div>
      </div>
      <div class="new-doc-panel-empty" ${Object.keys(initialDocs).length ? "hidden" : ""}>กด “+ เพิ่มหมวด” เพื่อสร้างหมวดแรก</div>
      ${renderProjectDocPanels(initialDocs)}
    </form>
  `;
  openModal({
    title: project ? "แก้ไขหมวด / รายการ Drawing" : "เพิ่มโครงการใหม่",
    body,
    actions: [
      { label: "ยกเลิก", className: "secondary-button" },
      {
        label: project ? "บันทึกการแก้ไข" : "บันทึกโครงการ",
        className: "primary-button",
        onClick: (close) => {
          const form = document.querySelector("#new-project-form");
          if (!form.reportValidity()) return;
          const data = serializeForm(form);
          const docs = collectNewProjectDocs(form);
          const savedProject = project || { id: `p${Date.now()}`, docsByType: {} };
          savedProject.name = data.name;
          savedProject.kwp = data.kwp ? `${data.kwp} kWp` : "-";
          savedProject.location = data.location || "#";
          setCurrentTypeDocs(savedProject, requestType, docs);
          if (!project) projects = [savedProject, ...projects];
          close();
          pickProject(view, savedProject.id);
        },
      },
    ],
  });
  bindNewProjectRows(document.querySelector("#new-project-form"));
}

function renderProjectDocTabs(docs) {
  return Object.keys(docs).filter((key) => categoryMeta[key]).map((key) => {
    const meta = categoryMeta[key];
    return `<button class="category-pill new-doc-tab" data-doc-tab="${key}" type="button">${escapeHtml(meta.short)} ${escapeHtml(meta.label)}</button>`;
  }).join("");
}

function renderProjectDocPanels(docs) {
  return Object.keys(docs).filter((key) => categoryMeta[key]).map((key) => renderProjectDocPanel(key, docs[key])).join("");
}

function renderProjectDocPanel(category, docs = []) {
  const meta = categoryMeta[category];
  return `
    <div class="new-doc-block" data-doc-panel="${category}" hidden>
      <div class="new-doc-heading">
        <strong>${escapeHtml(meta.label)}</strong>
        <div class="new-doc-actions">
          <button class="secondary-button add-doc-row" data-add-doc="${category}" type="button">+ เพิ่มบรรทัด</button>
          <button class="secondary-button danger-button" data-delete-category="${category}" type="button">ลบหมวด</button>
        </div>
      </div>
      <div class="new-doc-list" data-doc-list="${category}">
        ${(docs.length ? docs : [{}]).map((doc) => renderNewDocRow(category, doc)).join("")}
      </div>
    </div>
  `;
}

function renderNewDocRow(category, doc = {}) {
  const meta = categoryMeta[category];
  return `
    <div class="doc-input-row" data-doc-row="${category}">
      <input data-doc-no type="text" placeholder="${escapeHtml(meta.short)}001-XXX" value="${escapeHtml(doc.no || "")}" />
      <input data-doc-name type="text" placeholder="Drawing Name" value="${escapeHtml(doc.name || "")}" />
      <button class="icon-button remove-doc-row" type="button" aria-label="Remove drawing row">×</button>
    </div>
  `;
}

function bindNewProjectRows(form) {
  form.addEventListener("click", (event) => {
    const tabButton = event.target.closest("[data-doc-tab]");
    if (tabButton) {
      activateNewProjectCategory(form, tabButton.dataset.docTab);
      return;
    }

    if (event.target.closest("[data-add-project-category]")) {
      const customForm = form.querySelector("[data-custom-category-form]");
      customForm.hidden = false;
      customForm.querySelector("[data-new-category-short]").focus();
      return;
    }

    if (event.target.closest("[data-cancel-project-category]")) {
      resetProjectCategoryForm(form);
      return;
    }

    if (event.target.closest("[data-save-project-category]")) {
      addProjectCategory(form);
      return;
    }

    const addButton = event.target.closest("[data-add-doc]");
    if (addButton) {
      const category = addButton.dataset.addDoc;
      form.querySelector(`[data-doc-list="${category}"]`).insertAdjacentHTML("beforeend", renderNewDocRow(category));
      return;
    }

    const deleteCategoryButton = event.target.closest("[data-delete-category]");
    if (deleteCategoryButton) {
      const category = deleteCategoryButton.dataset.deleteCategory;
      form.querySelector(`[data-doc-tab="${category}"]`)?.remove();
      form.querySelector(`[data-doc-panel="${category}"]`)?.remove();
      const nextTab = form.querySelector("[data-doc-tab]");
      if (nextTab) {
        activateNewProjectCategory(form, nextTab.dataset.docTab);
      } else {
        form.querySelector(".new-doc-panel-empty").hidden = false;
      }
      return;
    }

    const removeButton = event.target.closest(".remove-doc-row");
    if (!removeButton) return;
    const row = removeButton.closest(".doc-input-row");
    const list = row.parentElement;
    if (list.querySelectorAll(".doc-input-row").length === 1) {
      row.querySelectorAll("input").forEach((input) => input.value = "");
      return;
    }
    row.remove();
  });
  const firstTab = form.querySelector("[data-doc-tab]");
  if (firstTab) activateNewProjectCategory(form, firstTab.dataset.docTab);
}

function activateNewProjectCategory(form, category) {
  form.querySelectorAll("[data-doc-tab]").forEach((item) => {
    item.className = "category-pill new-doc-tab";
  });
  const button = form.querySelector(`[data-doc-tab="${category}"]`);
  button?.classList.add(categoryMeta[category].className);
  form.querySelectorAll("[data-doc-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.docPanel !== category;
  });
  form.querySelector(".new-doc-panel-empty").hidden = true;
}

function addProjectCategory(form) {
  const customForm = form.querySelector("[data-custom-category-form]");
  const shortInput = customForm.querySelector("[data-new-category-short]");
  const labelInput = customForm.querySelector("[data-new-category-label]");
  const short = shortInput.value.trim().toUpperCase();
  const label = labelInput.value.trim();
  if (!short || !label) {
    showToast("กรุณากรอกรหัสหมวดและชื่อหมวด", "warning");
    return;
  }

  const category = makeCategoryKey();
  categoryMeta[category] = { label, short, className: "ao" };
  form.querySelector("[data-add-project-category]").insertAdjacentHTML(
    "beforebegin",
    `<button class="category-pill new-doc-tab" data-doc-tab="${category}" type="button">${escapeHtml(short)} ${escapeHtml(label)}</button>`
  );
  form.insertAdjacentHTML("beforeend", renderProjectDocPanel(category));
  resetProjectCategoryForm(form);
  activateNewProjectCategory(form, category);
}

function resetProjectCategoryForm(form) {
  const customForm = form.querySelector("[data-custom-category-form]");
  customForm.hidden = true;
  customForm.querySelectorAll("input").forEach((input) => input.value = "");
}

function collectNewProjectDocs(form) {
  return Object.fromEntries(
    Array.from(form.querySelectorAll("[data-doc-list]")).map((list) => {
      const category = list.dataset.docList;
      const rows = Array.from(form.querySelectorAll(`[data-doc-row="${category}"]`));
      const docs = rows
        .map((row) => ({
          no: row.querySelector("[data-doc-no]").value.trim(),
          name: row.querySelector("[data-doc-name]").value.trim(),
          prev: "-",
        }))
        .filter((doc) => doc.no && doc.name);
      return [category, docs];
    })
  );
}

function confirmRow(label, value) {
  return `<div class="confirm-row"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`;
}

function priorityLabel(priority) {
  return { Normal: "ปกติ", Urgent: "เร่งด่วน", Critical: "เร่งด่วนมาก" }[priority] || priority;
}
