import os

from fpdf import FPDF

REPORT_MODE = os.getenv("REPORT_MODE", "all")
DEFAULT_FILENAME = "ppg-executive-attention-report.pdf" if REPORT_MODE == "attention" else "ppg-executive-all-details-report.pdf"
OUTPUT = os.getenv("REPORT_OUTPUT", rf"D:\DWG PRIME\output\pdf\{DEFAULT_FILENAME}")

GREEN = (10, 143, 104)
DARK = (23, 33, 29)
MUTED = (104, 118, 111)
LINE = (220, 231, 227)
SOFT = (245, 250, 248)
RED = (184, 59, 49)
WHITE = (255, 255, 255)

pdf = FPDF(orientation="L", unit="mm", format="A4")
pdf.add_page()
pdf.set_margins(10, 9, 10)
pdf.set_auto_page_break(False)
pdf.add_font("Tahoma", "", r"C:\Windows\Fonts\tahoma.ttf")
pdf.add_font("Tahoma", "B", r"C:\Windows\Fonts\tahomabd.ttf")
pdf.set_text_shaping(True)


def color(rgb):
    pdf.set_text_color(*rgb)


def fill(rgb):
    pdf.set_fill_color(*rgb)


def stroke(rgb):
    pdf.set_draw_color(*rgb)


def text(x, y, w, h, value, size=8, bold=False, rgb=DARK, align="L"):
    pdf.set_xy(x, y)
    pdf.set_font("Tahoma", "B" if bold else "", size)
    color(rgb)
    pdf.cell(w, h, value, align=align)


def rounded_panel(x, y, w, h, radius=2, fill_rgb=WHITE):
    stroke(LINE)
    fill(fill_rgb)
    pdf.set_line_width(0.25)
    pdf.rect(x, y, w, h, style="DF", round_corners=True, corner_radius=radius)


# Header
text(12, 9, 120, 5, "PPG DRAWING E-SERVICE", 7.5, True, MUTED)
text(12, 15, 180, 9, "รายงานภาพรวมฝ่ายเขียนแบบ", 18, True)
text(12, 24, 180, 5, "รายเดือน มิถุนายน 2569 · สร้างเมื่อ 19 มิ.ย. 2569", 7, False, MUTED)
fill((232, 247, 241))
pdf.rect(253, 10, 30, 14, style="F", round_corners=True, corner_radius=2)
text(255, 12, 26, 4, "EXECUTIVE", 6.5, True, GREEN, "C")
text(255, 17, 26, 4, "SUMMARY", 6.5, True, GREEN, "C")
stroke(GREEN)
pdf.set_line_width(0.55)
pdf.line(10, 32, 287, 32)

# KPI cards
kpis = [
    ("งานทั้งหมด", "16", "รายการ", GREEN),
    ("กำลังดำเนินการ", "11", "69%", GREEN),
    ("เกินกำหนด", "4", "ต้องติดตาม", RED),
    ("ตรงเวลา", "75%", "4 งานที่วัดผลได้", GREEN),
]
kpi_y = 36
kpi_gap = 2
kpi_w = (277 - 3 * kpi_gap) / 4
for index, (label, value, note, accent) in enumerate(kpis):
    x = 10 + index * (kpi_w + kpi_gap)
    rounded_panel(x, kpi_y, kpi_w, 22, fill_rgb=SOFT)
    text(x + 4, kpi_y + 3, kpi_w - 8, 4, label, 7, False, MUTED)
    text(x + 4, kpi_y + 8, kpi_w - 8, 9, value, 18, True, accent)
    text(x + 4, kpi_y + 17, kpi_w - 8, 4, note, 6.5, False, MUTED)


def bar_panel(x, y, w, h, title, subtitle, rows, performance=False):
    rounded_panel(x, y, w, h)
    text(x + 4, y + 3, w - 26, 5, title, 9, True)
    text(x + w - 22, y + 3, 18, 5, subtitle, 6.5, False, MUTED, "R")
    max_value = max([row[1] for row in rows] or [1])
    row_y = y + 13
    for row in rows:
        label, value = row[0], row[1]
        text(x + 4, row_y, 42, 4.5, label, 6.5)
        bar_x = x + 48
        bar_w = 40 if performance else w - 62
        fill((237, 242, 240))
        pdf.rect(bar_x, row_y + 1, bar_w, 2.8, style="F")
        fill(GREEN)
        pdf.rect(bar_x, row_y + 1, max(2, bar_w * value / max_value), 2.8, style="F")
        if performance:
            closed, on_time, late = row[2], row[3], row[4]
            stats_x = bar_x + bar_w + 3
            text(stats_x, row_y, 10, 4.5, f"ทั้ง {value}", 5.5, True, MUTED)
            text(stats_x + 11, row_y, 10, 4.5, f"ปิด {closed}", 5.5, True, DARK)
            text(stats_x + 22, row_y, 11, 4.5, f"ตรง {on_time}", 5.5, True, GREEN)
            text(stats_x + 34, row_y, 10, 4.5, f"ช้า {late}", 5.5, True, RED)
        else:
            text(x + w - 11, row_y, 7, 4.5, str(value), 6.5, True, DARK, "R")
        row_y += 5.8


