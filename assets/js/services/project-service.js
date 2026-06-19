import { state } from "../state.js";

export function getActiveProjects() {
  return state.masterData.projects.filter((project) => project.Active !== false);
}

export function findProject(projectCode) {
  return getActiveProjects().find((project) => project.ProjectCode === projectCode);
}
