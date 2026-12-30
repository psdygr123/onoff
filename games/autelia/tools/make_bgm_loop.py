#!/usr/bin/env python3
"""받은 곡을 게임용 반복 곡으로 만듦: 끝을 처음과 이어 붙이고, 소리 크기를 맞추고, mp3로 줄임.

  python3 tools/make_bgm_loop.py 원본.mp3 결과.mp3 [--from 37.4 --lag 105.6] [--seamless] [--preview 이음새.mp3]

- 곡 안에서 같은 대목이 다시 나오는 두 자리를 찾아, 앞자리에서 시작해 뒷자리에서 앞자리로 돌아가게 자름.
  그래서 처음의 도입부와 끝의 잦아드는 부분은 빠질 수 있음. 자르는 곳은 두 자리에서 함께 새 소리가 시작되는 순간
- --from/--lag: 자동으로 고른 자리가 어색할 때 앞자리(초)와 간격(초)을 직접 정함. --list는 찾은 자리만 보여 줌
- --whole: 같은 대목이 없는 곡. 앞뒤의 거의 들리지 않는 부분(-38dB 아래)만 떼고 끝까지 연주한 뒤 처음부터 다시(사이가 잠깐 조용함)
- --ring: 같은 대목이 없지만 마지막 음이 다음 마디 첫 박으로 바로 이어지는 곡. --from과 --lag(초, 마디 수만큼)를 그대로 쓰고, 끝에서 울리던 소리를 처음에 짧게(기본 0.15초) 겹침
- --seamless: 제작자가 이미 처음부터 끝까지 반복되게 만든 곡
- 소리 크기는 -14 LUFS(귀에 들리는 평균 크기), 가장 큰 순간은 -1 dBTP를 넘지 않게
- --preview: 이음새 앞뒤 8초를 들어 볼 파일. 숫자로는 어색함을 다 알 수 없으니 사람이 들어 볼 것
ffmpeg와 numpy가 필요함
"""
import argparse, json, re, subprocess, sys
import numpy as np

SR = 44100


def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-map", "0:a:0", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)


