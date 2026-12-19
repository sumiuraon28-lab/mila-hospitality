#!/usr/bin/env python3
"""
Generates two publication-grade vector PDFs for MILA Hospitality Consultant:
  1. whatsapp-catalog/images/MILA_Owner_Representative_Pitch_2026.pdf (1-Page Executive Owner Pitch)
  2. whatsapp-catalog/images/MILA_Company_Brochure_2026.pdf           (4-Page Luxury Company Brochure)

Pure Python PDF 1.4 writer with embedded JPEG imagery (DCTDecode), vector shapes,
clean ASCII/WinAnsi typography, and clickable URI link annotations.
"""

import os
import struct
import zlib

# A4 Page Dimensions in points (72 pt = 1 inch)
W = 595.0
H = 842.0

# MILA Royal Emerald-Obsidian & Champagne Gold Palette (RGB 0..1)
C_BG_DEEP    = (0.027, 0.098, 0.075)   # #071913 deep emerald-obsidian
C_BG_CARD    = (0.047, 0.137, 0.106)   # #0C231B elevated emerald card
C_BG_DARK    = (0.039, 0.055, 0.047)   # #0A0E0C obsidian dark
C_BG_PANEL   = (0.063, 0.173, 0.133)   # #102C22 rich emerald accent card
C_GOLD       = (0.847, 0.722, 0.447)   # #D8B872 champagne gold
C_GOLD_BRIGHT= (0.925, 0.824, 0.584)   # #ECD295 bright champagne gold
C_GOLD_MUTED = (0.545, 0.467, 0.302)   # #8B774D muted gold border
C_GOLD_SUB   = (0.290, 0.255, 0.176)   # #4A412D subtle hairline gold
C_IVORY      = (0.969, 0.957, 0.922)   # #F7F4EB warm ivory
C_IVORY_MUTED= (0.788, 0.776, 0.737)   # #C9C6BC muted ivory body
C_STONE      = (0.620, 0.635, 0.604)   # #9EA29A cool warm stone


def jpeg_size(data: bytes):
    i = 2
    n = len(data)
    while i < n:
        while i < n and data[i] == 0xFF:
            i += 1
        if i >= n:
            break
        marker = data[i]
        i += 1
        if marker in (0xC0, 0xC1, 0xC2, 0xC3):
            h, w = struct.unpack(">HH", data[i + 3:i + 7])
            return w, h
        elif marker in (0xD8, 0xD9, 0x01) or (0xD0 <= marker <= 0xD7):
            continue
        else:
            length = struct.unpack(">H", data[i:i + 2])[0]
            i += length
    raise ValueError("Unable to read JPEG dimensions")


def pdf_escape(text: str) -> bytes:
    """Convert to clean 7-bit ASCII so every PDF viewer on Earth renders zero missing glyphs."""
    replacements = {
        "\u2014": "-",
        "\u2013": "-",
        "\u2022": "|",
        "\u2192": "->",
        "\u20b9": "Rs.",
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2026": "...",
        "\u00d7": "x",
    }
    for k, v in replacements.items():
        text = text.replace(k, v)
    raw = text.encode("ascii", errors="replace")
    out = bytearray()
    for b in raw:
        if b in (ord("("), ord(")"), ord("\\")):
            out.append(ord("\\"))
        out.append(b)
    return bytes(out)


def approx_text_width(text: str, font_key: str, size: float) -> float:
    """Conservative width estimator calibrated for both Helvetica/Times and DejaVu fallback."""
    narrow = set("ilI1.,;:'|!()[]/")
    wide = set("MWmw@#%&QGOD")
    base = 0.60 if font_key.startswith("T") else 0.61
    if font_key.endswith("B"):
        base += 0.055
    total = 0.0
    for ch in text:
        if ch in narrow:
            total += size * (base * 0.50)
        elif ch in wide:
            total += size * (base * 1.32)
        elif ch == " ":
            total += size * 0.31
        elif ch.isupper():
            total += size * (base * 1.16)
        else:
            total += size * base
    return total


def wrap_text(text: str, font_key: str, size: float, max_width: float):
    words = text.split(" ")
    lines = []
    curr = ""
    for w in words:
        cand = (curr + " " + w).strip()
        if approx_text_width(cand, font_key, size) <= max_width or not curr:
            curr = cand
        else:
            lines.append(curr)
            curr = w
    if curr:
        lines.append(curr)
    return lines


