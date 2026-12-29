#!/usr/bin/env python3
"""받은 곡을 게임용 반복 곡으로 만듦: 끝을 처음과 이어 붙이고, 소리 크기를 맞추고, mp3로 줄임.

  python3 tools/make_bgm_loop.py 원본.wav assets/audio/bgm/mine.mp3 [--start 0] [--end 101.5] [--fade 2] [--preview 이음새.mp3]

- --end를 주지 않으면 끝에서 소리가 잦아드는 부분을 빼고, 처음과 가장 비슷한 자리를 찾아 끝으로 삼음
- 이음새: 끝의 --fade초를 처음의 --fade초와 겹쳐 넘김. 곡이 원래 끊김 없이 반복되면 --seamless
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


def envelope(x, hop):
    m = (x ** 2).mean(axis=1)
    n = len(m) // hop
    return np.sqrt(m[: n * hop].reshape(n, hop).mean(axis=1) + 1e-12)


def find_end(x, start, fade):
    """처음 부분과 가장 비슷한 뒤쪽 자리를 찾음. 반환: (끝 표본, 비슷한 정도 0~1)"""
    env = envelope(x, SR // 2)
    body = np.median(env[start // (SR // 2):])
    last = (np.nonzero(env > body * 0.5)[0][-1] + 1) * (SR // 2)      # 잦아들기 전까지
    d = 20                                                            # 2205Hz로 줄여 비교
    mono = x.mean(axis=1)
    low = mono[: len(mono) // d * d].reshape(-1, d).mean(axis=1)
    s, w = start // d, int(max(fade, 3) * SR / d)
    ref = low[s: s + w] - low[s: s + w].mean()
    lo = max(s + w, int(s + (last // d - s) * 0.6))
    hi = min(last // d, len(low)) - w
    if hi <= lo:
        return last, 0.0
    seg = low[lo: hi + w]
    n = 1 << int(np.ceil(np.log2(len(seg) + w)))
    corr = np.fft.irfft(np.fft.rfft(seg, n) * np.conj(np.fft.rfft(ref, n)), n)[: hi - lo + 1]
    c = np.concatenate([[0], np.cumsum(seg)]); c2 = np.concatenate([[0], np.cumsum(seg ** 2)])
    var = (c2[w:] - c2[:-w]) - (c[w:] - c[:-w]) ** 2 / w
    score = corr / np.sqrt(np.maximum(var[: len(corr)], 1e-9) * max((ref ** 2).sum(), 1e-9))
    best = int(score.argmax())
    # 원래 표본 단위로 다시 맞춤
    p, k = (lo + best) * d, SR
    a = mono[start: start + k]
    fine = [float((a * mono[p + o: p + o + k]).sum()) if p + o >= 0 and p + o + k <= len(mono) else -1e9 for o in range(-2 * d, 2 * d + 1)]
    p += int(np.argmax(fine)) - 2 * d
    return p + int(fade * SR), float(score[best])


def make_loop(x, start, end, fade, seamless=False):
    y = x[start:end].copy()
    if seamless:
        return y
    f = int(fade * SR)
    if len(y) < 3 * f:
        sys.exit("곡이 너무 짧아 이을 수 없습니다.")
    head, tail = y[:f], y[-f:]
    r = float((head * tail).sum() / np.sqrt((head ** 2).sum() * (tail ** 2).sum() + 1e-12))
    t = np.linspace(0, 1, f, endpoint=False)[:, None]
    p = 1.0 if r > 0.5 else 0.5                                       # 같은 소리면 곧게, 다른 소리면 크기가 꺼지지 않게
    return np.concatenate([y[f:-f], tail * (1 - t) ** p + head * t ** p])


def seam(y):
    """이음새의 튐: 이어지는 표본 차이가 곡의 보통 차이(99.9%)보다 몇 배인지, 앞뒤 0.5초의 크기 차이(dB)"""
    d = np.abs(np.diff(y, axis=0)).max(axis=1)
    j = np.abs(y[0] - y[-1]).max() / max(np.quantile(d, 0.999), 1e-9)
    rms = lambda z: 20 * np.log10(np.sqrt((z ** 2).mean()) + 1e-9)
    return float(j), float(abs(rms(y[: SR // 2]) - rms(y[-SR // 2:])))


def loudness(y):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "loudnorm=print_format=json", "-f", "null", "-"], input=y.astype(np.float32).tobytes(), capture_output=True)
    o = json.loads(re.findall(r"\{[^{}]+\}", p.stderr.decode())[-1])
    return float(o["input_i"]), float(o["input_tp"])


def encode(y, path, rate):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", rate, path], input=y.astype(np.float32).tobytes(), check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("out")
    ap.add_argument("--start", type=float, default=0.0); ap.add_argument("--end", type=float)
    ap.add_argument("--fade", type=float, default=2.0); ap.add_argument("--seamless", action="store_true")
    ap.add_argument("--lufs", type=float, default=-14.0); ap.add_argument("--rate", default="128k"); ap.add_argument("--preview")
    a = ap.parse_args()
    x = decode(a.src); start = int(a.start * SR); score = None
    if a.end:
        end = min(int(a.end * SR), len(x))
    elif a.seamless:
        end = len(x)
    else:
        end, score = find_end(x, start, a.fade); end = min(end, len(x))
    y = make_loop(x, start, end, a.fade, a.seamless)
    i, tp = loudness(y); gain = min(a.lufs - i, -1.0 - tp)            # 눌러서 키우지 않고 크기만 옮김
    y = y * 10 ** (gain / 20)
    encode(y, a.out, a.rate)
    if a.preview:
        n = min(8 * SR, len(y) // 2); encode(np.concatenate([y[-n:], y[:n]]), a.preview, "160k")
    j, db = seam(y); fi, ftp = loudness(decode(a.out))
    print(json.dumps({"원본 초": round(len(x) / SR, 2), "반복 초": round(len(y) / SR, 2), "끝 자리 초": round(end / SR, 2), "끝과 처음이 닮은 정도": None if score is None else round(score, 2),
                      "이음새 튐(1 아래면 보통)": round(j, 2), "이음새 크기 차 dB": round(db, 1), "LUFS": round(fi, 1), "가장 큰 순간 dBTP": round(ftp, 1)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
