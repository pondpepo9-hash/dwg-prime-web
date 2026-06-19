import { STATUS } from "../constants.js?v=manager-delivery-approval-1";
import { renderTable } from "../components/table.js";
import { sampleRequests } from "../services/request-service.js?v=real-drawing-team-1";
import { assigneeName } from "../services/team-service.js?v=real-drawing-team-2";
import { setRequests } from "../state.js";
import { escapeHtml, formatDate } from "../utils.js";

const teamWorkload = [
  { name: "นรากร (ออย)", role: "Proposal Manager", count: 9, urgent: 2 },
  { name: "จีรพัฒน์ (ปุ๊)", role: "Construction Manager", count: 7, urgent: 1 },
  { name: "อาชัญ (บาส)", role: "Civil Manager", count: 6, urgent: 0 },
  { name: "ภานุวัฒน์ (ยอร์ช)", role: "Electrical", count: 5, urgent: 1 },
  { name: "สฤษดิ์ (ปอนด์)", role: "Electrical", count: 4, urgent: 0 },
  { name: "จันทร์จิรา (แตงโม)", role: "Electrical", count: 3, urgent: 0 },
  { name: "กชกร (จ๋า)", role: "Civil", count: 2, urgent: 0 },
];

const yearlyPipeline = [
  { month: "ม.ค.", proposal: 18, construction: 9, permit: 4 },
  { month: "ก.พ.", proposal: 22, construction: 11, permit: 5 },
  { month: "มี.ค.", proposal: 28, construction: 15, permit: 7 },
  { month: "เม.ย.", proposal: 24, construction: 18, permit: 8 },
  { month: "พ.ค.", proposal: 30, construction: 20, permit: 10 },
  { month: "มิ.ย.", proposal: 36, construction: 24, permit: 12 },
  { month: "ก.ค.", proposal: 32, construction: 28, permit: 14 },
  { month: "ส.ค.", proposal: 38, construction: 30, permit: 16 },
  { month: "ก.ย.", proposal: 34, construction: 26, permit: 13 },
  { month: "ต.ค.", proposal: 29, construction: 22, permit: 11 },
  { month: "พ.ย.", proposal: 26, construction: 19, permit: 9 },
  { month: "ธ.ค.", proposal: 21, construction: 16, permit: 7 },
];

const weeklyPipeline = [
  { label: "จ.", proposal: 8, construction: 5, permit: 2 },
  { label: "อ.", proposal: 10, construction: 6, permit: 3 },
  { label: "พ.", proposal: 9, construction: 7, permit: 3 },
  { label: "พฤ.", proposal: 12, construction: 8, permit: 4 },
  { label: "ศ.", proposal: 11, construction: 7, permit: 3 },
  { label: "ส.", proposal: 6, construction: 4, permit: 2 },
  { label: "อา.", proposal: 5, construction: 3, permit: 1 },
];

const annualPipeline = [
  { label: "2022", proposal: 188, construction: 126, permit: 62 },
  { label: "2023", proposal: 226, construction: 154, permit: 78 },
  { label: "2024", proposal: 274, construction: 190, permit: 96 },
  { label: "2025", proposal: 312, construction: 218, permit: 108 },
  { label: "2026", proposal: 338, construction: 238, permit: 116 },
];

const chartPeriods = [
  { key: "weekly", label: "รายอาทิตย์" },
  { key: "monthly", label: "รายเดือน" },
  { key: "yearly", label: "รายปี" },
];

let dashboardChartPeriod = "monthly";