class PageCanvas:
    def __init__(self, width=W, height=H):
        self.w = width
        self.h = height
        self.ops = []
        self.links = []

    def _y(self, top_y: float) -> float:
        return self.h - top_y

    def _rgb_fill(self, c):
        self.ops.append(f"{c[0]:.3f} {c[1]:.3f} {c[2]:.3f} rg")

    def _rgb_stroke(self, c):
        self.ops.append(f"{c[0]:.3f} {c[1]:.3f} {c[2]:.3f} RG")

    def rect(self, x, y, w, h, fill=None, stroke=None, lw=0.75, radius=0.0):
        pdf_y = self.h - y - h
        if fill is not None:
            self._rgb_fill(fill)
        if stroke is not None:
            self._rgb_stroke(stroke)
            self.ops.append(f"{lw:.2f} w")

        if radius <= 0:
            self.ops.append(f"{x:.2f} {pdf_y:.2f} {w:.2f} {h:.2f} re")
        else:
            r = min(radius, w / 2.0, h / 2.0)
            k = 0.5522847498 * r
            x0, y0 = x, pdf_y
            x1, y1 = x + w, pdf_y + h
            self.ops.append(f"{x0 + r:.2f} {y0:.2f} m")
            self.ops.append(f"{x1 - r:.2f} {y0:.2f} l")
            self.ops.append(f"{x1 - r + k:.2f} {y0:.2f} {x1:.2f} {y0 + r - k:.2f} {x1:.2f} {y0 + r:.2f} c")
            self.ops.append(f"{x1:.2f} {y1 - r:.2f} l")
            self.ops.append(f"{x1:.2f} {y1 - r + k:.2f} {x1 - r + k:.2f} {y1:.2f} {x1 - r:.2f} {y1:.2f} c")
            self.ops.append(f"{x0 + r:.2f} {y1:.2f} l")
            self.ops.append(f"{x0 + r - k:.2f} {y1:.2f} {x0:.2f} {y1 - r + k:.2f} {x0:.2f} {y1 - r:.2f} c")
            self.ops.append(f"{x0:.2f} {y0 + r:.2f} l")
            self.ops.append(f"{x0:.2f} {y0 + r - k:.2f} {x0 + r - k:.2f} {y0:.2f} {x0 + r:.2f} {y0:.2f} c")
            self.ops.append("h")

        if fill is not None and stroke is not None:
            self.ops.append("B")
        elif fill is not None:
            self.ops.append("f")
        elif stroke is not None:
            self.ops.append("S")

    def line(self, x1, y1, x2, y2, color=C_GOLD_SUB, lw=0.7):
        self._rgb_stroke(color)
        self.ops.append(f"{lw:.2f} w")
        self.ops.append(f"{x1:.2f} {self._y(y1):.2f} m {x2:.2f} {self._y(y2):.2f} l S")

    def image(self, name: str, x, y, w, h, clip_radius=0.0):
        pdf_y = self.h - y - h
        self.ops.append("q")
        if clip_radius > 0:
            r = min(clip_radius, w / 2.0, h / 2.0)
            k = 0.5522847498 * r
            x0, y0 = x, pdf_y
            x1, y1 = x + w, pdf_y + h
            self.ops.append(f"{x0 + r:.2f} {y0:.2f} m")
            self.ops.append(f"{x1 - r:.2f} {y0:.2f} l")
            self.ops.append(f"{x1 - r + k:.2f} {y0:.2f} {x1:.2f} {y0 + r - k:.2f} {x1:.2f} {y0 + r:.2f} c")
            self.ops.append(f"{x1:.2f} {y1 - r:.2f} l")
            self.ops.append(f"{x1:.2f} {y1 - r + k:.2f} {x1 - r + k:.2f} {y1:.2f} {x1 - r:.2f} {y1:.2f} c")
            self.ops.append(f"{x0 + r:.2f} {y1:.2f} l")
            self.ops.append(f"{x0 + r - k:.2f} {y1:.2f} {x0:.2f} {y1 - r + k:.2f} {x0:.2f} {y1 - r:.2f} c")
            self.ops.append(f"{x0:.2f} {y0 + r:.2f} l")
            self.ops.append(f"{x0:.2f} {y0 + r - k:.2f} {x0 + r - k:.2f} {y0:.2f} {x0 + r:.2f} {y0:.2f} c")
            self.ops.append("h W n")
        self.ops.append(f"{w:.2f} 0 0 {h:.2f} {x:.2f} {pdf_y:.2f} cm /{name} Do")
        self.ops.append("Q")

    def text(self, x, y, txt: str, font="H", size=10.0, color=C_IVORY, align="left", char_space=0.0):
        w_est = approx_text_width(txt, font, size) + max(0, len(txt) - 1) * char_space
        draw_x = x
        if align == "center":
            draw_x = x - w_est / 2.0
        elif align == "right":
            draw_x = x - w_est
        pdf_y = self._y(y)
        self._rgb_fill(color)
        esc = pdf_escape(txt).decode("ascii")
        self.ops.append("BT")
        self.ops.append(f"/{font} {size:.2f} Tf")
        if char_space != 0.0:
            self.ops.append(f"{char_space:.2f} Tc")
        self.ops.append(f"1 0 0 1 {draw_x:.2f} {pdf_y:.2f} Tm")
        self.ops.append(f"({esc}) Tj")
        if char_space != 0.0:
            self.ops.append("0 Tc")
        self.ops.append("ET")

    def paragraph(self, x, y, txt: str, max_width: float, font="H", size=9.0, leading=12.6, color=C_IVORY_MUTED, align="left"):
        lines = wrap_text(txt, font, size, max_width)
        cy = y
        for ln in lines:
            self.text(x, cy, ln, font=font, size=size, color=color, align=align)
            cy += leading
        return cy

    def link(self, x, y, w, h, uri: str):
        pdf_y1 = self.h - y - h
        pdf_y2 = self.h - y
        self.links.append((x, pdf_y1, x + w, pdf_y2, uri))

    def mila_monogram(self, cx, cy, size=24.0):
        half = size / 2.0
        self.rect(cx - half - 4, cy - half - 4, size + 8, size + 8, fill=C_BG_DARK, stroke=C_GOLD, lw=1.0, radius=6.0)
        x0, x1 = cx - half + 3, cx + half - 3
        y_top, y_bot = cy - half + 4, cy + half - 4
        self._rgb_stroke(C_GOLD_BRIGHT)
        self.ops.append("1.65 w 1 J 1 j")
        self.ops.append(
            f"{x0:.2f} {self._y(y_bot):.2f} m "
            f"{x0:.2f} {self._y(y_top):.2f} l "
            f"{cx:.2f} {self._y(cy + 2):.2f} l "
            f"{x1:.2f} {self._y(y_top):.2f} l "
            f"{x1:.2f} {self._y(y_bot):.2f} l S"
        )
        self.rect(cx - 1.3, y_top - 0.5, 2.6, 2.6, fill=C_GOLD_BRIGHT, radius=1.3)

    def page_chrome(self, page_num=None, total_pages=None):
        self.rect(0, 0, self.w, self.h, fill=C_BG_DEEP)
        self.rect(14, 14, self.w - 28, self.h - 28, stroke=C_GOLD_SUB, lw=0.85, radius=4.0)
        self.rect(18, 18, self.w - 36, self.h - 36, stroke=(0.15, 0.24, 0.20), lw=0.45, radius=3.0)
        if page_num is not None and total_pages is not None:
            self.line(34, self.h - 38, self.w - 34, self.h - 38, color=C_GOLD_SUB, lw=0.6)
            self.text(36, self.h - 25, "MILA HOSPITALITY CONSULTANT   |   +91 91879 42421   |   milahospitalityconsultant.in",
                      font="H", size=7.4, color=C_STONE)
            self.text(self.w - 36, self.h - 25, f"Page {page_num} of {total_pages}",
                      font="HB", size=7.4, color=C_GOLD, align="right")
            self.link(34, self.h - 36, 360, 18, "https://milahospitalityconsultant.in")

    def stream_bytes(self) -> bytes:
        return ("\n".join(self.ops) + "\n").encode("ascii")


