"""Generate public/snehamanumma-family-template.xlsx — the sheet relatives fill in.

Run:  python3 scripts/make-family-template.py
The column headers must stay in sync with src/lib/import-sheet.ts.
"""
from pathlib import Path

from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation

OUT = Path(__file__).resolve().parent.parent / "public" / "snehamanumma-family-template.xlsx"
ROWS = 400  # formatted, ready-to-fill rows
FONT = "Arial"

GREEN = "0F7A5C"
REQ_FILL = PatternFill("solid", fgColor="FFF2CC")   # required columns
OPT_FILL = PatternFill("solid", fgColor="E8F3EE")   # optional columns
thin = Side(style="thin", color="D9D9D9")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)

# (header, width, required, help comment)
COLUMNS = [
    ("Ref ID", 10, True, "A short code unique to this person, e.g. A01, A02.\nUse your branch letter so codes never clash with other branches."),
    ("Full name", 26, True, "Name as the family knows it."),
    ("Gender", 10, True, "Pick Male or Female from the list."),
    ("Date of birth", 15, False, "Day-Month-Year, e.g. 14-03-1985.\nOnly know the year? Just type it, e.g. 1956."),
    ("Age", 8, False, "Only if the date of birth isn't known, e.g. 70."),
    ("Date of death", 15, False, "Leave empty if alive.\nPassed away but date not known? Write Late.\nOnly know the year? Type it, e.g. 2015."),
    ("House name", 20, False, "Tharavad / house name."),
    ("Designation", 20, False, "Pick from the list (Doctor, Engineer, Teacher…) or type your own."),
    ("Place", 18, False, "Where they live now (town / city / country)."),
    ("Phone", 16, False, "With country code, e.g. +91 98470 12345."),
    ("Father's Ref ID", 15, False, "Ref ID of the father. Can be a code from another branch's sheet."),
    ("Mother's Ref ID", 15, False, "Ref ID of the mother. Can be a code from another branch's sheet."),
    ("Spouse Ref ID(s)", 17, False, "Ref ID of husband / wife. Several? Separate with commas: A03, A07.\nFilling it on one side is enough."),
    ("Notes", 36, False, "Anything else worth remembering."),
]

EXAMPLES = [
    ["U01", "Muhammed Haji", "Male", "", "", "Late", "Puthiyaveettil", "Farmer", "Malappuram", "", "", "", "U02", "Uppa — dates not known"],
    ["U02", "Fathima", "Female", "", 72, "", "Puthiyaveettil", "Homemaker", "Malappuram", "+91 98470 12345", "", "", "U01", "Ummamma — only age known"],
    ["A01", "Abdul Rahman", "Male", "11-02-1963", "", "", "Puthiyaveettil", "Teacher", "Kozhikode", "+91 94460 55555", "U01", "U02", "A02", "Eldest son"],
    ["A02", "Aysha", "Female", "1968", "", "", "Kunnath", "Nurse", "Kozhikode", "", "", "", "", "Only birth year known"],
    ["A03", "Ashraf", "Male", "25-07-1992", "", "", "Puthiyaveettil", "Engineer", "Dubai, UAE", "+971 50 123 4567", "A01", "A02", "", ""],
]

wb = Workbook()

# ---------------- Family sheet (the one to fill) ----------------
ws = wb.active
ws.title = "Family"
for c, (name, width, required, note) in enumerate(COLUMNS, start=1):
    cell = ws.cell(row=1, column=c, value=f"{name} *" if required else name)
    cell.font = Font(name=FONT, bold=True, color="FFFFFF")
    cell.fill = PatternFill("solid", fgColor=GREEN if required else "4A8C77")
    cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    cell.border = BORDER
    if note:
        cell.comment = Comment(note, "Snehamanumma")
    ws.column_dimensions[cell.column_letter].width = width
ws.row_dimensions[1].height = 32
ws.freeze_panes = "C2"

for r in range(2, ROWS + 2):
    for c, (_, _, required, _) in enumerate(COLUMNS, start=1):
        cell = ws.cell(row=r, column=c)
        cell.font = Font(name=FONT)
        cell.fill = REQ_FILL if required else OPT_FILL
        cell.border = BORDER
        cell.alignment = Alignment(vertical="top", wrap_text=c == len(COLUMNS))
    for c in (4, 6):  # dates
        ws.cell(row=r, column=c).number_format = "DD-MM-YYYY"
    for c in (1, 10, 11, 12, 13):  # keep codes / phone as text
        ws.cell(row=r, column=c).number_format = "@"

last = ROWS + 1
dv_gender = DataValidation(type="list", formula1='"Male,Female"', allow_blank=True,
                           error="Choose Male or Female.", errorTitle="Gender")