export function renderDashboard(view, state) {
  if (!state.requests?.length) setRequests(sampleRequests);
  const visibleRequests = state.requests;
  const total = visibleRequests.length;
  const active = visibleRequests.filter((item) => ![STATUS.DONE, STATUS.CANCELLED, STATUS.REJECTED].includes(item.status)).length;
  const queued = visibleRequests.filter((item) =>
    !item.assignedToEmail
    && !item.assignedToName
    && ![STATUS.DONE, STATUS.CANCELLED, STATUS.REJECTED].includes(item.status)
  ).length;
  const recent = [...visibleRequests]
    .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0))
    .slice(0, 20);
  const pipelineTotals = yearlyPipeline.reduce(
    (sum, item) => ({
      proposal: sum.proposal + item.proposal,
      construction: sum.construction + item.construction,
    }),
    { proposal: 0, construction: 0 }
  );

  view.innerHTML = `
    <div class="dashboard-modern">
      <article class="dash-card dash-stat">
        <span>คำร้องทั้งหมด</span>
        <strong>${total}</strong>
        <small>รายการในระบบ</small>
      </article>
      <article class="dash-card dash-stat">
        <span>รอฝ่ายแบบรับงาน</span>
        <strong>${queued}</strong>
        <small>รอผู้เขียนแบบรับเองหรือเลือกผู้รับผิดชอบ</small>
      </article>
      <article class="dash-card dash-stat dash-accent">
        <span>กำลังดำเนินการ</span>
        <strong>${active}</strong>
        <small>งานที่ยังไม่ปิด</small>
      </article>
      <article class="dash-card designer-spotlight">
        <div>
          <span>ภาระสูงสุด</span>
          <h2>${teamWorkload[0].name}</h2>
          <p>${teamWorkload[0].role} · ${teamWorkload[0].count} งาน</p>
        </div>
        <b>${teamWorkload[0].urgent} งานด่วน</b>
      </article>

      <section class="dash-card yearly-pipeline-card">
        <div class="pipeline-summary">
          ${pipelineBadge("📋 Proposal", pipelineTotals.proposal, "proposal")}
          ${pipelineBadge("🏗️ เขียนแบบก่อสร้าง", pipelineTotals.construction, "construction")}
        </div>
        <div class="clean-chart-container">
          <div class="chart-period-buttons" role="group" aria-label="เลือกช่วงเวลากราฟ">
            ${chartPeriods.map((period) => chartPeriodButton(period)).join("")}
          </div>
          <div class="chart-svg-slot">
            ${cleanLineChartSvg(dashboardChartPeriod)}
          </div>
        </div>
      </section>

      <section class="dash-card team-list-card">
        <div class="section-header compact-header">
          <div>
            <h2>ทีมแบบวันนี้</h2>
            <p>สถานะกำลังการผลิตของทีม</p>
          </div>
        </div>
        <div class="team-mini-list">
          ${teamWorkload.slice(0, 5).map(teamMini).join("")}
        </div>
      </section>

      <section class="dash-card flow-card">
        <div class="section-header compact-header">
          <div>
            <h2>ภาระงานแต่ละคน</h2>
            <p>กราฟแท่งจำนวนงานที่ถืออยู่ในทีมแบบ</p>
          </div>
        </div>
        <div class="team-column-chart">
          ${teamWorkload.map(columnBar).join("")}
        </div>
      </section>

      <section class="dash-card recent-panel">
        <div class="section-header compact-header">
          <div>
            <h2>คำร้องล่าสุด</h2>
            <p>ติดตามสถานะการมอบหมายและผู้รับผิดชอบของคำร้องล่าสุด</p>
          </div>
          <a class="secondary-button" href="#/track">${trackLinkLabel(state.user)}</a>
        </div>
        ${renderTable({
          columns: [
            { label: "วันที่รับข้อมูล", render: (row) => formatDate(row.submittedAt) },
            { label: "เลขคำร้อง", key: "requestNo" },
            { label: "โครงการ", key: "projectName" },
            { label: "ผู้ขอ", key: "requesterName" },
            { label: "สถานะ", render: assignmentStatus },
          ],
          rows: recent,
          empty: "ยังไม่มีคำร้อง",
        })}
      </section>
    </div>
  `;
  bindPipelineChart(view);
}

function trackLinkLabel(user) {
  if (["admin", "viewer"].includes(user?.role)) return "ดูงานทั้งหมด";
  return "ดูงานของฉัน";
}

function assignmentStatus(row) {
  const name = assigneeName(row);
  const workflow = dashboardWorkflowStatus(row, name);
  return `
    <div class="dashboard-assignment">
      <span class="workflow-status ${workflow.className}">${workflow.label}</span>
      ${name ? `<small>${escapeHtml(name)}</small>` : ""}
    </div>
  `;
}

function dashboardWorkflowStatus(row, name) {
  if ([STATUS.CANCELLED, STATUS.REJECTED].includes(row.status)) {
    return { label: "ยกเลิก", className: "cancelled" };
  }
  if (row.status === STATUS.DONE) {
    return { label: "ส่งออกแล้ว / เสร็จสิ้น", className: "done" };
  }
  if (!name) {
    return { label: "รอฝ่ายแบบรับงาน", className: "waiting" };
  }
  if (row.status === STATUS.PENDING_MANAGER_APPROVAL) {
    return { label: "รอผู้จัดการอนุมัติ", className: "approval" };
  }
  if (row.status === STATUS.DELIVERED) {
    return { label: "รอผู้จัดการตรวจส่งมอบ", className: "review" };
  }
  if (row.status === STATUS.PENDING_REQUESTER_REVIEW) {
    return { label: "รอผู้ส่งคำร้องตรวจสอบ", className: "review" };
  }
  if (row.status === STATUS.WORKING) {
    return { label: "กำลังดำเนินการ", className: "working" };
  }
  return { label: "รอดำเนินการ", className: "assigned" };
}

function pipelineBadge(label, value, tone) {
  return `<span class="pipeline-badge ${tone}"><b>${label}</b><strong>${value}</strong></span>`;
}

function chartPeriodButton(period) {
  const active = period.key === dashboardChartPeriod;
  return `
    <button class="chart-period-button ${active ? "active" : ""}" type="button" data-chart-period="${period.key}" aria-pressed="${active}">
      ${period.label}
    </button>
  `;
}