class PDFBuilder:
    def __init__(self, title: str, author="MILA Hospitality Consultant"):
        self.title = title
        self.author = author
        self.images = {}
        self.pages = []

    def add_jpeg(self, name: str, path: str):
        with open(path, "rb") as f:
            data = f.read()
        iw, ih = jpeg_size(data)
        self.images[name] = (data, iw, ih)

    def add_page(self, canvas: PageCanvas):
        self.pages.append(canvas)

    def save(self, out_path: str):
        objs = []

        def new_obj(content: bytes) -> int:
            objs.append(content)
            return len(objs)

        font_map = {
            "H":  "Helvetica",
            "HB": "Helvetica-Bold",
            "HI": "Helvetica-Oblique",
            "T":  "Times-Roman",
            "TB": "Times-Bold",
            "TI": "Times-Italic",
        }
        font_ids = {}
        for k, base in font_map.items():
            font_ids[k] = new_obj(
                f"<< /Type /Font /Subtype /Type1 /BaseFont /{base} /Encoding /WinAnsiEncoding >>".encode("ascii")
            )

        img_ids = {}
        for name, (data, iw, ih) in self.images.items():
            hdr = (
                f"<< /Type /XObject /Subtype /Image /Width {iw} /Height {ih} "
                f"/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length {len(data)} >>\nstream\n"
            ).encode("ascii")
            img_ids[name] = new_obj(hdr + data + b"\nendstream")

        font_dict_str = " ".join(f"/{k} {oid} 0 R" for k, oid in font_ids.items())
        xobj_dict_str = " ".join(f"/{k} {oid} 0 R" for k, oid in img_ids.items())
        res_id = new_obj(
            f"<< /Font << {font_dict_str} >> /XObject << {xobj_dict_str} >> >>".encode("ascii")
        )

        pages_id = new_obj(b"PLACEHOLDER")
        page_obj_ids = []

        for p in self.pages:
            raw_stream = p.stream_bytes()
            comp = zlib.compress(raw_stream, level=9)
            stream_obj = new_obj(
                f"<< /Length {len(comp)} /Filter /FlateDecode >>\nstream\n".encode("ascii")
                + comp
                + b"\nendstream"
            )
            annot_ids = []
            for x1, y1, x2, y2, uri in p.links:
                u_esc = uri.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
                aid = new_obj(
                    f"<< /Type /Annot /Subtype /Link /Rect [{x1:.2f} {y1:.2f} {x2:.2f} {y2:.2f}] "
                    f"/Border [0 0 0] /A << /Type /Action /S /URI /URI ({u_esc}) >> >>".encode("ascii")
                )
                annot_ids.append(aid)
            annots_str = ""
            if annot_ids:
                annots_str = " /Annots [" + " ".join(f"{a} 0 R" for a in annot_ids) + "]"
            pid = new_obj(
                f"<< /Type /Page /Parent {pages_id} 0 R /MediaBox [0 0 {p.w:.2f} {p.h:.2f}] "
                f"/Resources {res_id} 0 R /Contents {stream_obj} 0 R{annots_str} >>".encode("ascii")
            )
            page_obj_ids.append(pid)

        kids = " ".join(f"{pid} 0 R" for pid in page_obj_ids)
        objs[pages_id - 1] = f"<< /Type /Pages /Kids [{kids}] /Count {len(page_obj_ids)} >>".encode("ascii")

        catalog_id = new_obj(f"<< /Type /Catalog /Pages {pages_id} 0 R >>".encode("ascii"))
        info_id = new_obj(
            f"<< /Title ({pdf_escape(self.title).decode('ascii')}) "
            f"/Author ({pdf_escape(self.author).decode('ascii')}) >>".encode("ascii")
        )

        out = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
        offsets = [0]
        for idx, body in enumerate(objs, start=1):
            offsets.append(len(out))
            out.extend(f"{idx} 0 obj\n".encode("ascii"))
            out.extend(body)
            out.extend(b"\nendobj\n")

        xref_pos = len(out)
        out.extend(f"xref\n0 {len(objs) + 1}\n".encode("ascii"))
        out.extend(b"0000000000 65535 f \n")
        for off in offsets[1:]:
            out.extend(f"{off:010d} 00000 n \n".encode("ascii"))
        out.extend(
            f"trailer\n<< /Size {len(objs) + 1} /Root {catalog_id} 0 R /Info {info_id} 0 R >>\n"
            f"startxref\n{xref_pos}\n%%EOF\n".encode("ascii")
        )

        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        with open(out_path, "wb") as f:
            f.write(out)


