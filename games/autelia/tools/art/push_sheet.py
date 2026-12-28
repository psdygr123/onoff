"""상자 미는 주인공 시트를 이미 있는 그림으로 합쳐 만듦: 상체 = work 시트의 '건네기'(널빤지를 지움), 다리 = 걷기 시트 4칸.
   실행(games/autelia에서): python3 tools/art/push_sheet.py  → assets/prologue/ch/player_{m,f}_push.webp, assets/mask/auto_pc_player_{m,f}_push.png"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
CH, MK = "assets/prologue/ch/", "assets/mask/"
P = {
 "m": dict(loco=("03_pro_player_m_locomotion", 198), work="14_pro_player_m_work",
   cut=[[(391,247),(386,266),(381,284),(428,291),(455,283),(470,285),(484,272),(497,270),(499,280),(491,292),(500,300),(527,301),(530,340),(660,340),(660,225),(391,235)]],
   arm=[(372,275),(430,284),(484,266),(505,266),(535,296),(530,312),(490,326),(430,324),(366,320)], far=(14,-24), sleeve=[(340,225),(396,225),(396,268),(384,284),(330,270)],
   hem=458, hip=(262,425), hemL=149, hipL=(88,146), lean=13, dx=3, dy=6),
 "f": dict(loco=("04_pro_player_f_locomotion", 204), work="15_pro_player_f_work",
   cut=[[(506,330),(506,350),(496,358),(494,372),(508,390),(500,397),(486,403),(486,440),(740,440),(740,300),(506,315)], [(383,396),(400,391),(434,392),(434,400),(450,404),(450,425),(375,425)], [(412,343),(446,345),(440,352),(428,356)]],
   arm=[(362,340),(430,350),(500,340),(512,395),(490,404),(430,398),(362,394)], far=(12,-17), sleeve=[(330,320),(446,330),(440,356),(330,345)],
   hem=512, hip=(300,480), hemL=140, hipL=(92,137), lean=13, dx=4, dy=6)}
HAND = [(90,140),(108,140),(120,162),(119,173),(110,180),(98,178),(94,165)]
S = 2.5; CW, CHH, STAND, FOOT = 250, 312, 300, 100

def poly(sz, pts):
    m = Image.new("L", sz, 0); ImageDraw.Draw(m).polygon([(x / S, y / S) for x, y in pts], fill=255); return np.array(m) > 0
def rot(arr, mask, deg, c):   # c를 중심으로 앞으로 기울임
    A = Image.fromarray(arr); B = Image.fromarray(mask); pre = np.array(A).astype(float); pre[..., :3] *= pre[..., 3:] / 255
    chans = [Image.fromarray(pre[..., i].astype(np.float32), "F").rotate(-deg, Image.BICUBIC, center=c) for i in range(4)]
    o = np.stack([np.array(x) for x in chans], -1); a = np.clip(o[..., 3], 0, 255); rgb = np.where(a[..., None] > 1, o[..., :3] / np.maximum(a[..., None], 1) * 255, 0)
    return np.dstack([np.clip(rgb, 0, 255), a]).astype(np.uint8), np.array(B.rotate(-deg, Image.NEAREST, center=c))
def over(dst, dm, src, sm, x, y):
    H, W = src.shape[:2]; X0, Y0 = max(0, x), max(0, y); X1, Y1 = min(dst.shape[1], x + W), min(dst.shape[0], y + H)
    s = src[Y0 - y:Y1 - y, X0 - x:X1 - x].astype(float); m = sm[Y0 - y:Y1 - y, X0 - x:X1 - x]; d = dst[Y0:Y1, X0:X1].astype(float)
    a = s[..., 3:] / 255; b = d[..., 3:] / 255; oa = a + b * (1 - a); rgb = np.where(oa > 0, (s[..., :3] * a + d[..., :3] * b * (1 - a)) / np.maximum(oa, 1e-6), 0)
    dst[Y0:Y1, X0:X1] = np.dstack([rgb, oa * 255]).round().astype(np.uint8); dm[Y0:Y1, X0:X1] = np.where(a[..., 0] > .5, m, dm[Y0:Y1, X0:X1])

for g, c in P.items():
    w = np.array(Image.open(CH + f"player_{g}_work.webp").convert("RGBA"))[:, 300:600].copy(); wm = np.array(Image.open(MK + c["work"] + ".png").convert("L"))[:, 300:600].copy()
    sz = (w.shape[1], w.shape[0]); yy, xx = np.mgrid[0:sz[1], 0:sz[0]]
    armsel = poly(sz, c["arm"]); far = w.copy(); 
    for q in c["cut"]: k = poly(sz, q); w[k] = 0; wm[k] = 0; far[k] = 0
    far[~armsel] = 0; far[..., :3] = (far[..., :3] * .86).astype(np.uint8)
    up = (yy < c["hem"] / S) & ~((wm == 3) & (yy > c["hem"] / S - 28)); up = nd.binary_opening(up & (w[..., 3] > 0), iterations=1) | (up & (yy < c["hem"] / S - 25)); U = w.copy(); U[~up] = 0; UM = np.where(up, wm, 0).astype(np.uint8)
    slv = poly(sz, c["sleeve"]); body = U.copy(); 
    B, BM = np.zeros_like(U), np.zeros_like(UM); over(B, BM, far, np.zeros_like(UM), round(c["far"][0] / S), round(c["far"][1] / S)); over(B, BM, body, UM, 0, 0)
    hip = (c["hip"][0] / S, c["hip"][1] / S); B, BM = rot(B, BM, c["lean"], hip)
    L = np.array(Image.open(CH + f"player_{g}_locomotion.webp").convert("RGBA")); LM = np.array(Image.open(MK + c["loco"][0] + ".png").convert("L")); fw = c["loco"][1]
    sheet, sm = np.zeros((CHH, CW * 5, 4), np.uint8), np.zeros((CHH, CW * 5), np.uint8)
    for i in range(4):
        l, lm = L[:, i * fw:(i + 1) * fw].copy(), LM[:, i * fw:(i + 1) * fw].copy(); y2 = np.mgrid[0:l.shape[0], 0:fw][0]
        if g == "m" and i == 1:   # 걷기 2번 칸은 허벅지 앞에 손이 겹쳐 있어, 바로 아래 바지 결로 덮음
            hd = Image.new("L", (fw, l.shape[0]), 0); ImageDraw.Draw(hd).polygon(HAND, fill=255); hd = np.array(hd) > 0; ys, xs = np.where(hd); l[ys, xs] = l[ys + 34, xs + 6]; lm[ys, xs] = 3
        pants = nd.binary_dilation(nd.binary_opening(lm == 3, iterations=2), iterations=4) & (y2 > c["hemL"] - 8); keep = (pants | (y2 > 212)) & (l[..., 3] > 0); l[~keep] = 0; lm[~keep] = 0
        ps = np.where(lm[c["hemL"]:c["hemL"] + 10] == 3); hx = (ps[1].min() + ps[1].max()) / 2 if len(ps[1]) else fw / 2
        f, fm = np.zeros((CHH, CW, 4), np.uint8), np.zeros((CHH, CW), np.uint8); oy = CHH - l.shape[0]; lx = FOOT - round(hx) + 0
        over(f, fm, l, lm, lx, oy); over(f, fm, B, BM, round(FOOT - hip[0]) + c["dx"], round(oy + c["hipL"][1] - hip[1]) + c["dy"] + (1 if i % 2 == 0 else -1))
        sheet[:, i * CW:(i + 1) * CW] = f; sm[:, i * CW:(i + 1) * CW] = fm
    sheet, sm = sheet[:, :CW * 4], sm[:, :CW * 4]; sm[sheet[..., 3] == 0] = 0
    Image.fromarray(sheet).save(CH + f"player_{g}_push.webp", quality=92, method=6); Image.fromarray(sm).save(MK + f"auto_pc_player_{g}_push.png")
