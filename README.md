# PPG Drawing e-Service

Static Single Page Web App สำหรับ workflow คำร้อง Drawing โดยใช้ Microsoft 365, Microsoft Graph API และ SharePoint Lists เป็นแหล่งข้อมูลหลัก ออกแบบให้ deploy บน GitHub Pages ได้โดยไม่ต้อง build step

## Deploy บน GitHub Pages

1. แก้ค่าใน `config/config.js` ให้ตรงกับ Azure AD App, SharePoint Site และ Flow URL
2. Commit โฟลเดอร์นี้ขึ้น GitHub repository
3. ไปที่ repository `Settings > Pages`
4. เลือก `Deploy from a branch`
5. เลือก branch เช่น `main` และ folder `/root`
6. เปิด URL ของ GitHub Pages ที่ได้ เช่น `https://org.github.io/ppg-drawing-eservice/`

ถ้า repository ไม่ได้อยู่ที่ root domain ให้ใช้ relative path ตามที่โปรเจกต์นี้ตั้งไว้แล้ว (`./assets/...`) จึงรันบน GitHub Pages subpath ได้

## Azure Redirect URI

ใน Microsoft Entra ID / Azure AD:

1. ไปที่ `App registrations`
2. สร้างหรือเลือกแอปของระบบนี้
3. เปิด `Authentication`
4. เพิ่ม Platform เป็น `Single-page application`
5. เพิ่ม Redirect URI:
   - Local test: `http://localhost:8080/`
   - GitHub Pages: `https://<org-or-user>.github.io/<repo>/`
6. เปิด `Access tokens` และ `ID tokens` ถ้า tenant policy ต้องการ
7. นำ `Application (client) ID` และ `Directory (tenant) ID` ไปใส่ใน `config/config.js`

## Microsoft Graph Permissions

แนะนำใช้ Delegated permissions:

- `User.Read`
- `Sites.Read.All`
- `Sites.ReadWrite.All`
- `Files.ReadWrite.All`
- `offline_access`

สำหรับ production ควรใช้ least privilege ตาม governance ขององค์กร ถ้าจำกัด SharePoint เฉพาะ site ได้ ให้พิจารณา `Sites.Selected` ร่วมกับการ grant permission ที่ site นั้นโดย admin

## SharePoint Lists

สร้าง Lists เหล่านี้ใน SharePoint site:

- `DrawingRequests`
- `ProjectList`
- `DrawingNumberList`
- `DrawingNameList`
- `KwpList`
- `DrawingTeam`
- `AuditLog`

### DrawingRequests Columns

- `Title` Single line text
- `RequestNo` Single line text
- `RequestType` Choice
- `ProjectCode` Single line text
- `ProjectName` Single line text
- `DrawingNo` Single line text
- `DrawingName` Single line text
- `Kwp` Single line text
- `RequesterEmail` Single line text
- `RequesterName` Single line text
- `ApproverLv1Email` Single line text
- `ApproverLv2Email` Single line text
- `AssignedToEmail` Single line text
- `ReviewerEmail` Single line text
- `Status` Choice
- `Priority` Choice
- `DueDate` Date and time
- `Description` Multiple lines text
- `RevisionReason` Multiple lines text
- `AttachmentLinks` Multiple lines text
- `SubmittedAt` Date and time
- `ApprovedLv1At` Date and time
- `ApprovedLv2At` Date and time
- `DeliveredAt` Date and time
- `DoneAt` Date and time

Workflow การเริ่มงาน: เมื่อมอบหมายผู้รับผิดชอบ ระบบจะตั้งสถานะเป็น
`pending_manager_approval` และผู้รับผิดชอบจะยังเริ่มงานไม่ได้ จนกว่าผู้จัดการ
จะอนุมัติเป็น `approved` ระบบบันทึกผู้อนุมัติใน `ApproverLv2Email` และเวลาใน
`ApprovedLv2At` เพื่อใช้เป็นหลักฐาน Audit

Workflow การส่งมอบ: เมื่อฝ่ายแบบแนบไฟล์และส่งงาน ระบบจะตั้งสถานะเป็น
`delivered` ซึ่งหมายถึงรอผู้จัดการตรวจส่งมอบ ผู้จัดการสามารถส่งกลับเป็น
`working` เพื่อแก้ไข หรืออนุมัติส่งออกเป็น `done` งานจึงจะปิดและย้ายไปประวัติ

### Master Lists

`ProjectList`: `Title`, `ProjectCode`, `ProjectName`, `Active`

`DrawingNumberList`: `Title`, `DrawingNo`, `ProjectCode`, `Active`

`DrawingNameList`: `Title`, `DrawingName`, `DrawingNo`, `Active`

`KwpList`: `Title`, `KwpCode`, `Description`, `Active`

`DrawingTeam`: `Title`, `DisplayName`, `Email`, `Role`, `Active`

`AuditLog`: `Title`, `RequestNo`, `Action`, `ActorEmail`, `ActorName`, `FromStatus`, `ToStatus`, `Comment`, `CreatedAt`

## Notifications

ตั้งค่าได้ 2 แบบใน `config/config.js`:

- Teams Incoming Webhook: ใส่ `teams.webhookUrl`
- Power Automate HTTP trigger: ใส่ `powerAutomate.requestNotificationUrl`

แนะนำให้ใช้ Power Automate สำหรับ production เพราะสามารถควบคุม template, approval card, retry และ audit เพิ่มเติมได้

## Local Run

ใช้ static server ตัวใดก็ได้ เช่น:

```powershell
python -m http.server 8080
```

แล้วเปิด `http://localhost:8080/`

## File Structure

โปรเจกต์แยกตามหน้าที่:

- `config/`: ค่า tenant, roles, schema SharePoint
- `assets/css/`: design tokens, layout, components, responsive และ dark mode
- `assets/js/`: app bootstrap, state, router, auth, Graph, SharePoint helpers
- `assets/js/components/`: UI reusable components
- `assets/js/pages/`: render และ interaction ของแต่ละหน้า
- `assets/js/services/`: business logic และ data operations
