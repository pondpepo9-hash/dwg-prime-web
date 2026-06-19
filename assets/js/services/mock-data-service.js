import { STATUS } from "../constants.js?v=manager-delivery-approval-1";
import { setRequests, setState, state } from "../state.js";

const STORAGE_KEY = "ppg-mock-requests-v1";
const USER_KEY = "ppg-mock-user-v1";

export const MOCK_USERS = [
  { id: "public-viewer", name: "บุคคลภายนอก / ผู้บริหาร", email: "", role: "viewer", roleLabel: "ดูภาพรวมและติดตามงาน · ไม่ต้องเข้าสู่ระบบ" },
  { id: "admin", name: "สริต ศรีบางไทร", email: "sarit.sr@primepower.co.th", role: "admin", roleLabel: "ผู้ดูแลและมอบหมายงาน" },
  { id: "manager-1", name: "นาย นรากร พันโกฏิ (ออย)", email: "narakorn.p@primepower.co.th", role: "manager", roleLabel: "ผู้จัดการแผนกเขียนแบบนำเสนอโครงการ", discipline: "Proposal" },
  { id: "manager-2", name: "นาย จีรพัฒน์ อุทัยพรหม (ปุ๊)", email: "jeerapat.u@primepower.co.th", role: "manager", roleLabel: "ผู้จัดการแผนกเขียนแบบก่อสร้าง", discipline: "Construction" },
  { id: "manager-3", name: "นาย อาชัญ แสงเพลิง (บาส)", email: "archan.s@primepower.co.th", role: "manager", roleLabel: "ผู้จัดการแผนกเขียนแบบโยธา", discipline: "Civil" },
  { id: "requester-1", name: "ณัฐชา วัฒนกิจ", email: "natcha.wa@primepower.co.th", role: "requester", roleLabel: "ผู้ร้องขอ" },
  { id: "requester-2", name: "พีรพล แสงทอง", email: "peerapol.sa@primepower.co.th", role: "requester", roleLabel: "ผู้ร้องขอ" },
  { id: "requester-3", name: "ชนากานต์ มีสุข", email: "chanakan.me@primepower.co.th", role: "requester", roleLabel: "ผู้ร้องขอ" },
  { id: "designer-1", name: "นาย ภานุวัฒน์ พันโน (ยอร์ช)", email: "phanuwat.p@primepower.co.th", role: "designer", roleLabel: "วิศวกรเขียนแบบอาวุโส · ไฟฟ้า", discipline: "Electrical" },
  { id: "designer-2", name: "นาย สฤษดิ์ ศรีบางไทร (ปอนด์)", email: "sarit.s@primepower.co.th", role: "designer", roleLabel: "วิศวกรเขียนแบบอาวุโส · ไฟฟ้า", discipline: "Electrical" },
  { id: "designer-3", name: "นางสาว จันทร์จิรา ผองพุทธ (แตงโม)", email: "janjira.p@primepower.co.th", role: "designer", roleLabel: "วิศวกรเขียนแบบอาวุโส · ไฟฟ้า", discipline: "Electrical" },
  { id: "designer-4", name: "นางสาว กชกร กุมลา (จ๋า)", email: "kotchakorn.k@primepower.co.th", role: "designer", roleLabel: "วิศวกรเขียนแบบ · โยธา", discipline: "Civil" },
];

const LEGACY_ASSIGNEES = [
  ["อนุชา", "anucha@primepower.co.th", "manager-1"],
  ["กิตติ", "kitti@primepower.co.th", "manager-2"],
  ["สุภาวดี", "supawadee@primepower.co.th", "manager-3"],
  ["ปกรณ์", "pakorn@primepower.co.th", "designer-1"],
  ["เมธา", "metha@primepower.co.th", "designer-2"],
  ["จิราพร", "jiraporn@primepower.co.th", "designer-3"],
  ["ธนพล", "tanapon@primepower.co.th", "designer-4"],
  ["นาย รวีพัฒน์ อุทัยพรหม (ปุ๋ย)", "raweepat.u@primepower.co.th", "manager-2"],
  ["นาย สุชาติ ศรีนาทไทร (ปอนด์)", "suchart.s@primepower.co.th", "designer-2"],
  ["นางสาว สันทริศรา ผองพุทธ (แตงโม)", "santarissara.p@primepower.co.th", "designer-3"],
];

export function initializeMockData(sampleRequests) {
  const requests = loadRequests() || buildSeedRequests(sampleRequests);
  const user = getStoredUser();
  setRequests(requests);
  setState({
    user,
    account: { username: user.email, name: user.name, mock: true },
    accessToken: null,
    masterData: {
      ...state.masterData,
      team: MOCK_USERS.filter((item) => ["designer", "manager"].includes(item.role)).map((item) => ({
        id: item.id,
        DisplayName: item.name,
        Email: item.email,
        Role: item.discipline,
        IsActive: true,
      })),
    },
  });
}

