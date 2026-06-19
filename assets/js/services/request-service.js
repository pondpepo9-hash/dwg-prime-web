import { appConfig } from "../../../config/config.js";
import { lists, fields } from "../../../config/schema.js";
import { STATUS } from "../constants.js?v=manager-delivery-approval-1";
import { addItem, getListItems, patchItem } from "../sharepoint.js";
import { setRequests, state, updateRequest } from "../state.js";
import { uid } from "../utils.js";
import { writeAudit } from "./audit-service.js";
import { ensureRequestFolder, uploadRequestFiles } from "./drawing-service.js?v=delivery-flow-2";
import { isMockMode, persistMockRequests } from "./mock-data-service.js";

const sampleDue = (days) => new Date(Date.now() + 86400000 * days).toISOString();

export const sampleRequests = [
  {
    id: "offline-1",
    requestNo: "REQ-20260616-1201",
    title: "IRPC Rayong Solar Rooftop - E001-SLD",
    requestType: "เขียนแบบก่อสร้าง",
    projectCode: "IRPC-RY",
    projectName: "IRPC Rayong Solar Rooftop",
    drawingNo: "E001-SLD",
    drawingName: "Single Line Diagram",
    kwp: "1,000 kWp",
    requesterName: "Demo User",
    requesterEmail: "demo@ppg.example",
    assignedToName: "นาย ภานุวัฒน์ พันโน (ยอร์ช)",
    status: STATUS.WORKING,
    priority: "Urgent",
    dueDate: sampleDue(1),
    attachmentLinks: "https://drive.google.com/",
    description: "Reference link: https://drive.google.com/",
    submittedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "offline-2",
    requestNo: "REQ-20260616-2042",
    title: "IRPC Rayong Solar Rooftop - C001-FND",
    requestType: "เขียนแบบก่อสร้าง",
    projectCode: "IRPC-RY",
    projectName: "IRPC Rayong Solar Rooftop",
    drawingNo: "C001-FND",
    drawingName: "Foundation Plan",
    kwp: "1,000 kWp",
    requesterName: "Demo User",
    requesterEmail: "demo@ppg.example",
    status: STATUS.DELIVERED,
    priority: "Normal",
    dueDate: sampleDue(0),
    attachmentLinks: "https://onedrive.live.com/",
    description: "Reference link: https://onedrive.live.com/",
    submittedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: "offline-3",
    requestNo: "REQ-20260617-1003",
    title: "BEM - CP-001",
    requestType: "เขียนแบบ Proposal",
    projectCode: "BEM",
    projectName: "BEM",
    drawingNo: "CP-001",
    drawingName: "Concept Layout",
    kwp: "500 kWp",
    requesterName: "Demo User",
    requesterEmail: "demo@ppg.example",
    status: STATUS.WORKING,
    priority: "Normal",
    dueDate: sampleDue(5),
    attachmentLinks: "",
    description: "Reference link: -",
    submittedAt: new Date().toISOString(),
  },
  {
    id: "offline-4",
    requestNo: "REQ-20260617-1004",
    title: "BEM - A1-001",
    requestType: "ขออนุญาตก่อสร้าง",
    projectCode: "BEM",
    projectName: "BEM",
    drawingNo: "A1-001",
    drawingName: "อ.1",
    kwp: "500 kWp",
    requesterName: "Demo User",
    requesterEmail: "demo@ppg.example",
    status: STATUS.WORKING,
    priority: "Critical",
    dueDate: sampleDue(-2),
    attachmentLinks: "",
    description: "Reference link: -",
    submittedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: "offline-5",
    requestNo: "REQ-20260617-1005",
    title: "PTT Solar Farm Khon Kaen - M001-RCK",
    requestType: "As-Built Drawing",
    projectCode: "PTT-KK",
    projectName: "PTT Solar Farm Khon Kaen",
    drawingNo: "M001-RCK",
    drawingName: "Racking System Detail",
    kwp: "2,000 kWp",
    requesterName: "Demo User",
    requesterEmail: "demo@ppg.example",
    status: STATUS.DONE,
    priority: "Normal",
    dueDate: sampleDue(-1),
    attachmentLinks: "https://sharepoint.com/",
    description: "Reference link: https://sharepoint.com/",
    submittedAt: new Date(Date.now() - 86400000 * 6).toISOString(),
    doneAt: new Date().toISOString(),
  },
  {
    id: "offline-6",
    requestNo: "REQ-20260617-1006",
    title: "PTT Solar Farm Khon Kaen - E002-PVA",
    requestType: "เขียนแบบก่อสร้าง",
    projectCode: "PTT-KK",
    projectName: "PTT Solar Farm Khon Kaen",
    drawingNo: "E002-PVA",
    drawingName: "PV Array Layout",
    kwp: "2,000 kWp",
    requesterName: "Demo User",
    requesterEmail: "demo@ppg.example",
    status: STATUS.CANCELLED,
    priority: "Urgent",
    dueDate: sampleDue(2),
    attachmentLinks: "",
    description: "Reference link: -",
    submittedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: "offline-7",
    requestNo: "REQ-20260617-1007",
    title: "Central Rama Solar - GE001",
    requestType: "อื่นๆ",
    projectCode: "CENTRAL-RAMA",
    projectName: "Central Rama Solar",
    drawingNo: "GE001",
    drawingName: "Drawing Index",
    kwp: "750 kWp",
    requesterName: "Demo User",
    requesterEmail: "demo@ppg.example",
    status: STATUS.WORKING,
    priority: "Normal",
    dueDate: sampleDue(10),
    attachmentLinks: "",
    description: "Reference link: -",
    submittedAt: new Date().toISOString(),
  },
  {
    id: "offline-8",
    requestNo: "REQ-20260617-1008",
    title: "Factory A Rooftop - C002-STR",
    requestType: "เขียนแบบก่อสร้าง",
    projectCode: "FACTORY-A",
    projectName: "Factory A Rooftop",
    drawingNo: "C002-STR",
    drawingName: "Steel Structure Detail",
    kwp: "1,250 kWp",
    requesterName: "Demo User",
    requesterEmail: "demo@ppg.example",
    status: STATUS.DELIVERED,
    priority: "Urgent",
    dueDate: sampleDue(3),
    attachmentLinks: "https://example.com/factory-a",
    description: "Reference link: https://example.com/factory-a",
    submittedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "offline-9",
    requestNo: "REQ-20260617-1009",
    title: "Warehouse Solar - AB001",
    requestType: "As-Built Drawing",
    projectCode: "WH-SOLAR",
    projectName: "Warehouse Solar",
    drawingNo: "AB001",
    drawingName: "As-Built Electrical Layout",
    kwp: "900 kWp",
    requesterName: "Demo User",
    requesterEmail: "demo@ppg.example",
    status: STATUS.WORKING,
    priority: "Normal",
    dueDate: sampleDue(14),
    attachmentLinks: "",
    description: "Reference link: -",
    submittedAt: new Date().toISOString(),
  },
  {
    id: "offline-10",
    requestNo: "REQ-20260617-1010",
    title: "Hospital Solar - PM001",
    requestType: "ขออนุญาตก่อสร้าง",
    projectCode: "HOSPITAL-SOLAR",
    projectName: "Hospital Solar",
    drawingNo: "PM001",
    drawingName: "พค.1",
    kwp: "650 kWp",
    requesterName: "Demo User",
    requesterEmail: "demo@ppg.example",
    status: STATUS.WORKING,
    priority: "Critical",
    dueDate: sampleDue(-5),
    attachmentLinks: "",
    description: "Reference link: -",
    submittedAt: new Date(Date.now() - 86400000 * 8).toISOString(),
  },
];