types = [
    ("เขียนแบบก่อสร้าง", 6),
    ("ขออนุญาตก่อสร้าง", 4),
    ("เขียนแบบ Proposal", 3),
    ("As-Built Drawing", 2),
    ("อื่นๆ", 1),
]
people = [
    ("นรากร (ออย)", 4, 2, 1, 1),
    ("จีรพัฒน์ (ปุ๊)", 3, 1, 1, 0),
    ("อาชัญ (บาส)", 3, 1, 0, 1),
    ("ภานุวัฒน์ (ยอร์ช)", 2, 0, 0, 0),
    ("สฤษดิ์ (ปอนด์)", 2, 0, 0, 0),
    ("จันทร์จิรา (แตงโม)", 1, 0, 0, 0),
    ("กชกร (จ๋า)", 1, 1, 1, 0),
]
bar_panel(10, 62, 136.5, 52, "งานแยกตามประเภท", "16 งาน", types)
bar_panel(150.5, 62, 136.5, 52, "ผลงานปิดงานรายบุคคล", "ทั้งหมด / ปิด / ตรง / ช้า", people, performance=True)

headers = ["เลขคำร้อง", "โครงการ / Drawing", "ผู้รับผิดชอบ", "กำหนดส่ง", "สถานะ"]
widths = [48, 84, 62, 42, 33]
rows = [
    ("REQ-20260617-1010", "Hospital Solar / PM001", "ยังไม่มอบหมาย", "13 มิ.ย. 2569", "เกินกำหนด"),
    ("REQ-20260617-1004", "BEM / A1-001", "อาชัญ (บาส)", "16 มิ.ย. 2569", "เกินกำหนด"),
    ("REQ-20260616-2042", "IRPC Rayong / C001-FND", "นรากร (ออย)", "18 มิ.ย. 2569", "เกินกำหนด"),
    ("REQ-20260616-1201", "IRPC Rayong / E001-SLD", "ภานุวัฒน์ (ยอร์ช)", "19 มิ.ย. 2569", "กำลังดำเนินการ"),
    ("REQ-20260617-1003", "BEM / CP-001", "นรากร (ออย)", "23 มิ.ย. 2569", "รออนุมัติ"),
    ("REQ-20260617-1007", "Central Rama Solar / GE001", "ยังไม่มอบหมาย", "28 มิ.ย. 2569", "รอรับงาน"),
    ("REQ-20260617-1008", "Factory A Rooftop / C002-STR", "จีรพัฒน์ (ปุ๊)", "21 มิ.ย. 2569", "กำลังดำเนินการ"),
    ("REQ-20260614-2105", "Data Center East / E044-GND", "ภานุวัฒน์ (ยอร์ช)", "20 มิ.ย. 2569", "กำลังดำเนินการ"),
    ("REQ-20260617-1009", "Warehouse Solar / E020-LAY", "จันทร์จิรา (แตงโม)", "25 มิ.ย. 2569", "รออนุมัติ"),
    ("REQ-20260617-1006", "PTT Solar Farm / C003-DRN", "จีรพัฒน์ (ปุ๊)", "15 มิ.ย. 2569", "ยกเลิก"),
    ("REQ-20260617-1005", "PTT Solar Farm / M002-CLP", "กชกร (จ๋า)", "12 มิ.ย. 2569", "เสร็จสิ้น"),
    ("REQ-20260308-2103", "Cold Storage / M014-RACK", "กชกร (จ๋า)", "13 มิ.ย. 2569", "เสร็จสิ้น"),
    ("REQ-20260610-2104", "University Solar / C031-FND", "อาชัญ (บาส)", "19 มิ.ย. 2569", "รอตรวจรับ"),
    ("REQ-20260520-2101", "Airport Cargo / E010-SLD", "สฤษดิ์ (ปอนด์)", "15 มิ.ย. 2569", "ยกเลิก"),
    ("REQ-20260412-2102", "Mega Mall / A020-ROOF", "ยังไม่มอบหมาย", "14 มิ.ย. 2569", "ยกเลิก"),
    ("REQ-20260618-2106", "Hotel Phuket / GE008-IDX", "ยังไม่มอบหมาย", "21 มิ.ย. 2569", "รอรับงาน"),
]
if REPORT_MODE == "attention":
    rows = [row for row in rows if row[4] == "เกินกำหนด"]