def build_one_page_pitch(hero_path: str, out_path: str):
    pdf = PDFBuilder("MILA Hospitality Consultant - Owner's Representative Pitch (2026)")
    pdf.add_jpeg("HERO", hero_path)
    c = PageCanvas()
    c.page_chrome()

    # Header top strip
    c.mila_monogram(52, 52, size=22)
    c.text(80, 46, "MILA HOSPITALITY CONSULTANT", font="TB", size=12.8, color=C_GOLD_BRIGHT, char_space=0.4)
    c.text(80, 60, "BENGALURU HQ  |  PAN-INDIA TURNKEY ADVISORY & STAFFING", font="H", size=6.9, color=C_STONE, char_space=0.3)

    # Top-right Owner-Only pill
    c.rect(402, 36, 159, 24, fill=C_BG_CARD, stroke=C_GOLD, lw=0.9, radius=12)
    c.text(481.5, 51, "EXECUTIVE OWNER BRIEF", font="HB", size=7.2, color=C_GOLD_BRIGHT, align="center", char_space=0.5)

    # Hero visual strip
    c.image("HERO", 34, 78, W - 68, 134, clip_radius=7)
    c.rect(34, 78, W - 68, 134, stroke=C_GOLD_MUTED, lw=0.9, radius=7)
    c.rect(34, 158, W - 68, 54, fill=(0.025, 0.068, 0.052), radius=0)
    c.line(34, 158, W - 34, 158, color=C_GOLD_MUTED, lw=0.6)
    c.text(46, 179, "Your Owner's Representative - From Day 0 to Profit",
           font="TB", size=14.0, color=C_IVORY)
    c.text(46, 198, "Protecting Hotel, Resort, Restaurant, Bar & Pub Owners From Lease, CAPEX, Licensing & Staffing Traps.",
           font="H", size=7.7, color=C_GOLD_BRIGHT)

    # Section 1: Why MILA Sits 100% on the Owner's Side
    y = 232
    c.text(34, y, "WHY OWNERS APPOINT MILA BEFORE SPENDING A SINGLE LAKH", font="HB", size=7.8, color=C_GOLD, char_space=0.6)
    y += 9
    c.rect(34, y, W - 68, 76, fill=C_BG_CARD, stroke=C_GOLD_SUB, lw=0.8, radius=6)
    cols = [
        ("Real Estate Brokers", "Earn when you sign fast - even on a 25% rent trap or missing OC."),
        ("Designers & Vendors", "Earn more when you overspend on interiors & extra machines."),
        ("Typical Consultants", "Hand over a PDF & menu, then vanish on Opening Night."),
        ("MILA Hospitality", "Sits 100% on the Owner's side - protecting capital & margin."),
    ]
    cw = (W - 68) / 4.0
    for i, (head, desc) in enumerate(cols):
        cx = 34 + i * cw
        if i == 3:
            c.rect(cx, y, cw, 76, fill=C_BG_PANEL, stroke=C_GOLD, lw=1.0, radius=6)
        elif i > 0:
            c.line(cx, y + 8, cx, y + 68, color=C_GOLD_SUB, lw=0.5)
        hcol = C_GOLD_BRIGHT if i == 3 else C_IVORY
        dcol = C_IVORY if i == 3 else C_STONE
        c.text(cx + 9, y + 20, head, font="HB", size=7.6, color=hcol)
        c.paragraph(cx + 9, y + 34, desc, cw - 20, font="H", size=7.0, leading=9.8, color=dcol)

    # Section 2: The 5 Day-0 Profit Killers We Eliminate
    y += 96
    c.text(34, y, "THE 5 DAY-0 PROFIT KILLERS MILA PROTECTS YOU FROM", font="HB", size=7.8, color=C_GOLD, char_space=0.6)
    y += 9
    killers = [
        ("01", "Dead Rent & Lease Traps (Before Signing)",
         "Verify OC, commercial zoning, exhaust ducts & CL-9 distance rules; structure a 120-day / license-linked rent-free fit-out window."),
        ("02", "30-50% CAPEX Overruns & Vendor Kickbacks",
         "Lock architect-ready Kitchen & Bar CAD first, audit every equipment quote independently, and protect your 6-month cash reserve."),
        ("03", "Sequential Licensing & Compliance Gridlock",
         "Run BBMP Trade, Fire NOC (kitchen hood suppression), FSSAI, KSPCB & Excise in parallel so payroll never bleeds on a closed site."),
        ("04", "Chef Dependency & 15-Day Staff Ghosting",
         "Lock Owner-Owned Recipe & Bar BOM Playbooks + recruit vetted teams via MILA App (Rs. 0 Candidate Fee + Rs. 3,000 60-Day Reward)."),
        ("05", "Silent 3-5% Liquor, Food & Cash Pilferage",
         "Install daily POS reconciliation, bar pour-cost controls, Swiggy/Zomato commission defense & 60-day margin turnaround audits."),
    ]
    for num, title, body in killers:
        c.rect(34, y, W - 68, 47, fill=C_BG_CARD, stroke=C_GOLD_SUB, lw=0.7, radius=5)
        c.rect(42, y + 10, 28, 27, fill=C_BG_DARK, stroke=C_GOLD, lw=0.8, radius=4)
        c.text(56, y + 27, num, font="TB", size=10.5, color=C_GOLD_BRIGHT, align="center")
        c.text(80, y + 18, title, font="HB", size=8.6, color=C_IVORY)
        c.paragraph(80, y + 31, body, W - 134, font="H", size=7.3, leading=9.8, color=C_IVORY_MUTED)
        y += 53

    # Section 3: 3-Step Modular Engagement Path
    y += 10
    c.text(34, y, "HOW WE WORK - TRANSPARENT, MILESTONE-BASED ENGAGEMENT", font="HB", size=7.8, color=C_GOLD, char_space=0.6)
    y += 9
    steps = [
        ("STEP 1  |  DAY 0 ENTRY", "Before-You-Spend Audit",
         "Lease, Rent-to-Revenue & CAPEX Reality Check (or 60-Day Margin Audit for running venues). Fast clarity before spending crores."),
        ("STEP 2  |  CORE MANDATE", "Turnkey Owner Launch",
         "Kitchen/Bar CAD, vendor quote audits, parallel licensing roadmap, menu engineering, SOPs & full pre-opening supervision."),
        ("STEP 3  |  ONGOING SHIELD", "Retention Staffing & Audits",
         "Vetted Head Chefs, Mixologists, GMs & opening brigades via the MILA App + monthly pour-cost & hygiene compliance checks."),
    ]
    sw = (W - 68 - 16) / 3.0
    for i, (tag, head, body) in enumerate(steps):
        sx = 34 + i * (sw + 8)
        c.rect(sx, y, sw, 86, fill=C_BG_PANEL if i == 1 else C_BG_CARD, stroke=C_GOLD if i == 1 else C_GOLD_SUB, lw=0.85, radius=6)
        c.text(sx + 10, y + 16, tag, font="HB", size=6.4, color=C_GOLD, char_space=0.4)
        c.text(sx + 10, y + 31, head, font="TB", size=9.2, color=C_IVORY)
        c.paragraph(sx + 10, y + 45, body, sw - 22, font="H", size=7.0, leading=9.8, color=C_IVORY_MUTED)

    # Bottom Clickable Gold CTA Band
    y += 98
    c.rect(34, y, W - 68, 54, fill=C_GOLD, stroke=C_GOLD_BRIGHT, lw=1.0, radius=7)
    c.text(W / 2.0, y + 22, "BOOK YOUR COMPLIMENTARY 20-MINUTE OWNER STRATEGY CALL", font="HB", size=9.6, color=C_BG_DARK, align="center", char_space=0.2)
    c.text(W / 2.0, y + 39, "WhatsApp Partner Desk: +91 91879 42421   |   info@milahospitalityconsultant.in   |   milahospitalityconsultant.in",
           font="HB", size=7.0, color=C_BG_DEEP, align="center")
    c.link(34, y, W - 68, 54, "https://wa.me/919187942421?text=Hi%20MILA%2C%20I%20would%20like%20to%20book%20the%20Free%2020-Min%20Owner%20Strategy%20Call.")

    # Footer links strip
    c.text(W / 2.0, H - 25, "Official Android App (Google Play): milahospitalityconsultant.in/app   |   Bengaluru HQ | Mumbai | Delhi NCR | Goa | Hyderabad | Pan-India",
           font="H", size=6.7, color=C_STONE, align="center")
    c.link(34, H - 36, 300, 16, "https://milahospitalityconsultant.in/app")

    pdf.add_page(c)
    pdf.save(out_path)