export async function hydrateRequests() {
  if (isMockMode() && state.requests.length) return state.requests;
  try {
    const items = await getListItems(lists.requests);
    setRequests(items.length ? items.map(fromSharePoint) : sampleRequests);
  } catch (error) {
    if (!appConfig.features.mockWhenOffline) throw error;
    setRequests(sampleRequests);
  }
}

export async function createRequest(formData, files = []) {
  const user = state.user || {};
  const requestNo = uid();
  const request = {
    requestNo,
    title: formData.title,
    requestType: formData.requestType,
    projectCode: formData.projectCode,
    projectName: formData.projectName,
    drawingNo: formData.drawingNo,
    drawingName: formData.drawingName,
    kwp: formData.kwp,
    requesterEmail: user.email || formData.requesterEmail,
    requesterName: user.name || formData.requesterName,
    status: STATUS.PENDING,
    priority: formData.priority,
    dueDate: formData.dueDate,
    description: formData.description,
    revisionReason: formData.revisionReason || "",
    submittedAt: new Date().toISOString(),
  };
  request.statusHistory = [{
    action: "submit",
    fromStatus: "",
    toStatus: STATUS.PENDING,
    actorName: user.name || formData.requesterName || "ผู้ร้องขอ",
    actorEmail: user.email || formData.requesterEmail || "",
    comment: formData.description || "",
    createdAt: request.submittedAt,
  }];

  request.attachmentLinks = "";
  request.id = crypto.randomUUID();

  if (isMockMode() && files.length) {
    request.attachmentLinks = Array.from(files)
      .map((file) => `mock-upload/${requestNo}/${file.name}`)
      .join("\n");
  }

  if (!isMockMode()) {
    try {
      await ensureRequestFolder(requestNo);
    } catch {
      // Delivery upload retries folder creation if opening the folder failed.
    }
    try {
      const uploadedFiles = await uploadRequestFiles(requestNo, files);
      request.attachmentLinks = uploadedFiles.map((file) => file.webUrl).join("\n");
    } catch {
      request.attachmentLinks = "";
    }

    try {
      const created = await addItem(lists.requests, toSharePoint(request));
      request.id = created.id;
    } catch {
      request.id = crypto.randomUUID();
    }
  }

  setRequests([request, ...state.requests]);
  if (isMockMode()) persistMockRequests(state.requests);
  if (!isMockMode()) {
    await writeAudit({ requestNo, action: "submit", toStatus: STATUS.PENDING, comment: request.description });
    await notifyWorkflow("submit", request);
  }
  return request;
}

