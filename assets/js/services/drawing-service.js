import { state } from "../state.js";
import { appConfig } from "../../../config/config.js";
import { ensureDriveFolder, uploadDriveFile } from "../graph.js?v=delivery-flow-2";
import { ensureSite } from "../sharepoint.js";

export function getDrawingNumbers(projectCode) {
  return state.masterData.drawingNumbers.filter((item) => !projectCode || item.ProjectCode === projectCode);
}

export function getDrawingNames(drawingNo) {
  return state.masterData.drawingNames.filter((item) => !drawingNo || item.DrawingNo === drawingNo);
}

export function getDrawingTeam() {
  return state.masterData.team.filter((member) => member.Active !== false);
}

export async function uploadRequestFiles(requestNo, files = []) {
  if (!files.length) return [];
  const siteId = await ensureSite();
  const folder = `${appConfig.sharePoint.uploadFolder}/${requestNo}`;
  await ensureDriveFolder(siteId, folder);
  return Promise.all(Array.from(files).map((file) => uploadDriveFile(siteId, folder, file)));
}

export async function ensureRequestFolder(requestNo) {
  const siteId = await ensureSite();
  const folder = `${appConfig.sharePoint.uploadFolder}/${requestNo}`;
  return ensureDriveFolder(siteId, folder);
}
