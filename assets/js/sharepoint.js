import { appConfig } from "../../config/config.js";
import { lists } from "../../config/schema.js";
import { createListItem, getSiteByPath, listItems, updateListItem } from "./graph.js";
import { setState, state } from "./state.js";

export async function ensureSite() {
  if (state.siteId) return state.siteId;
  const site = await getSiteByPath(appConfig.sharePoint.hostname, appConfig.sharePoint.sitePath);
  setState({ siteId: site.id });
  return site.id;
}

export async function getListItems(listName) {
  const siteId = await ensureSite();
  const response = await listItems(siteId, listName);
  return (response.value || []).map((item) => ({ id: item.id, ...item.fields }));
}

export async function addItem(listName, fields) {
  const siteId = await ensureSite();
  const response = await createListItem(siteId, listName, fields);
  return { id: response.id, ...response.fields };
}

export async function patchItem(listName, itemId, fields) {
  const siteId = await ensureSite();
  return updateListItem(siteId, listName, itemId, fields);
}

export async function loadMasterData() {
  const [projects, drawingNumbers, drawingNames, kwp, team] = await Promise.all([
    getListItems(lists.projects),
    getListItems(lists.drawingNumbers),
    getListItems(lists.drawingNames),
    getListItems(lists.kwp),
    getListItems(lists.team),
  ]);

  setState({ masterData: { projects, drawingNumbers, drawingNames, kwp, team } });
  return state.masterData;
}