export async function transitionRequest(request, toStatus, action, patch = {}) {
  const previous = request.status;
  const actor = state.user || {};
  const historyEntry = {
    action,
    fromStatus: previous,
    toStatus,
    actorName: actor.name || "System",
    actorEmail: actor.email || "",
    comment: patch.comment || patch.cancellationReason || patch.rejectionReason || patch.returnReason || "",
    createdAt: new Date().toISOString(),
  };
  const next = {
    ...patch,
    status: toStatus,
    statusHistory: [...(request.statusHistory || []), historyEntry],
  };

  if (!isMockMode() && request.id && !String(request.id).startsWith("offline")) {
    try {
      await patchItem(lists.requests, request.id, toSharePoint(next));
    } catch {
      // Offline demo mode keeps the UI usable.
    }
  }

  updateRequest(request.requestNo, () => next);
  if (isMockMode()) persistMockRequests(state.requests);
  if (!isMockMode()) {
    await writeAudit({ requestNo: request.requestNo, action, fromStatus: previous, toStatus, comment: patch.comment });
    await notifyWorkflow(action, { ...request, ...next });
  }
}

export async function createRequestFromExisting(source, formData = {}) {
  const files = Array.isArray(formData.files) ? formData.files : [];
  const fileNames = files.map((file) => file?.name).filter(Boolean);
  const referenceLink = String(formData.referenceLink || "").trim();
  const request = await createRequest({
    title: source.title,
    requestType: source.requestType,
    projectCode: source.projectCode,
    projectName: source.projectName,
    drawingNo: source.drawingNo,
    drawingName: source.drawingName,
    kwp: source.kwp,
    requesterEmail: source.requesterEmail,
    requesterName: source.requesterName,
    priority: formData.priority || source.priority,
    dueDate: formData.dueDate || "",
    revisionReason: formData.newRevision || "",
    description: [
      `Previous revision: ${formData.previousRevision || "-"}`,
      `New revision: ${formData.newRevision || "-"}`,
      `Reference link: ${referenceLink || "-"}`,
      `Attached files: ${fileNames.length ? fileNames.join(", ") : "-"}`,
      formData.description || "",
    ].join("\n"),
  }, files);
  const reopenPatch = {
    parentRequestNo: source.requestNo,
    reopenedFromRequestNo: source.requestNo,
  };
  if (isMockMode() && (referenceLink || fileNames.length)) {
    reopenPatch.attachmentLinks = [
      referenceLink,
      ...fileNames.map((name) => `${request.requestNo}/${name}`),
    ].filter(Boolean).join("\n");
  }
  updateRequest(request.requestNo, () => reopenPatch);
  if (isMockMode()) persistMockRequests(state.requests);
  return state.requests.find((item) => item.requestNo === request.requestNo) || request;
}