function bindPipelineChart(view) {
  const container = view.querySelector(".clean-chart-container");
  if (!container) return;

  container.addEventListener("click", (event) => {
    const button = event.target.closest("[data-chart-period]");
    if (!button || !container.contains(button)) return;

    dashboardChartPeriod = button.dataset.chartPeriod;
    container.querySelector(".chart-svg-slot").innerHTML = cleanLineChartSvg(dashboardChartPeriod);
    container.querySelectorAll("[data-chart-period]").forEach((item) => {
      const active = item.dataset.chartPeriod === dashboardChartPeriod;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
  });
}

function pipelineChartData(period) {
  if (period === "weekly") return weeklyPipeline;
  if (period === "yearly") return annualPipeline;
  return yearlyPipeline.map((item) => ({ ...item, label: item.month }));
}

function cleanLineChartSvg(period = dashboardChartPeriod) {
  const data = pipelineChartData(period);
  const maxVal = Math.max(...data.flatMap((item) => [item.proposal, item.construction]));
  const min = 0;
  const stepBase = maxVal > 100 ? 10 : 5;
  const step = Math.max(5, Math.ceil(maxVal / 4 / stepBase) * stepBase);
  const max = step * 4;
  const paddingX = 58;
  const paddingRight = 24;
  const graphWidth = 800 - paddingX - paddingRight;
  const graphHeight = 170;
  const offsetY = 58;

  const getX = (index) => paddingX + index * (graphWidth / (data.length - 1));
  const getY = (val) => offsetY + graphHeight - ((val - min) / (max - min)) * graphHeight;

  const smoothCurve = (key) => {
    let d = `M ${getX(0).toFixed(1)} ${getY(data[0][key]).toFixed(1)}`;
    for (let i = 0; i < data.length - 1; i++) {
      const p0x = getX(i);
      const p0y = getY(data[i][key]);
      const p1x = getX(i + 1);
      const p1y = getY(data[i + 1][key]);
      const cp1x = p0x + (p1x - p0x) * 0.4;
      const cp2x = p1x - (p1x - p0x) * 0.4;
      d += ` C ${cp1x.toFixed(1)} ${p0y.toFixed(1)}, ${cp2x.toFixed(1)} ${p1y.toFixed(1)}, ${p1x.toFixed(1)} ${p1y.toFixed(1)}`;
    }
    return d;
  };

  const points = (key, className) => data.map((item, index) => {
    const x = getX(index).toFixed(1);
    const y = getY(item[key]).toFixed(1);
    return `
      <g class="point-marker ${className}-marker" transform="translate(${x} ${y})">
        <circle class="point-hit" cx="0" cy="0" r="12"></circle>
        <circle class="point ${className}-point" cx="0" cy="0" r="4.2"></circle>
        <g class="point-tooltip">
          <rect x="-20" y="-34" width="40" height="24" rx="8"></rect>
          <text x="0" y="-18">${item[key]}</text>
        </g>
      </g>
    `;
  }).join("");

  const labels = data.map((item, index) => `<text x="${getX(index).toFixed(1)}" y="${offsetY + graphHeight + 32}" class="axis-label x-axis">${item.label}</text>`).join("");

  const gridLines = [];
  const yLabels = [];
  for (let val = max; val >= min; val -= step) {
    const y = getY(val);
    gridLines.push(`<line x1="${paddingX}" y1="${y.toFixed(1)}" x2="${paddingX + graphWidth}" y2="${y.toFixed(1)}" class="grid-line" />`);
    yLabels.push(`<text x="${paddingX - 16}" y="${y + 4}" class="axis-label y-axis">${val}</text>`);
  }

  return `
    <svg viewBox="0 0 800 290" role="img" aria-label="Yearly pipeline analytics line chart" class="clean-svg">
      <defs>
        <filter id="analytics-shadow" x="-8%" y="-12%" width="116%" height="130%">
          <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#6b7c93" flood-opacity="0.14" />
        </filter>
      </defs>
      <rect class="analytics-card-bg" x="8" y="8" width="784" height="270" rx="14" filter="url(#analytics-shadow)" />
      <text x="34" y="40" class="chart-title">Analytics</text>
      
      <g class="grid-group">
        ${gridLines.join("")}
      </g>

      <g class="axis-group">
        ${yLabels.join("")}
        ${labels}
      </g>
      
      <path class="line-path proposal-path" d="${smoothCurve("proposal")}" />
      <path class="line-path construction-path" d="${smoothCurve("construction")}" />
      
      <g class="chart-points">
        ${points("proposal", "proposal")}
        ${points("construction", "construction")}
      </g>
    </svg>
  `;
}

function columnBar(member) {
  const max = Math.max(...teamWorkload.map((item) => item.count));
  const percent = Math.max(8, Math.round((member.count / max) * 100));
  return `
    <div class="team-column">
      <i><b style="height:${percent}%"></b></i>
      <strong>${member.count}</strong>
      <span>${member.name}</span>
    </div>
  `;
}

function teamMini(member) {
  return `
    <article>
      <span>${member.name.slice(0, 1)}</span>
      <div>
        <strong>${member.name}</strong>
        <small>${member.role}</small>
      </div>
      <time>${member.count} งาน</time>
    </article>
  `;
}
