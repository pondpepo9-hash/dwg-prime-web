export const appConfig = {
  app: {
    name: "PPG Drawing e-Service",
    version: "1.0.0",
    defaultRoute: "/dashboard",
  },
  azure: {
    clientId: "8afc41c2-6018-4f5e-9175-fe9613d0e5ec",
    tenantId: "2ca2640f-6b35-45d1-930b-9b4ee11fb711",
    authority: "https://login.microsoftonline.com/2ca2640f-6b35-45d1-930b-9b4ee11fb711",
    redirectUri: window.location.hostname === "dwgppg.github.io"
      ? "https://dwgppg.github.io/Dwg-eservice/"
      : window.location.origin + window.location.pathname,
    allowedDomain: "primepower.co.th",
    scopes: [
      "User.Read",
      "Sites.ReadWrite.All",
      "Files.ReadWrite.All",
      "Chat.ReadWrite",
    ],
  },
  sharePoint: {
    hostname: "primepowertl.sharepoint.com",
    sitePath: "/sites/DrawingDepartment",
    driveName: "Documents",
    uploadFolder: "DrawingRequests",
  },
  teams: {
    webhookUrl: "",
  },
  powerAutomate: {
    requestNotificationUrl: "",
  },
  features: {
    mockWhenOffline: true,
    enableDarkMode: true,
  },
};