async function notifyWorkflow(action, request) {
  const payload = {
    action,
    requestNo: request.requestNo,
    title: request.title,
    status: request.status,
    requester: request.requesterEmail,
    assignedTo: request.assignedToEmail,
    url: window.location.href.split("#")[0] + "#/track",
  };

  const flowUrl = appConfig.powerAutomate.requestNotificationUrl;
  const teamsUrl = appConfig.teams.webhookUrl;

  if (flowUrl) {
    await fetch(flowUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    return;
  }

  if (teamsUrl) {
    await fetch(teamsUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: `${action}: ${request.requestNo} - ${request.title} (${request.status})` }),
    });
  }
}

function fromSharePoint(item) {
  return {
    id: item.id,
    requestNo: item[fields.requests.requestNo],
    title: item[fields.requests.title],
    requestType: item[fields.requests.requestType],
    projectCode: item[fields.requests.projectCode],
    projectName: item[fields.requests.projectName],
    drawingNo: item[fields.requests.drawingNo],
    drawingName: item[fields.requests.drawingName],
    kwp: item[fields.requests.kwp],
    requesterEmail: item[fields.requests.requesterEmail],
    requesterName: item[fields.requests.requesterName],
    approverLv2Email: item[fields.requests.approverLv2Email],
    assignedToEmail: item[fields.requests.assignedToEmail],
    reviewerEmail: item[fields.requests.reviewerEmail],
    status: item[fields.requests.status],
    priority: item[fields.requests.priority],
    dueDate: item[fields.requests.dueDate],
    description: item[fields.requests.description],
    revisionReason: item[fields.requests.revisionReason],
    attachmentLinks: item[fields.requests.attachmentLinks],
    submittedAt: item[fields.requests.submittedAt],
    approvedLv2At: item[fields.requests.approvedLv2At],
    deliveredAt: item[fields.requests.deliveredAt],
    doneAt: item[fields.requests.doneAt],
    requesterReviewedAt: item[fields.requests.requesterReviewedAt],
    managerApprovedDeliveryAt: item[fields.requests.managerApprovedDeliveryAt],
    parentRequestNo: item[fields.requests.parentRequestNo],
    reopenedAsRequestNo: item[fields.requests.reopenedAsRequestNo],
    revisionNo: item[fields.requests.revisionNo],
    cancellationReason: item[fields.requests.cancellationReason],
    cancelledByName: item[fields.requests.cancelledByName],
    cancelledByEmail: item[fields.requests.cancelledByEmail],
    cancelledAt: item[fields.requests.cancelledAt],
  };
}

function toSharePoint(request) {
  return Object.fromEntries(
    Object.entries(fields.requests)
      .map(([localKey, spField]) => [spField, request[localKey]])
      .filter(([, value]) => value !== undefined)
  );
}
