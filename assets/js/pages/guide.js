import { STATUS } from "../constants.js?v=manager-delivery-approval-1";

const workflowSteps = [
  {
    number: "1",
    title: "ส่งคำร้อง Drawing",
    owner: "ผู้ร้องขอ",
    text: "เลือกโครงการ ประเภทงาน รายการ Drawing, Revision, กำหนดส่ง และแนบข้อมูลอ้างอิงให้ครบ ระบบจะสร้างเลขคำร้องและโฟลเดอร์งานให้อัตโนมัติ",
  },
  {
    number: "2",
    title: "รับงาน",
    owner: "ผู้เขียนแบบ / ผู้ดูแล",
    text: "ผู้เขียนแบบสามารถกดรับงานเองจากแถบ “รับงาน” หรือผู้ดูแลเลือกมอบหมายให้คนที่เหมาะสม เมื่อมีผู้รับงานแล้วสถานะจะเปลี่ยนเป็นรอผู้จัดการอนุมัติ",
  },
  {
    number: "3",
    title: "อนุมัติให้เริ่มงาน",
    owner: "ผู้จัดการ",
    text: "ตรวจสอบขอบเขตงาน ผู้รับผิดชอบ Revision และกำหนดส่ง ก่อนเลือกอนุมัติหรือไม่อนุมัติ โดยระบบบันทึกผู้อนุมัติและเวลาไว้สำหรับ Audit",
  },
  {
    number: "4",
    title: "ดำเนินงาน",
    owner: "ผู้รับผิดชอบ",
    text: "เริ่มทำงานได้หลังผู้จัดการอนุมัติเท่านั้น ระหว่างทำงานสามารถติดตามกำหนดส่งและเปลี่ยนสถานะตามความคืบหน้าได้",
  },
  {
    number: "5",
    title: "ส่งงานให้ผู้จัดการตรวจ",
    owner: "ผู้รับผิดชอบ",
    text: "เลือกเสร็จสิ้นเพื่อเปิดหน้าต่างส่งมอบ เพิ่มลิงก์หรือลากไฟล์ลงโฟลเดอร์งาน จากนั้นงานจะเข้าสู่สถานะรอผู้จัดการตรวจส่งมอบ ยังไม่ถูกส่งออกในขั้นตอนนี้",
  },
  {
    number: "6",
    title: "อนุมัติส่งออก",
    owner: "ผู้จัดการ",
    text: "เปิดแถบ “ตรวจและอนุมัติส่งมอบ” เพื่อตรวจไฟล์ Revision และรายละเอียด หากถูกต้องให้อนุมัติส่งออก งานจึงจะปิด หากส่งกลับแก้ไขต้องระบุสาเหตุทุกครั้ง",
  },
  {
    number: "7",
    title: "ค้นหาและตรวจสอบย้อนหลัง",
    owner: "ทุกบทบาทตามสิทธิ์",
    text: "งานที่ปิดแล้วจะหายจากงานปัจจุบัน แต่ค้นได้จากตัวกรอง เสร็จสิ้น, ยกเลิก หรือทั้งหมด รวมถึงช่วงเวลา 30 วัน, 90 วัน และปีนี้",
  },
];

const statusRows = [
  {
    status: STATUS.PENDING,
    label: "รอฝ่ายแบบรับงาน",
    meaning: "คำร้องถูกส่งเข้าระบบแล้ว แต่ยังไม่ได้มอบหมายผู้รับผิดชอบ",
    owner: "ผู้เขียนแบบ / ผู้ดูแล",
    next: "รับงานเองหรือเลือกผู้รับผิดชอบ",
  },
  {
    status: STATUS.PENDING_MANAGER_APPROVAL,
    label: "รอผู้จัดการอนุมัติ",
    meaning: "มอบหมายผู้รับผิดชอบแล้ว แต่ยังห้ามเริ่มทำงาน",
    owner: "ผู้จัดการ",
    next: "อนุมัติหรือไม่อนุมัติ",
  },
  {
    status: STATUS.APPROVED,
    label: "อนุมัติแล้ว พร้อมเริ่มงาน",
    meaning: "ผู้จัดการอนุมัติเรียบร้อย ผู้รับผิดชอบสามารถเริ่มงานได้",
    owner: "ผู้รับผิดชอบ",
    next: "เปลี่ยนเป็นกำลังดำเนินการ",
  },
  {
    status: STATUS.WORKING,
    label: "กำลังดำเนินการ",
    meaning: "ผู้รับผิดชอบกำลังจัดทำ Drawing ตาม Revision และกำหนดส่งที่ระบุ",
    owner: "ผู้รับผิดชอบ",
    next: "ส่งมอบเมื่อทำงานครบ",
  },
  {
    status: STATUS.DELIVERED,
    label: "รอผู้จัดการตรวจส่งมอบ",
    meaning: "ฝ่ายแบบแนบไฟล์และส่งงานแล้ว แต่ยังไม่ส่งออกจนกว่าผู้จัดการจะตรวจและอนุมัติ",
    owner: "ผู้จัดการ",
    next: "อนุมัติส่งออก หรือส่งกลับแก้ไขพร้อมระบุสาเหตุ",
  },
  {
    status: STATUS.DONE,
    label: "ส่งออกแล้ว / เสร็จสิ้น",
    meaning: "ผู้จัดการตรวจและอนุมัติส่งออกเรียบร้อย งานจึงถูกปิดและไม่แสดงในรายการงานปัจจุบัน",
    owner: "ระบบ",
    next: "ค้นย้อนหลังได้จากตัวกรองเสร็จสิ้น",
  },
  {
    status: STATUS.REJECTED,
    label: "ไม่อนุมัติ",
    meaning: "ผู้จัดการไม่อนุมัติให้เริ่มงาน คำร้องจะถูกปิดจาก flow ปัจจุบัน",
    owner: "ผู้ร้องขอ / ผู้ดูแล",
    next: "ตรวจเหตุผลและสร้างหรือแก้คำร้องใหม่",
  },
  {
    status: STATUS.CANCELLED,
    label: "ยกเลิก",
    meaning: "คำร้องถูกยกเลิกและไม่มีการดำเนินงานต่อ",
    owner: "ผู้ดูแล",
    next: "ค้นย้อนหลังได้จากตัวกรองยกเลิก",
  },
];