dv_gender.add(f"C2:C{last}")
# Designation: suggestions only — the error alert is off so any other text is accepted.
# Keep in sync with src/lib/designations.ts.
DESIGNATIONS = [
    "Doctor", "Dentist", "Nurse", "Pharmacist", "Engineer", "Software engineer", "Teacher", "Professor",
    "Madrasa teacher", "Imam / Usthad", "Lawyer", "Accountant", "Banker", "Government employee", "Police",
    "Army", "Business", "Shop owner", "Contractor", "Electrician", "Mechanic", "Driver", "Farmer",
    "Working abroad (Gulf)", "Student", "Homemaker", "Retired",
]
lists = wb.create_sheet("Lists")
lists.sheet_state = "hidden"
for i, d in enumerate(DESIGNATIONS, start=1):
    lists.cell(row=i, column=1, value=d)
dv_job = DataValidation(type="list", formula1=f"Lists!$A$1:$A${len(DESIGNATIONS)}", allow_blank=True)
dv_job.showErrorMessage = False
dv_job.add(f"H2:H{last}")
ws.add_data_validation(dv_job)

dv_age = DataValidation(type="whole", operator="between", formula1="0", formula2="130", allow_blank=True,
                        error="Age in whole years, e.g. 70.", errorTitle="Age")
dv_age.add(f"E2:E{last}")
dv_ref = DataValidation(type="custom", formula1="COUNTIF($A$2:$A$%d,A2)=1" % last, allow_blank=True,
                        error="This Ref ID is already used on another row.", errorTitle="Duplicate Ref ID")
dv_ref.add(f"A2:A{last}")
for dv in (dv_gender, dv_age, dv_ref):
    dv.showErrorMessage = True
    ws.add_data_validation(dv)

# ---------------- How to fill sheet ----------------
hw = wb.create_sheet("How to fill", 0)
hw.sheet_view.showGridLines = False
hw.column_dimensions["A"].width = 3
for c, (_, width, _, _) in enumerate(COLUMNS, start=2):
    hw.column_dimensions[hw.cell(row=1, column=c).column_letter].width = width

def text(row, value, size=11, bold=False, color="222222"):
    cell = hw.cell(row=row, column=2, value=value)
    cell.font = Font(name=FONT, size=size, bold=bold, color=color)
    return cell

text(2, "Snehamanumma · Family details form", 18, True, GREEN)
text(3, "Fill one row per person on the “Family” sheet, then send this file back. It is loaded straight into the family tree app.", 11, color="555555")

text(5, "Steps", 13, True)
steps = [
    "1.  Choose a branch letter for your family (ask the organiser) — e.g. A, B, C… Give every person a Ref ID with it: A01, A02, A03…",
    "2.  Add everyone in your branch: yourselves, spouses, children, grandchildren. One row each.",
    "3.  Link people with Ref IDs: put the father's and mother's Ref ID on each child's row, and the spouse's Ref ID on one of the couple's rows.",
    "4.  A parent listed on another branch's sheet (e.g. Uppa = U01)? Just use their Ref ID — files are merged when imported.",
    "5.  Save the file (keep it as .xlsx) and send it back. Photos can be added later in the app.",
]
for i, s in enumerate(steps):
    text(6 + i, s)

text(12, "Colour legend", 13, True)
leg = [(REQ_FILL, "Required — every row needs these (columns marked *)"), (OPT_FILL, "Optional — fill what you know, leave the rest empty")]
for i, (fill, label) in enumerate(leg):
    sw = hw.cell(row=13 + i, column=2, value="")
    sw.fill = fill
    sw.border = BORDER
    c = hw.cell(row=13 + i, column=3, value=label)
    c.font = Font(name=FONT)

text(16, "Example (do not type these into the Family sheet)", 13, True)
for c, (name, _, required, _) in enumerate(COLUMNS, start=2):
    cell = hw.cell(row=17, column=c, value=f"{name} *" if required else name)
    cell.font = Font(name=FONT, bold=True, color="FFFFFF")
    cell.fill = PatternFill("solid", fgColor=GREEN if required else "4A8C77")
    cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    cell.border = BORDER
hw.row_dimensions[17].height = 32
for r, row in enumerate(EXAMPLES, start=18):
    for c, value in enumerate(row, start=2):
        cell = hw.cell(row=r, column=c, value=value)
        cell.font = Font(name=FONT, italic=True, color="555555")
        cell.border = BORDER
text(18 + len(EXAMPLES) + 1, "Abdul Rahman (A01) is the son of U01 and U02 and is married to Aysha (A02); Ashraf (A03) is their son.", 10, color="555555")
text(18 + len(EXAMPLES) + 2, "Don't know a date? Type just the year, give the Age instead, or write Late in Date of death. Leave a cell empty rather than guessing.", 10, color="555555")

wb.active = 1  # open on the Family sheet
wb.save(OUT)
print(f"wrote {OUT}")
