const listeners = new Set();

export const state = {
  user: null,
  account: null,
  accessToken: null,
  siteId: null,
  lists: {},
  requests: [],
  masterData: {
    projects: [],
    drawingNumbers: [],
    drawingNames: [],
    kwp: [],
    team: [],
  },
  loading: false,
  currentRoute: "/dashboard",
  theme: localStorage.getItem("ppg-theme") || "light",
};

export function setState(patch) {
  Object.assign(state, patch);
  listeners.forEach((listener) => listener(state));
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setRequests(requests) {
  setState({ requests });
  localStorage.setItem("ppg-mock-requests-v1", JSON.stringify(requests));
}

export function updateRequest(requestNo, updater) {
  const requests = state.requests.map((request) =>
    request.requestNo === requestNo ? { ...request, ...updater(request) } : request
  );
  setRequests(requests);
}