def build_company_brochure(hero_path: str, out_path: str):
    pdf = PDFBuilder("MILA Hospitality Consultant - Corporate Company Brochure (2026)")
    pdf.add_jpeg("HERO", hero_path)

    # =========================================================================
    # PAGE 1: LUXURY EDITORIAL COVER
    # =========================================================================
    p1 = PageCanvas()
    p1.page_chrome()

    p1.mila_monogram(W / 2.0, 72, size=32)
    p1.text(W / 2.0, 118, "MILA HOSPITALITY CONSULTANT", font="TB", size=13.5, color=C_GOLD_BRIGHT, align="center", char_space=1.6)
    p1.text(W / 2.0, 134, "ELEVATING STANDARDS ACROSS INDIAN HOSPITALITY", font="H", size=7.6, color=C_STONE, align="center", char_space=1.2)
    p1.line(W / 2.0 - 85, 146, W / 2.0 + 85, 146, color=C_GOLD_MUTED, lw=0.8)

    # Full-width Luxury Architectural Photograph
    p1.image("HERO", 34, 166, W - 68, 294, clip_radius=8)
    p1.rect(34, 166, W - 68, 294, stroke=C_GOLD, lw=1.1, radius=8)

    # Cover Edition Pill
    p1.rect(W / 2.0 - 155, 484, 310, 24, fill=C_BG_CARD, stroke=C_GOLD, lw=0.9, radius=12)
    p1.text(W / 2.0, 499, "CORPORATE CAPABILITY BROCHURE  |  2026 EDITION", font="HB", size=7.2, color=C_GOLD_BRIGHT, align="center", char_space=0.6)

    p1.text(W / 2.0, 544, "Your Owner's Representative", font="TB", size=24.0, color=C_IVORY, align="center")
    p1.text(W / 2.0, 576, "From Day 0 to Profit.", font="TB", size=24.0, color=C_GOLD_BRIGHT, align="center")
    p1.paragraph(
        W / 2.0, 606,
        "Turnkey Pre-Opening Advisory  |  Commercial Kitchen & Bar Engineering  |  Profit Turnaround Audits  |  Retention-Backed Executive & Operational Staffing for Hotels, Resorts, Restaurants, Bars, Pubs & Cafes Across India.",
        450, font="H", size=8.9, leading=13.8, color=C_IVORY_MUTED, align="center"
    )

    # 4 Stat Pillars
    stats = [
        ("15+ Yrs", "Luxury Leadership"),
        ("30+", "Hotels & Resorts"),
        ("20+", "Restaurants & Bars"),
        ("10+ Hubs", "Bengaluru HQ | India"),
    ]
    sw = (W - 68 - 24) / 4.0
    sy = 674
    for i, (val, lbl) in enumerate(stats):
        sx = 34 + i * (sw + 8)
        p1.rect(sx, sy, sw, 64, fill=C_BG_CARD, stroke=C_GOLD_SUB, lw=0.85, radius=6)
        p1.text(sx + sw / 2.0, sy + 29, val, font="TB", size=15.0, color=C_GOLD_BRIGHT, align="center")
        p1.text(sx + sw / 2.0, sy + 48, lbl, font="H", size=7.2, color=C_IVORY_MUTED, align="center")

    # Cover footer bar
    p1.rect(34, 758, W - 68, 48, fill=C_BG_DARK, stroke=C_GOLD_MUTED, lw=0.85, radius=6)
    p1.text(48, 778, "DIRECT PARTNER DESK: +91 91879 42421", font="HB", size=8.6, color=C_GOLD_BRIGHT)
    p1.text(48, 793, "info@milahospitalityconsultant.in  |  Bengaluru, Karnataka, India", font="H", size=7.4, color=C_STONE)
    p1.text(W - 48, 786, "milahospitalityconsultant.in", font="HB", size=8.6, color=C_IVORY, align="right")
    p1.link(34, 758, W - 68, 48, "https://milahospitalityconsultant.in")
    pdf.add_page(p1)

    # =========================================================================
    # PAGE 2: THE OWNER-SIDE PHILOSOPHY & 5 DAY-0 RISKS
    # =========================================================================
    p2 = PageCanvas()
    p2.page_chrome(page_num=2, total_pages=4)

    p2.text(34, 52, "01  |  THE MILA DIFFERENCE", font="HB", size=8.0, color=C_GOLD, char_space=1.0)
    p2.text(34, 76, "Why Hospitality Ventures Lose Lakhs Before Day 1", font="TB", size=16.8, color=C_IVORY)
    p2.paragraph(
        34, 98,
        "Most hotels, restaurants, bars, and cafes in India do not struggle because of weak ambition. They bleed capital in Year 1 because every other party at the table is incentivized to make the owner spend faster - while nobody owns the final P&L.",
        W - 76, font="H", size=8.8, leading=13.0, color=C_IVORY_MUTED
    )

    # Comparison Table: Others vs MILA
    ty = 148
    p2.rect(34, ty, W - 68, 24, fill=C_GOLD, radius=4)
    p2.text(44, ty + 15, "WHO SITS AT THE TABLE", font="HB", size=7.4, color=C_BG_DARK)
    p2.text(182, ty + 15, "THEIR TYPICAL INCENTIVE", font="HB", size=7.4, color=C_BG_DARK)
    p2.text(372, ty + 15, "HOW MILA PROTECTS THE OWNER", font="HB", size=7.4, color=C_BG_DARK)

    rows = [
        ("Real Estate Brokers", "Close the lease fast - even with 20%+ rent traps or missing OC.",
         "Pre-lease OC, zoning, exhaust & 120-day rent-free clause audit."),
        ("Interior Designers", "Design expensive Instagram spaces that blow CAPEX by 30-50%.",
         "Ergonomic BOH/FOH flow first; strict CAPEX & working-capital lock."),
        ("Equipment Vendors", "Push oversized kitchen & bar machines with hidden markups.",
         "Independent BOQ & vendor quote audit - zero vendor kickbacks."),
        ("Typical Consultants", "Deliver a menu PDF & vanish the morning after soft launch.",
         "Day-0 to Month-6 accountability, SOPs, recipe ownership & audits."),
        ("Staffing Brokers", "Charge candidates & push unvetted staff who quit in 15 days.",
         "Rs. 0 Candidate Fee + Rs. 3,000 60-Day Retention Reward via App."),
    ]
    ry = ty + 28
    for i, (who, inc, mila) in enumerate(rows):
        bg = C_BG_CARD if i % 2 == 0 else C_BG_DARK
        p2.rect(34, ry, W - 68, 44, fill=bg, stroke=C_GOLD_SUB, lw=0.5, radius=3)
        p2.text(44, ry + 25, who, font="HB", size=7.9, color=C_GOLD_BRIGHT)
        p2.paragraph(182, ry + 16, inc, 174, font="H", size=7.2, leading=10.0, color=C_STONE)
        p2.paragraph(372, ry + 16, mila, 176, font="HB", size=7.2, leading=10.0, color=C_IVORY)
        ry += 47

    # The 5 Day-0 Pillars Box
    y = ry + 16
    p2.text(34, y, "FIVE CRITICAL CAPITAL RISKS MILA ELIMINATES FROM DAY 0", font="HB", size=8.0, color=C_GOLD, char_space=0.8)
    y += 11
    pillars = [
        ("1. Dead Rent & Licensing Gridlock",
         "Aligning BBMP/Municipal Trade, Fire NOC (kitchen hood suppression), FSSAI, KSPCB & Karnataka Excise (CL-9) in parallel so rent and payroll never bleed on a shuttered site."),
        ("2. Uncontrolled CAPEX & Equipment Over-Engineering",
         "Locking menu-driven kitchen CAD and bar speed-rail geometry before civil work begins - saving Rs. 5-20+ Lakhs in rework and unnecessary machinery."),
        ("3. Chef Dependency & Quality Breakdown",
         "Every recipe, portion gram, yield %, and cocktail BOM is documented and owned by the venue - never trapped in one departing Head Chef's memory."),
        ("4. High Kitchen & Bar Attrition (50%+ Industry Rate)",
         "Eliminating abrupt staff walkouts through practical trade trials and our industry-first Rs. 0 Candidate Fee + Rs. 3,000 60-Day Retention Reward ecosystem."),
        ("5. Silent Margin & Aggregator Leakage",
         "Stopping 3-5% unmonitored liquor/inventory pilferage and defending against 25-35% Swiggy/Zomato commissions via dine-in engineering & direct repeat loops."),
    ]
    for title, desc in pillars:
        p2.rect(34, y, W - 68, 52, fill=C_BG_CARD, stroke=C_GOLD_SUB, lw=0.7, radius=5)
        p2.rect(34, y, 4, 52, fill=C_GOLD, radius=2)
        p2.text(48, y + 17, title, font="HB", size=8.6, color=C_GOLD_BRIGHT)
        p2.paragraph(48, y + 30, desc, W - 104, font="H", size=7.4, leading=10.2, color=C_IVORY_MUTED)
        y += 58

    pdf.add_page(p2)

    # =========================================================================
    # PAGE 3: CORE TURNKEY VERTICALS & RETENTION-SHIELD STAFFING
    # =========================================================================
    p3 = PageCanvas()
    p3.page_chrome(page_num=3, total_pages=4)

    p3.text(34, 52, "02  |  TURNKEY SOLUTIONS & ASSET VERTICALS", font="HB", size=8.0, color=C_GOLD, char_space=1.0)
    p3.text(34, 76, "Built for Every High-Margin Hospitality Format", font="TB", size=17.5, color=C_IVORY)
    p3.paragraph(
        34, 98,
        "Whether launching a 40-key boutique resort in Coorg, a craft cocktail bar in Indiranagar, a specialty cafe on Sarjapur Road, or turning around an operating hotel, MILA deploys modular or end-to-end execution tailored to your scale.",
        W - 76, font="H", size=8.7, leading=12.8, color=C_IVORY_MUTED
    )

    # 2x2 Asset Verticals Grid
    verticals = [
        ("LODGING & BOUTIQUE RESORTS", "Hotels, Heritage & Estate Retreats",
         [
             "Greenfield feasibility, ADR/RevPAR & 3-year P&L model",
             "BOH/FOH zoning, FF&E & OS&E procurement control",
             "OTA revenue setup & weekend corridor strategy",
             "Coorg, Chikmagalur, Nandi Hills, Goa & Pan-India",
         ]),
        ("FULL-SERVICE F&B & CAFES", "Fine Dining, Restaurants & Cafes",
         [
             "Architect-coordinated commercial kitchen CAD & MEP",
             "Menu engineering, BOM costing & food-cost control",
             "High-throughput espresso bar & barista calibration",
             "Modular pay-as-you-go packs for indie founders",
         ]),
        ("NIGHTLIFE, BARS & BREWERIES", "Cocktail Lounges, Pubs & Breweries",
         [
             "Speed-rail bar ergonomics for peak Saturday volume",
             "Signature mixology lab & glassware curation",
             "Excise readiness & strict bar pour-cost controls",
             "Inventory shrinkage locks & beverage engineering",
         ]),
        ("60-DAY PROFIT TURNAROUND", "For Operating Venues Losing Margin",
         [
             "48-hour diagnostic of rent, payroll & pour-cost leaks",
             "Swiggy/Zomato commission defense & direct ordering",
             "Mock FSSAI raid-proof audit & kitchen backup SOPs",
             "Mystery guest evaluations & live staff retraining",
         ]),
    ]
    vw = (W - 68 - 12) / 2.0
    vh = 166
    vx_positions = [34, 34 + vw + 12]
    vy_positions = [148, 148 + vh + 12]

    for idx, (tag, sub, bullets) in enumerate(verticals):
        vx = vx_positions[idx % 2]
        vy = vy_positions[idx // 2]
        p3.rect(vx, vy, vw, vh, fill=C_BG_CARD, stroke=C_GOLD_MUTED if idx in (0, 3) else C_GOLD_SUB, lw=0.85, radius=7)
        p3.text(vx + 13, vy + 21, tag, font="HB", size=7.3, color=C_GOLD, char_space=0.6)
        p3.text(vx + 13, vy + 37, sub, font="TB", size=10.2, color=C_IVORY)
        p3.line(vx + 13, vy + 46, vx + vw - 13, vy + 46, color=C_GOLD_SUB, lw=0.6)
        by = vy + 62
        for b in bullets:
            p3.rect(vx + 13, by - 5, 3.8, 3.8, fill=C_GOLD, radius=1.9)
            by = p3.paragraph(vx + 23, by, b, vw - 38, font="H", size=7.5, leading=10.2, color=C_IVORY_MUTED)
            by += 4.5

    # Spotlight Section: MILA Retention-Shield Hiring & Official Android App
    sy = 508
    p3.rect(34, sy, W - 68, 274, fill=C_BG_PANEL, stroke=C_GOLD, lw=1.1, radius=8)
    p3.rect(48, sy + 16, 226, 20, fill=C_GOLD, radius=10)
    p3.text(161, sy + 29, "OUR UNFAIR COMPETITIVE ADVANTAGE", font="HB", size=7.0, color=C_BG_DARK, align="center", char_space=0.5)

    p3.text(48, sy + 56, "MILA Retention-Shield Hiring & Live Android App", font="TB", size=14.8, color=C_IVORY)
    p3.paragraph(
        48, sy + 73,
        "Unlike traditional agencies that charge desperate candidates and push unvetted staff who vanish within 15 days, MILA operates its own live Google Play recruitment ecosystem built specifically to maximize team retention for hotel, bar, and restaurant owners.",
        W - 104, font="H", size=8.1, leading=12.0, color=C_IVORY_MUTED
    )

    m_data = [
        ("Rs. 0 Fee", "100% Zero Candidate Fee", "Attracts honest, top-tier culinary, bar & management talent."),
        ("Rs. 3,000", "60-Day Retention Reward", "Direct reward paid to placed staff completing 60 continuous days."),
        ("Trade Vetted", "Practical Skill Trials", "Hands-on vetting for GMs, Head Chefs, Mixologists & Brigades."),
    ]
    mw = (W - 96 - 16) / 3.0
    my = sy + 120
    for i, (big, mid, sm) in enumerate(m_data):
        mx = 48 + i * (mw + 8)
        p3.rect(mx, my, mw, 80, fill=C_BG_DARK, stroke=C_GOLD_MUTED, lw=0.75, radius=6)
        p3.text(mx + 10, my + 23, big, font="TB", size=13.0, color=C_GOLD_BRIGHT)
        p3.text(mx + 10, my + 38, mid, font="HB", size=7.5, color=C_IVORY)
        p3.paragraph(mx + 10, my + 50, sm, mw - 22, font="H", size=6.9, leading=9.4, color=C_STONE)

    p3.paragraph(
        48, sy + 216,
        "Key Roles Placed: General Managers | Executive & Head Chefs | Sous Chefs & CDPs | Head Mixologists | Specialty Baristas | F&B Managers | Full Pre-Opening Teams",
        W - 104, font="HB", size=7.3, leading=10.2, color=C_GOLD_BRIGHT
    )
    p3.rect(48, sy + 242, 330, 21, fill=C_BG_DARK, stroke=C_GOLD_SUB, lw=0.65, radius=4)
    p3.text(58, sy + 255, "Official MILA App (Google Play): milahospitalityconsultant.in/app", font="HB", size=7.5, color=C_IVORY)
    p3.link(48, sy + 242, 330, 21, "https://milahospitalityconsultant.in/app")

    pdf.add_page(p3)

    # =========================================================================
    # PAGE 4: 4-PHASE ROADMAP, PAN-INDIA FOOTPRINT & DIRECT PARTNER DESK
    # =========================================================================
    p4 = PageCanvas()
    p4.page_chrome(page_num=4, total_pages=4)

    p4.text(34, 52, "03  |  EXECUTION ROADMAP & NATIONAL FOOTPRINT", font="HB", size=8.0, color=C_GOLD, char_space=1.0)
    p4.text(34, 76, "From Bare Shell to Profitable Operations in 4 Phases", font="TB", size=16.5, color=C_IVORY)

    phases = [
        ("PHASE 01", "Days 0 - 15  |  Before-You-Spend Shield",
         "Location & catchment audit, rent-to-revenue viability check, OC/zoning/Fire NOC pre-check, CAPEX budgeting & 3-year investor P&L model."),
        ("PHASE 02", "Days 15 - 60  |  Architecture, BOQ & Parallel Licensing",
         "Commercial kitchen CAD & speed-rail bar engineering, independent equipment quote audits, MEP coordination & parallel BBMP/Fire/FSSAI/Excise tracking."),
        ("PHASE 03", "Days 45 - 90  |  Recipe Ownership, SOPs & Team Build",
         "Menu engineering, standardized recipe & cocktail BOM costing (100% owner-owned), departmental SOP manuals, POS setup & retention-backed team hiring."),
        ("PHASE 04", "Launch & Month 1-6  |  Governance & Profit Protection",
         "Soft-launch trials, service rehearsals, opening-week floor command, daily food/bar pour-cost reconciliation & 60-day margin audits."),
    ]
    py = 100
    for badge, head, desc in phases:
        p4.rect(34, py, W - 68, 66, fill=C_BG_CARD, stroke=C_GOLD_SUB, lw=0.75, radius=6)
        p4.rect(44, py + 12, 74, 42, fill=C_BG_DARK, stroke=C_GOLD, lw=0.85, radius=5)
        p4.text(81, py + 37, badge, font="HB", size=8.4, color=C_GOLD_BRIGHT, align="center")
        p4.text(132, py + 23, head, font="HB", size=9.2, color=C_IVORY)
        p4.paragraph(132, py + 38, desc, W - 186, font="H", size=7.6, leading=10.6, color=C_IVORY_MUTED)
        py += 74

    # Pan-India Footprint Grid
    y = py + 14
    p4.text(34, y, "PAN-INDIA OPERATING FOOTPRINT  |  10 REGIONAL ADVISORY DESKS", font="HB", size=7.8, color=C_GOLD, char_space=0.8)
    y += 12
    hubs = [
        ("BENGALURU (HQ)", "Indiranagar, Koramangala, HSR, Whitefield, Sarjapur & Nandi Hills"),
        ("SOUTH LEISURE", "Coorg, Chikmagalur, Chennai, Kochi & Coimbatore"),
        ("WEST INDIA", "Mumbai, Pune & Goa Heritage / Beach Corridors"),
        ("NORTH INDIA", "New Delhi, Gurugram, Noida, Jaipur & Himalayan Retreats"),
        ("DECCAN & CENTRAL", "Hyderabad Jubilee Hills, Banjara Hills & HITEC City"),
        ("EAST & NORTHEAST", "Kolkata, Guwahati, Ranchi & Northeast Tourism Corridors"),
    ]
    hw = (W - 68 - 10) / 2.0
    for i, (region, areas) in enumerate(hubs):
        hx = 34 + (i % 2) * (hw + 10)
        hy = y + (i // 2) * 46
        p4.rect(hx, hy, hw, 40, fill=C_BG_CARD, stroke=C_GOLD_SUB, lw=0.65, radius=5)
        p4.text(hx + 10, hy + 16, region, font="HB", size=7.6, color=C_GOLD_BRIGHT, char_space=0.4)
        p4.text(hx + 10, hy + 30, areas, font="H", size=6.9, color=C_IVORY_MUTED)

    # Final Direct Partner Desk Executive Card
    cy = y + 3 * 46 + 18
    p4.rect(34, cy, W - 68, 200, fill=C_BG_PANEL, stroke=C_GOLD, lw=1.2, radius=8)
    p4.mila_monogram(W / 2.0, cy + 32, size=24)
    p4.text(W / 2.0, cy + 68, "Ready to Build or Protect Your Hospitality Venture?", font="TB", size=14.6, color=C_IVORY, align="center")
    p4.text(W / 2.0, cy + 86, "Schedule a confidential, complimentary 20-minute Owner Strategy Call with our Partner Desk.",
            font="H", size=8.2, color=C_IVORY_MUTED, align="center")

    # Clickable Gold WhatsApp Button
    btn_w = 356
    btn_x = (W - btn_w) / 2.0
    p4.rect(btn_x, cy + 102, btn_w, 34, fill=C_GOLD, stroke=C_GOLD_BRIGHT, lw=1.0, radius=6)
    p4.text(W / 2.0, cy + 123, "WHATSAPP PARTNER DESK:  +91 91879 42421  ->", font="HB", size=9.2, color=C_BG_DARK, align="center", char_space=0.3)
    p4.link(btn_x, cy + 102, btn_w, 34, "https://wa.me/919187942421?text=Hi%20MILA%2C%20I%20reviewed%20your%20brochure%20and%20would%20like%20to%20book%20a%20Free%2020-Min%20Owner%20Strategy%20Call.")

    # Contact Details Strip inside Card
    p4.line(54, cy + 150, W - 54, cy + 150, color=C_GOLD_SUB, lw=0.6)
    p4.text(54, cy + 168, "Website:", font="HB", size=7.6, color=C_GOLD)
    p4.text(104, cy + 168, "https://milahospitalityconsultant.in", font="H", size=7.6, color=C_IVORY)
    p4.link(54, cy + 156, 230, 16, "https://milahospitalityconsultant.in")

    p4.text(318, cy + 168, "Email:", font="HB", size=7.6, color=C_GOLD)
    p4.text(356, cy + 168, "info@milahospitalityconsultant.in", font="H", size=7.6, color=C_IVORY)

    p4.text(54, cy + 186, "Android App:", font="HB", size=7.6, color=C_GOLD)
    p4.text(118, cy + 186, "https://milahospitalityconsultant.in/app", font="H", size=7.6, color=C_IVORY)
    p4.link(54, cy + 174, 240, 16, "https://milahospitalityconsultant.in/app")

    p4.text(318, cy + 186, "HQ:", font="HB", size=7.6, color=C_GOLD)
    p4.text(342, cy + 186, "Bengaluru, Karnataka, India", font="H", size=7.6, color=C_IVORY)

    pdf.add_page(p4)
    pdf.save(out_path)


if __name__ == "__main__":
    hero = "src/assets/images/mila_brochure_hero_1797680819743.jpg"
    pitch_out = "whatsapp-catalog/images/MILA_Owner_Representative_Pitch_2026.pdf"
    brochure_out = "whatsapp-catalog/images/MILA_Company_Brochure_2026.pdf"
    build_one_page_pitch(hero, pitch_out)
    build_company_brochure(hero, brochure_out)
    print("Generated:", pitch_out, os.path.getsize(pitch_out), "bytes")
    print("Generated:", brochure_out, os.path.getsize(brochure_out), "bytes")
