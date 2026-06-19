import { state } from "../state.js";

const FALLBACK_DRAWING_TEAM = [
  { id: "fallback-manager-1", name: "นาย นรากร พันโกฏิ (ออย)", email: "narakorn.p@primepower.co.th", role: "Proposal Manager" },
  { id: "fallback-manager-2", name: "นาย จีรพัฒน์ อุทัยพรหม (ปุ๊)", email: "jeerapat.u@primepower.co.th", role: "Construction Manager" },
  { id: "fallback-manager-3", name: "นาย อาชัญ แสงเพลิง (บาส)", email: "archan.s@primepower.co.th", role: "Civil Manager" },
  { id: "fallback-1", name: "นาย ภานุวัฒน์ พันโน (ยอร์ช)", email: "phanuwat.p@primepower.co.th", role: "Electrical" },
  { id: "fallback-2", name: "นาย สฤษดิ์ ศรีบางไทร (ปอนด์)", email: "sarit.s@primepower.co.th", role: "Electrical" },
  { id: "fallback-3", name: "นางสาว จันทร์จิรา ผองพุทธ (แตงโม)", email: "janjira.p@primepower.co.th", role: "Electrical" },
  { id: "fallback-4", name: "นางสาว กชกร กุมลา (จ๋า)", email: "kotchakorn.k@primepower.co.th", role: "Civil" },
];

export function getDrawingTeamMembers() {
  const members = (state.masterData.team || [])
    .filter((member) => member.IsActive !== false && member.Active !== false)
    .map((member, index) => ({
      id: String(member.id || member.ID || `team-${index}`),
      name: member.DisplayName || member.Title0 || member.Title || member.name || member.Name || "",
      email: String(member.Email || member.email || "").trim(),
      role: member.Role || member.role || "",
    }))
    .filter((member) => member.name || member.email);

  const result = members.length ? members : FALLBACK_DRAWING_TEAM;
  return result;
}

export function assigneeName(request) {
  if (request.assignedToName) return request.assignedToName;
  const email = String(request.assignedToEmail || "").toLowerCase();
  if (!email) return "";
  return getDrawingTeamMembers().find((member) => member.email.toLowerCase() === email)?.name || request.assignedToEmail || "";
}