if os.getenv("REPORT_OVERFLOW_TEST") == "1":
    rows = [
        (f"REQ-TEST-{index:04d}", row[1], row[2], row[3], row[4])
        for index, row in enumerate((rows * 6)[:22], start=1)
    ]

FOOTER_LINE_Y = 190
FOOTER_TEXT_Y = 192
FIRST_PAGE_ROWS = 5
CONTINUATION_PAGE_ROWS = 13
remaining_count = max(0, len(rows) - FIRST_PAGE_ROWS)
continuation_pages = (remaining_count + CONTINUATION_PAGE_ROWS - 1) // CONTINUATION_PAGE_ROWS
total_pages = 1 + continuation_pages


def draw_footer(page_number):
    """Fixed footer. Content above must stop before FOOTER_LINE_Y."""
    stroke(LINE)
    pdf.line(10, FOOTER_LINE_Y, 287, FOOTER_LINE_Y)
    text(12, FOOTER_TEXT_Y, 130, 4, "ข้อมูลจากระบบ PPG Drawing e-Service", 6, False, MUTED)
    text(
        155,
        FOOTER_TEXT_Y,
        128,
        4,
        f"รายงานสำหรับผู้บริหาร · หน้า {page_number}/{total_pages}",
        6,
        False,
        MUTED,
        "R",
    )


def draw_attention_table(table_rows, table_y, panel_h, continued=False):
    rounded_panel(10, table_y, 277, panel_h)
    base_title = "งานที่ควรติดตาม" if REPORT_MODE == "attention" else "รายละเอียดงานทั้งหมด"
    title = f"{base_title} (ต่อ)" if continued else base_title
    text(14, table_y + 3, 150, 5, title, 9, True)
    text(235, table_y + 3, 48, 5, f"{len(rows)} รายการ", 7, True, GREEN, "R")

    x_positions = [14]
    for width in widths[:-1]:
        x_positions.append(x_positions[-1] + width)

    head_y = table_y + 13
    fill(SOFT)
    pdf.rect(14, head_y, sum(widths), 8, style="F")
    stroke(LINE)
    pdf.rect(14, head_y, sum(widths), 8)
    for index, (label, width) in enumerate(zip(headers, widths)):
        text(x_positions[index] + 2, head_y + 1.5, width - 4, 5, label, 6.5, True, MUTED)
        if index:
            pdf.line(x_positions[index], head_y, x_positions[index], head_y + 8)

    row_y = head_y + 8
    for row in table_rows:
        pdf.rect(14, row_y, sum(widths), 9)
        for index, (value, width) in enumerate(zip(row, widths)):
            status_rgb = {
                "เกินกำหนด": RED,
                "ยกเลิก": RED,
                "เสร็จสิ้น": GREEN,
                "กำลังดำเนินการ": (23, 105, 155),
                "รอตรวจรับ": (154, 91, 11),
                "รออนุมัติ": (154, 91, 11),
            }.get(value, MUTED) if index == 4 else DARK
            text(
                x_positions[index] + 2,
                row_y + 2,
                width - 4,
                5,
                value,
                6.7,
                index == 0,
                status_rgb,
            )
            if index:
                pdf.line(x_positions[index], row_y, x_positions[index], row_y + 9)
        row_y += 9


# Page 1 always reserves a fixed report frame above the footer.
draw_attention_table(rows[:FIRST_PAGE_ROWS], table_y=118, panel_h=66)
draw_footer(1)

# Overflow rows continue on page 2+; the header row repeats automatically.
remaining_rows = rows[FIRST_PAGE_ROWS:]
for page_index in range(continuation_pages):
    pdf.add_page()
    page_number = page_index + 2
    text(12, 10, 120, 5, "PPG DRAWING E-SERVICE", 7.5, True, MUTED)
    continuation_title = "งานที่ควรติดตาม" if REPORT_MODE == "attention" else "รายละเอียดงานทั้งหมด"
    text(12, 16, 180, 8, continuation_title, 16, True)
    text(12, 25, 180, 5, "ต่อจากรายงานภาพรวมฝ่ายเขียนแบบ", 7, False, MUTED)
    stroke(GREEN)
    pdf.set_line_width(0.55)
    pdf.line(10, 33, 287, 33)
    start = page_index * CONTINUATION_PAGE_ROWS
    page_rows = remaining_rows[start:start + CONTINUATION_PAGE_ROWS]
    draw_attention_table(page_rows, table_y=39, panel_h=145, continued=True)
    draw_footer(page_number)

pdf.output(OUTPUT)
print(OUTPUT)
