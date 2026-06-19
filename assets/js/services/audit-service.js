import { lists, fields } from "../../../config/schema.js";
import { addItem } from "../sharepoint.js";
import { state } from "../state.js";

export async function writeAudit({ requestNo, action, fromStatus, toStatus, comment }) {
  const user = state.user || {};
  const item = {
    [fields.audit.title]: `${requestNo} ${action}`,
    [fields.audit.requestNo]: requestNo,
    [fields.audit.action]: action,
    [fields.audit.actorEmail]: user.email || "offline",
    [fields.audit.actorName]: user.name || "Offline User",
    [fields.audit.fromStatus]: fromStatus || "",
    [fields.audit.toStatus]: toStatus || "",
    [fields.audit.comment]: comment || "",
    [fields.audit.createdAt]: new Date().toISOString(),
  };

  try {
    return await addItem(lists.auditLog, item);
  } catch {
    return item;
  }
}