export function switchMockUser(userId) {
  const user = MOCK_USERS.find((item) => item.id === userId) || MOCK_USERS[0];
  localStorage.setItem(USER_KEY, user.id);
  setState({
    user,
    account: { username: user.email, name: user.name, mock: true },
  });
  return user;
}

export function persistMockRequests(requests) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
}

export function resetMockData(sampleRequests) {
  localStorage.removeItem(STORAGE_KEY);
  const requests = buildSeedRequests(sampleRequests);
  setRequests(requests);
  return requests;
}

export function isMockMode() {
  return true;
}

function getStoredUser() {
  const id = localStorage.getItem(USER_KEY);
  return MOCK_USERS.find((item) => item.id === id) || MOCK_USERS.find((item) => item.role === "viewer");
}

function loadRequests() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(parsed) && parsed.length ? migrateLegacyAssignees(parsed) : null;
  } catch {
    return null;
  }
}

function migrateLegacyAssignees(requests) {
  const legacyMap = new Map(LEGACY_ASSIGNEES.flatMap(([name, email, userId]) => {
    const user = MOCK_USERS.find((item) => item.id === userId);
    return user ? [[name, user], [email.toLowerCase(), user]] : [];
  }));
  let changed = false;
  const migrated = requests.map((request) => {
    const legacyKey = request.assignedToName || String(request.assignedToEmail || "").toLowerCase();
    const user = legacyMap.get(legacyKey);
    if (!user) return request;
    changed = true;
    return { ...request, assignedToName: user.name, assignedToEmail: user.email };
  });
  if (changed) localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
  return migrated;
}

function buildSeedRequests(sampleRequests) {
  const requesters = MOCK_USERS.filter((item) => item.role === "requester");
  const designers = MOCK_USERS.filter((item) => item.role === "designer");
  const manager = MOCK_USERS.find((item) => item.role === "manager");
  const admin = MOCK_USERS.find((item) => item.role === "admin");
  const statuses = [
    STATUS.WORKING,
    STATUS.PENDING_MANAGER_APPROVAL,
    STATUS.PENDING,
    STATUS.DELIVERED,
    STATUS.DONE,
    STATUS.CANCELLED,
    STATUS.PENDING,
    STATUS.WORKING,
    STATUS.PENDING_MANAGER_APPROVAL,
    STATUS.PENDING,
  ];
  const assignedIndexes = [0, 0, null, 2, 3, 1, null, 0, 1, null];

  const baseRequests = sampleRequests.map((request, index) => {
    const requester = requesters[index % requesters.length];
    const assignedIndex = assignedIndexes[index];
    const designer = assignedIndex === null ? null : designers[assignedIndex];
    const status = statuses[index];
    const scenario = seedScenario(status, request, requester, designer, manager, admin, index);
    return {
      ...request,
      ...scenario.patch,
      status,
      requesterName: requester.name,
      requesterEmail: requester.email,
      assignedToName: designer?.name || "",
      assignedToEmail: designer?.email || "",
      statusHistory: scenario.history,
    };
  });

  const extraSpecs = [
    ["REQ-20260520-2101", "Airport Cargo Solar", "E010-SLD", "MV Single Line Diagram", STATUS.REJECTED, 0, 1, "ขอบเขตระบบไฟฟ้ายังไม่ผ่านการอนุมัติงบประมาณ"],
    ["REQ-20260412-2102", "Mega Mall Chiang Mai", "A020-ROOF", "Roof Access Layout", STATUS.CANCELLED, 1, null, "ลูกค้าเปลี่ยนพื้นที่ติดตั้งและยกเลิกแบบเดิม"],
    ["REQ-20260308-2103", "Cold Storage Chonburi", "M014-RACK", "Racking Detail", STATUS.DONE, 2, 3, ""],
    ["REQ-20260610-2104", "University Solar Carpark", "C031-FND", "Canopy Foundation", STATUS.DELIVERED, 0, 2, ""],
    ["REQ-20260614-2105", "Data Center East", "E044-GND", "Grounding Layout", STATUS.WORKING, 1, 0, "ผู้จัดการส่งกลับแก้ไขค่า Ground Resistance"],
    ["REQ-20260618-2106", "Hotel Phuket Solar", "GE008-IDX", "Drawing Index", STATUS.PENDING, 2, null, ""],
  ];

  const extras = extraSpecs.map(([requestNo, projectName, drawingNo, drawingName, status, requesterIndex, designerIndex, reason], index) => {
    const requester = requesters[requesterIndex];
    const designer = designerIndex === null ? null : designers[designerIndex];
    const submittedAt = new Date(Date.now() - (index + 3) * 86400000).toISOString();
    const request = {
      id: `scenario-${index + 1}`,
      requestNo,
      title: `${projectName} - ${drawingNo}`,
      requestType: index % 2 ? "As-Built Drawing" : "เขียนแบบก่อสร้าง",
      projectCode: `SCN-${index + 1}`,
      projectName,
      drawingNo,
      drawingName,
      kwp: `${600 + index * 175} kWp`,
      requesterName: requester.name,
      requesterEmail: requester.email,
      assignedToName: designer?.name || "",
      assignedToEmail: designer?.email || "",
      status,
      priority: index % 3 === 0 ? "Urgent" : "Normal",
      dueDate: new Date(Date.now() + (index - 2) * 86400000).toISOString(),
      submittedAt,
      revisionReason: `Rev.${index + 1}`,
      description: `New revision: Rev.${index + 1}\nโครงการจำลองสำหรับทดสอบสถานการณ์`,
      attachmentLinks: status === STATUS.DONE || status === STATUS.DELIVERED ? `https://example.com/${requestNo}.pdf` : "",
    };
    const scenario = seedScenario(status, request, requester, designer, manager, admin, index + 10, reason);
    return { ...request, ...scenario.patch, statusHistory: scenario.history };
  });

  return [...baseRequests, ...extras];
}

