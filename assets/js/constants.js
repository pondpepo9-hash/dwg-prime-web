export const STATUS = {
  PENDING: "pending",
  PENDING_MANAGER_APPROVAL: "pending_manager_approval",
  APPROVED: "approved",
  WORKING: "working",
  DELIVERED: "delivered",
  PENDING_REQUESTER_REVIEW: "pending_requester_review",
  DONE: "done",
  CANCELLED: "cancelled",
  REJECTED: "rejected",
};

export const STATUS_LABELS = {
  [STATUS.PENDING]: "รอฝ่ายแบบรับงาน",
  [STATUS.PENDING_MANAGER_APPROVAL]: "รอผู้จัดการอนุมัติ",
  [STATUS.APPROVED]: "อนุมัติแล้ว พร้อมเริ่มงาน",
  [STATUS.WORKING]: "กำลังทำงาน",
  [STATUS.DELIVERED]: "รอผู้จัดการตรวจส่งมอบ",
  [STATUS.PENDING_REQUESTER_REVIEW]: "รอผู้ส่งคำร้องตรวจสอบ",
  [STATUS.DONE]: "ส่งออกแล้ว / เสร็จสิ้น",
  [STATUS.CANCELLED]: "ยกเลิก",
  [STATUS.REJECTED]: "ไม่อนุมัติ",
};

export const REQUEST_TYPES = ["ขอแบบใหม่", "แก้ไขแบบ", "คัดลอกแบบ", "ยกเลิกแบบ"];
export const PRIORITIES = ["ปกติ", "เร่งด่วน", "เร่งด่วนมาก"];

export const NAV_ITEMS = [
  { route: "/dashboard", label: "ภาพรวม", icon: "01", roles: ["admin", "manager", "requester", "designer", "viewer"] },
  { route: "/submit", label: "ส่งคำร้อง", icon: "02", roles: ["requester", "admin"] },
  { route: "/track", label: "ติดตามงาน", icon: "03", roles: ["admin", "manager", "requester", "designer", "viewer"] },
  { route: "/admin", label: "รับงาน / อนุมัติ", icon: "04", roles: ["admin", "manager", "designer"] },
  { route: "/report", label: "รายงาน", icon: "05", roles: ["admin", "manager"] },
  { route: "/guide", label: "คู่มือ", icon: "06", roles: ["admin", "manager", "requester", "designer"] },
];

export const PAGE_TITLES = {
  "/dashboard": "ภาพรวมงาน Drawing",
  "/submit": "ส่งคำร้อง Drawing",
  "/track": "ติดตามคำร้อง",
  "/admin": "รับงานและอนุมัติ",
  "/sendwork": "คิวงานฝ่ายแบบ",
  "/review": "คิวงานฝ่ายแบบ",
  "/report": "รายงาน",
  "/guide": "คู่มือการใช้งาน",
};