export function renderGuide(view) {
  view.innerHTML = `
    <section class="content-section guide guide-page">
      <div class="section-header">
        <div>
          <h2>คู่มือการใช้งาน Drawing e-Service</h2>
          <p>ขั้นตอนการทำงาน สิทธิ์ของแต่ละบทบาท และความหมายของสถานะในระบบ</p>
        </div>
      </div>

      <section class="guide-section">
        <div class="guide-section-heading">
          <span>Workflow</span>
          <h3>ลำดับการทำงานจริง</h3>
        </div>
        <div class="guide-grid guide-workflow-grid">
          ${workflowSteps.map(step).join("")}
        </div>
      </section>

      <section class="guide-section">
        <div class="guide-section-heading">
          <span>Status</span>
          <h3>คำอธิบายสถานะทั้งหมด</h3>
          <p>ดูคอลัมน์ “ผู้ดำเนินการต่อ” เพื่อทราบว่างานกำลังรอใคร</p>
        </div>
        <div class="guide-status-table-wrap">
          <table class="guide-status-table">
            <thead>
              <tr>
                <th>สถานะ</th>
                <th>ความหมาย</th>
                <th>ผู้ดำเนินการต่อ</th>
                <th>ขั้นตอนถัดไป</th>
              </tr>
            </thead>
            <tbody>
              ${statusRows.map(statusRow).join("")}
            </tbody>
          </table>
        </div>
      </section>

      <section class="guide-section">
        <div class="guide-section-heading">
          <span>Tips</span>
          <h3>ข้อควรรู้ในการใช้งาน</h3>
        </div>
        <div class="guide-tips-grid">
          ${tip("ผู้ร้องขอ", "ระบุ Revision และกำหนดส่งให้ถูกต้องตั้งแต่ส่งคำร้อง และติดตามเฉพาะงานของตนเองจากหน้า “ติดตามงาน”")}
          ${tip("ผู้เขียนแบบ / ผู้ดูแล", "ใช้แถบ “รับงาน” สำหรับรับเองหรือเลือกผู้รับผิดชอบ เมื่อรับแล้วงานจะย้ายไปแถบ “อนุมัติ” โดยอัตโนมัติ")}
          ${tip("ผู้จัดการ", "ตรวจขอบเขต ผู้รับผิดชอบ และกำหนดส่งก่อนอนุมัติ ระบบจะเก็บชื่อและเวลาอนุมัติเป็นหลักฐาน")}
          ${tip("ผู้รับผิดชอบ", "เลือกเสร็จสิ้นเมื่อพร้อมส่งให้ผู้จัดการตรวจ หากปิดหน้าต่างโดยไม่บันทึก สถานะจะกลับเป็นกำลังดำเนินการ")}
          ${tip("ผู้จัดการตรวจส่งมอบ", "ใช้แถบ “ตรวจและอนุมัติส่งมอบ” หากส่งกลับแก้ไข ระบบบังคับระบุสาเหตุและบันทึกไว้ในรายละเอียดกับ Audit")}
          ${tip("งานย้อนหลัง", "ใช้ตัวกรองเสร็จสิ้น ยกเลิก หรือทั้งหมด ร่วมกับช่วงเวลาและช่องค้นหา เพื่อหางานเก่าได้รวดเร็ว")}
        </div>
      </section>
    </section>
  `;
}

function step(item) {
  return `
    <article class="guide-step">
      <span>${item.number}</span>
      <small>${item.owner}</small>
      <h3>${item.title}</h3>
      <p>${item.text}</p>
    </article>
  `;
}

function statusRow(item) {
  return `
    <tr>
      <td><span class="badge badge-${item.status}">${item.label}</span></td>
      <td>${item.meaning}</td>
      <td><strong>${item.owner}</strong></td>
      <td>${item.next}</td>
    </tr>
  `;
}

function tip(title, text) {
  return `<article class="guide-tip"><strong>${title}</strong><p>${text}</p></article>`;
}