def features(x):
    """0.1초마다의 음 높이별 세기(84칸, 곡의 평균을 뺀 모양)와 0.01초마다의 새 소리 시작 세기"""
    mono, n, hop = x.mean(axis=1), 8192, SR // 10
    win, band = np.hanning(n), np.searchsorted(np.fft.rfftfreq(n, 1 / SR), 55 * 2 ** (np.arange(85) / 12))
    rows = []
    for s in range(0, len(mono) - n, hop):
        c = np.concatenate([[0], np.cumsum(np.abs(np.fft.rfft(mono[s: s + n] * win)) ** 2)])
        rows.append(c[np.maximum(band[1:], band[:-1] + 1)] - c[band[:-1]])
    f = np.array(rows); f = np.log(f + 1e-3 * f.mean() + 1e-12); f -= f.mean(axis=0); f /= np.linalg.norm(f, axis=1, keepdims=True) + 1e-9
    n, win, prev, on = 1024, np.hanning(1024), None, []
    for s in range(0, len(mono) - n, SR // 100):
        m = np.log(np.abs(np.fft.rfft(mono[s: s + n] * win)) + 1e-2)
        on.append(0.0 if prev is None else float(np.maximum(m - prev, 0).sum())); prev = m
    return f, np.array(on)


def repeats(x, f, shortest=0.4, latest=0.45, w=80):
    """같은 대목(8초)이 다시 나오는 자리들: [(닮은 정도 0~1, 앞자리 초, 간격 초)], 닮은 순"""
    hop, n = SR // 10, len(f)
    env = np.sqrt((x[: len(x) // hop * hop] ** 2).mean(axis=1).reshape(-1, hop).mean(axis=1) + 1e-12)
    env = np.convolve(env, np.ones(20) / 20, "same"); last = int(np.nonzero(env > np.median(env) * 0.6)[0][-1])   # 잦아들기 전까지
    found = []
    for lag in range(int(n * shortest), last - w // 2):
        c = np.concatenate([[0], np.cumsum((f[: n - lag] * f[lag:]).sum(axis=1))]); s = (c[w:] - c[:-w]) / w
        t = min(len(s), int(n * latest), last - lag - w // 2)
        if t > 0:
            k = int(s[:t].argmax()); found.append((float(s[k]), k / 10, lag / 10))
    found.sort(reverse=True); keep = []
    for o in found:
        if all(abs(o[2] - k[2]) > 0.5 for k in keep):
            keep.append(o)
    return keep[:8]


def refine(x, on, at, lag):
    """간격을 표본 단위로 맞추고, 자를 순간을 고름. 반환: (시작 표본, 간격 표본, 소리결이 닮은 정도)"""
    a = int(at * 100); w = on[a: a + 800] - on[a: a + 800].mean(); L0 = int(round(lag * 100))
    def corr(k):
        v = on[a + L0 + k: a + L0 + k + len(w)]
        if len(v) < len(w): return -1.0
        v = v - v.mean(); return float((w * v).sum() / (np.linalg.norm(w) * np.linalg.norm(v) + 1e-9))
    L = (L0 + max(range(-20, 21), key=corr)) * (SR // 100)
    mono, p, n, r = x.mean(axis=1), int(at * SR), 4 * SR, SR // 50
    ref, seg = mono[p: p + n], mono[p + L - r: p + L + n + r]
    m = 1 << int(np.ceil(np.log2(len(seg) + n))); c = np.fft.irfft(np.fft.rfft(seg, m) * np.conj(np.fft.rfft(ref, m)), m)[: max(1, len(seg) - n + 1)]
    k = int(c.argmax()); wave = float(c[k] / (np.linalg.norm(ref) * np.linalg.norm(seg[k: k + n]) + 1e-9))
    if wave > 0.3:
        L += k - r
    both = np.minimum(on[a + 50: a + 750], np.interp(np.arange(a + 50, a + 750) + L / (SR / 100), np.arange(len(on)), on))
    cut = (a + 50 + int(both.argmax())) * (SR // 100) + 512 - SR // 50      # 새 소리가 시작되기 바로 앞
    return cut, L, wave


def make_loop(x, cut, lag, fade):
    f = int(fade * SR); y = x[cut: cut + lag].copy(); t = np.linspace(0, 1, f, endpoint=False)[:, None]
    y[-f:] = y[-f:] * (1 - t) + x[cut - f: cut] * t
    return y


def turns(q):
    """순간마다 앞 0.5초와 뒤 0.5초의 음이 얼마나 다른지"""
    return np.array([1 - float(q[k - 7: k - 2].mean(axis=0) @ q[k + 1: k + 6].mean(axis=0)) if 7 < k < len(q) - 7 else 0 for k in range(len(q))])


def seam(y):
    """이음새: 표본의 튐(곡의 보통 차이 99.9%의 몇 배), 앞뒤 0.5초의 크기 차(dB), 음의 바뀜이 곡 안의 다른 순간들과 견줘 몇 %째인지"""
    d = np.abs(np.diff(y, axis=0)).max(axis=1); j = np.abs(y[0] - y[-1]).max() / max(np.quantile(d, 0.999), 1e-9)
    rms = lambda z: 20 * np.log10(np.sqrt((z ** 2).mean()) + 1e-9); h = SR // 2
    z = np.concatenate([y[-20 * SR:], y[: 20 * SR]]); f, _ = features(z); g, _ = features(y)
    mid, usual = min(20 * SR, len(y)) // (SR // 10), turns(g)[8:-8]; here = turns(f)[mid]
    return float(j), float(abs(rms(y[:h]) - rms(y[-h:]))), float((usual < here).mean() * 100)


def loudness(y):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "loudnorm=print_format=json", "-f", "null", "-"], input=y.astype(np.float32).tobytes(), capture_output=True)
    o = json.loads(re.findall(r"\{[^{}]+\}", p.stderr.decode())[-1])
    return float(o["input_i"]), float(o["input_tp"])


def encode(y, path, rate):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", rate, path], input=y.astype(np.float32).tobytes(), check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("out", nargs="?")
    ap.add_argument("--from", dest="at", type=float); ap.add_argument("--lag", type=float); ap.add_argument("--list", action="store_true")
    ap.add_argument("--seamless", action="store_true"); ap.add_argument("--whole", action="store_true"); ap.add_argument("--ring", nargs="?", type=float, const=0.15); ap.add_argument("--fade", type=float)
    ap.add_argument("--lufs", type=float, default=-14.0); ap.add_argument("--rate", default="128k"); ap.add_argument("--preview")
    a = ap.parse_args(); x = decode(a.src); info = {"원본 초": round(len(x) / SR, 1)}
    if a.seamless:
        y = x
    elif a.whole:
        h = SR // 20; on = np.nonzero(np.sqrt((x[: len(x) // h * h] ** 2).mean(axis=1).reshape(-1, h).mean(axis=1)) > 10 ** (-38 / 20))[0]; c, e = max(0, on[0] - 1) * h, min(len(x), on[-1] * h + SR // 2)
        y = x[c:e].copy(); n = SR // 2; y[-n:] *= np.linspace(1, 0, n)[:, None]; y[: SR // 50] *= np.linspace(0, 1, SR // 50)[:, None]; info["자른 곳 초"] = [round(c / SR, 2), round(e / SR, 2)]
    elif a.ring:
        if a.at is None or a.lag is None: sys.exit("--ring에는 --from과 --lag가 필요합니다.")
        c, lag, n = int(a.at * SR), int(round(a.lag * SR)), int(a.ring * SR); y = x[c: c + lag].copy(); y[:n] += x[c + lag: c + lag + n] * np.linspace(1, 0, n)[:, None]; info["자른 곳 초"] = [round(a.at, 2), round(a.at + a.lag, 2)]
    else:
        f, on = features(x); found = repeats(x, f)
        if a.list:
            for s, t, g in found: print("닮은 정도 %.2f  --from %.1f --lag %.1f" % (s, t, g))
            return
        if a.at is None or a.lag is None:
            if not found: sys.exit("반복 자리를 찾지 못했습니다.")
            _, a.at, a.lag = found[0]
        like = float((f[int(a.at * 10): int(a.at * 10) + 80] * f[int((a.at + a.lag) * 10):][:80]).sum(axis=1).mean()) if (a.at + a.lag) * 10 + 80 <= len(f) else None
        cut, lag, wave = refine(x, on, a.at, a.lag); fade = a.fade or (0.4 if wave > 0.8 else 0.08)
        y = make_loop(x, cut, lag, fade); info.update({"자른 곳 초": [round(cut / SR, 2), round((cut + lag) / SR, 2)], "두 자리가 닮은 정도": like and round(like, 2), "소리결": round(wave, 2), "원곡에서 그 두 자리의 음의 바뀜 %째": [round(float((turns(f)[8:-8] < turns(f)[min(len(f) - 9, k // (SR // 10))]).mean() * 100)) for k in (cut, cut + lag)]})
    i, tp = loudness(y); up = 10 ** (min(a.lufs - i, -1.0 - tp) / 20)      # 눌러서 키우지 않고 크기만 옮김
    for k in range(0, 200, 20):                                             # mp3는 길이에 따라 끝에 빈 표본이 남기도 해서, 남지 않는 길이를 찾음(많아야 0.005초 짧게)
        q = y * up if not k else (make_loop(x, cut, lag - k, fade) if not (a.whole or a.seamless or a.ring) else y[:-k]) * up
        encode(q, a.out, a.rate); z = decode(a.out)                          # 아래 숫자는 다 만든 파일에서 다시 잰 것
        if len(z) == len(q): break
    y = q
    if a.preview:
        n = min(8 * SR, len(z) // 2); encode(np.concatenate([z[-n:], z[:n]]), a.preview, "160k")
    j, db, turn = seam(z); fi, ftp = loudness(z)
    info.update({"반복 초": round(len(z) / SR, 2), "길이 오차 표본": len(z) - len(y), "이음새 튐(1 아래면 보통)": round(j, 2), "이음새 크기 차 dB": round(db, 1), "이음새 음의 바뀜 %째": round(turn), "LUFS": round(fi, 1), "가장 큰 순간 dBTP": round(ftp, 1)})
    print(json.dumps(info, ensure_ascii=False))


if __name__ == "__main__":
    main()
