import { acquireToken } from "./auth.js";

const GRAPH_ROOT = "https://graph.microsoft.com/v1.0";

export async function graphFetch(path, options = {}) {
  const token = await acquireToken();
  if (!token) throw new Error("Missing Microsoft Graph access token");

  const response = await fetch(`${GRAPH_ROOT}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Graph API error ${response.status}: ${detail}`);
  }

  if (response.status === 204) return null;
  return response.json();
}

export function getMe() {
  return graphFetch("/me");
}

export function getSiteByPath(hostname, sitePath) {
  return graphFetch(`/sites/${hostname}:${sitePath}`);
}

export function listItems(siteId, listName, query = "?expand=fields") {
  return graphFetch(`/sites/${siteId}/lists/${listName}/items${query}`);
}

export function createListItem(siteId, listName, fields) {
  return graphFetch(`/sites/${siteId}/lists/${listName}/items`, {
    method: "POST",
    body: JSON.stringify({ fields }),
  });
}

export function updateListItem(siteId, listName, itemId, fields) {
  return graphFetch(`/sites/${siteId}/lists/${listName}/items/${itemId}/fields`, {
    method: "PATCH",
    body: JSON.stringify(fields),
  });
}

export async function uploadDriveFile(siteId, folder, file) {
  const token = await acquireToken();
  if (!token) throw new Error("Missing Microsoft Graph access token");
  const path = `${GRAPH_ROOT}/sites/${siteId}/drive/root:/${folder}/${encodeURIComponent(file.name)}:/content`;
  const response = await fetch(path, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": file.type || "application/octet-stream",
    },
    body: file,
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Graph upload error ${response.status}: ${detail}`);
  }

  return response.json();
}

export async function ensureDriveFolder(siteId, folderPath) {
  const token = await acquireToken();
  if (!token) throw new Error("Missing Microsoft Graph access token");
  const segments = String(folderPath || "").split("/").filter(Boolean);
  let parentPath = "";
  let latest = null;

  for (const segment of segments) {
    const parentEndpoint = parentPath
      ? `${GRAPH_ROOT}/sites/${siteId}/drive/root:/${parentPath}:/children`
      : `${GRAPH_ROOT}/sites/${siteId}/drive/root/children`;
    const response = await fetch(parentEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: segment,
        folder: {},
        "@microsoft.graph.conflictBehavior": "fail",
      }),
    });

    if (response.ok) latest = await response.json();
    else if (response.status !== 409) {
      const detail = await response.text();
      throw new Error(`Graph folder error ${response.status}: ${detail}`);
    }
    parentPath = [...parentPath.split("/").filter(Boolean), encodeURIComponent(segment)].join("/");
  }
  return latest;
}