function seedScenario(status, request, requester, designer, manager, admin, index, suppliedReason = "") {
  const submittedAt = request.submittedAt || new Date(Date.now() - (index + 2) * 86400000).toISOString();
  const event = (action, fromStatus, toStatus, actor, comment, hours) => ({
    action,
    fromStatus,
    toStatus,
    actorName: actor?.name || "System",
    actorEmail: actor?.email || "",
    comment: comment || "",
    createdAt: new Date(new Date(submittedAt).getTime() + hours * 3600000).toISOString(),
  });
  const history = [event("submit", "", STATUS.PENDING, requester, "ส่งคำร้องเข้าสู่ระบบ", 0)];
  const patch = {};
  if (status === STATUS.PENDING) return { patch, history };

  history.push(event("designer-accept", STATUS.PENDING, STATUS.PENDING_MANAGER_APPROVAL, designer || admin, `รับงานโดย ${designer?.name || admin?.name}`, 3));
  if (status === STATUS.PENDING_MANAGER_APPROVAL) return { patch, history };

  if (status === STATUS.REJECTED) {
    const reason = suppliedReason || "ข้อมูลขอบเขตงานและ Revision ยังไม่ครบถ้วน";
    history.push(event("manager-reject-start", STATUS.PENDING_MANAGER_APPROVAL, STATUS.REJECTED, manager, reason, 8));
    return { patch: { rejectionReason: reason, managerDecisionAt: history.at(-1).createdAt }, history };
  }

  history.push(event("manager-approve-start", STATUS.PENDING_MANAGER_APPROVAL, STATUS.APPROVED, manager, "อนุมัติให้เริ่มงาน", 8));
  history.push(event("start-work", STATUS.APPROVED, STATUS.WORKING, designer || admin, "เริ่มดำเนินการเขียนแบบ", 10));
  if (status === STATUS.WORKING) {
    if (suppliedReason) {
      history.push(event("manager-return-delivery", STATUS.DELIVERED, STATUS.WORKING, manager, suppliedReason, 30));
      patch.returnReason = suppliedReason;
    }
    return { patch, history };
  }

  if (status === STATUS.CANCELLED) {
    const reason = suppliedReason || "ผู้ร้องขอแจ้งยกเลิกเนื่องจากโครงการเปลี่ยนแผน";
    history.push(event("cancel-request", STATUS.WORKING, STATUS.CANCELLED, admin, reason, 20));
    return {
      patch: {
        cancellationReason: reason,
        cancelledByName: admin?.name,
        cancelledByEmail: admin?.email,
        cancelledAt: history.at(-1).createdAt,
      },
      history,
    };
  }

  history.push(event("submit-delivery", STATUS.WORKING, STATUS.DELIVERED, designer || admin, "ส่งไฟล์ให้ผู้จัดการตรวจ", 28));
  patch.deliveredAt = history.at(-1).createdAt;
  patch.deliveryNote = "ตรวจสอบไฟล์และ Title Block ครบถ้วนแล้ว";
  if (status === STATUS.DELIVERED) return { patch, history };

  history.push(event("manager-approve-delivery", STATUS.DELIVERED, STATUS.DONE, manager, "อนุมัติส่งออก", 34));
  patch.doneAt = history.at(-1).createdAt;
  return { patch, history };
}
