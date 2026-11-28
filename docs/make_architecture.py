"""Regenerate docs/architecture.png:  python docs/make_architecture.py  (needs Pillow)."""
import math
from PIL import Image, ImageDraw, ImageFont
W, H = 1920, 1080
im = Image.new("RGB", (W, H), "#F5F3EE"); d = ImageDraw.Draw(im)
def F(sz, b=False):
    try: return ImageFont.truetype("segoeuib.ttf" if b else "segoeui.ttf", sz)
    except OSError: return ImageFont.load_default()
INK, BODY, BLUE, BS, WARM, WS, CARD, LINE = "#111A24", "#4A5568", "#1F6FD1", "#DCE8F8", "#E2703A", "#FBE3D6", "#FBFAF7", "#C9C3B6"
d.text((128, 70), "ShopCheck architecture", font=F(60, True), fill=INK)
d.text((128, 150), "Agora x Espressif Physical AI Hackathon Malaysia  |  Track 3: Best Human-AI Experience", font=F(28), fill=BODY)
ox, oy = 128, 250
def box(x, y, w, h, title, lines, fill=CARD, outline=LINE, width=2, pills=None, tsz=30):
    X, Y = ox + x, oy + y
    d.rounded_rectangle((X, Y, X + w, Y + h), 18, fill=fill, outline=outline, width=width)
    d.text((X + 24, Y + 20), title, font=F(tsz, True), fill=INK)
    ty = Y + 64
    for ln in lines:
        d.text((X + 24, ty), ln, font=F(24), fill=BODY); ty += 36
    for p in (pills or []):
        d.rounded_rectangle((X + 24, ty, X + w - 24, ty + 46), 12, fill=BLUE); d.text((X + 40, ty + 8), p, font=F(24), fill="#F5F8FD"); ty += 58
def label(x, y, t, c=BLUE): d.text((ox + x, oy + y), t, font=F(24, True), fill=c)
def arrow(x1, y1, x2, y2, c=INK, both=False, w=4):
    X1, Y1, X2, Y2 = ox + x1, oy + y1, ox + x2, oy + y2
    d.line((X1, Y1, X2, Y2), fill=c, width=w)
    def head(xa, ya, xb, yb):
        a = math.atan2(yb - ya, xb - xa); L = 18
        d.polygon([(xb, yb), (xb - L * math.cos(a - 0.45), yb - L * math.sin(a - 0.45)), (xb - L * math.cos(a + 0.45), yb - L * math.sin(a + 0.45))], fill=c)
    head(X1, Y1, X2, Y2)
    if both: head(X2, Y2, X1, Y1)
for x, t in [(0, "IN THE SHOP"), (440, "AGORA CLOUD"), (960, "SHOPCHECK BACKEND"), (1400, "OUTPUTS")]: label(x, 0, t)
box(0, 50, 300, 120, "Officer", ["Speaks, taps, snaps"])
box(0, 230, 300, 300, "ESP-Mosaico", ["ShopCheck IDEA", "Mic and speaker", "Camera module", "Touchscreen", "Vibration alert"], outline=INK, width=3)
box(440, 50, 380, 120, "Agora RTC channel", ["Live audio, both ways"], fill=BS, outline=BLUE)
box(440, 230, 380, 300, "Conversational AI agent", [], fill=BS, outline=BLUE, pills=["Speech to text", "LLM drafts the note", "Text to speech"])
box(960, 50, 320, 570, "Python + FastAPI", ["Starts and configures", "  the agent", "Turns spoken drafts", "  into findings", "Links each finding", "  to its photo", "Flags critical findings", "Builds the report"], outline=INK, width=3)
box(1400, 50, 264, 180, "Supervisor", ["dashboard", "Trends, repeat issues"])
box(1400, 250, 264, 180, "Critical alert", ["Sent the moment", "it is confirmed"], fill=WS, outline=WARM)
box(1400, 450, 264, 180, "Inspection", ["report", "Every finding + photo"])
arrow(150, 170, 150, 230)
arrow(300, 380, 440, 380, BLUE, both=True); label(312, 336, "live voice")
arrow(630, 170, 630, 230, BLUE, both=True)
arrow(820, 380, 960, 380); label(836, 336, "transcript", INK)
arrow(960, 110, 820, 110); label(828, 66, "starts agent", INK)
d.line((ox + 150, oy + 530, ox + 150, oy + 590), fill=INK, width=4); arrow(150, 590, 960, 590)
label(330, 600, "photo + finding, sent over Wi-Fi", INK)
arrow(1280, 140, 1400, 140); arrow(1280, 340, 1400, 340, WARM); arrow(1280, 540, 1400, 540)
d.text((128, 1010), "Every finding stays a draft until the officer confirms it. The AI never decides compliance.", font=F(26), fill=BODY)
im.save("docs/architecture.png")
