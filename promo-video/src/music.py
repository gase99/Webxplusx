"""موسیقی ملایم و ریتمیک + افکت‌ها + میکس با گوینده (numpy خالص)."""
import json
import sys
import wave

import numpy as np

SR = 48000
rng = np.random.default_rng(7)


def note(n):  # MIDI → Hz
    return 440.0 * 2 ** ((n - 69) / 12)


def env_adsr(n, a, d, s, r, sr=SR):
    a, d, r = int(a * sr), int(d * sr), int(r * sr)
    sus = max(n - a - d - r, 0)
    e = np.concatenate([
        np.linspace(0, 1, max(a, 1)),
        np.linspace(1, s, max(d, 1)),
        np.full(sus, s),
        np.linspace(s, 0, max(r, 1)),
    ])
    return e[:n] if len(e) >= n else np.pad(e, (0, n - len(e)))




def pad_chord(notes, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for m in notes:
        f = note(m)
        for det in (-0.12, 0.0, 0.12):
            ff = f * 2 ** (det / 12)
            sig += 0.5 * np.sin(2 * np.pi * ff * t + rng.random() * 6.28)
            sig += 0.12 * np.sin(2 * np.pi * 2 * ff * t)
    sig *= env_adsr(n, 0.9, 0.5, 0.8, 1.2)
    # لرزش ملایم
    sig *= 1 + 0.08 * np.sin(2 * np.pi * 0.25 * t)
    return sig / (len(notes) * 3)


def pluck(m, dur=0.9, bright=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = note(m)
    s = (np.sin(2 * np.pi * f * t) + 0.35 * bright * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 6)
         + 0.15 * bright * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 9))
    return s * np.exp(-t * 4.2) * np.minimum(1, t * 400)


def kick():
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    f = 45 + 75 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 11) * 0.9


def shaker():
    n = int(0.07 * SR)
    t = np.arange(n) / SR
    x = rng.standard_normal(n)
    x = np.diff(np.concatenate([[0], x]))  # های‌پس ساده
    return x * np.exp(-t * 60) * 0.08


def bass(m, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = note(m)
    s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
    return s * env_adsr(n, 0.02, 0.2, 0.6, 0.15) * 0.35


def place(buf, sig, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i] * gain


# آکوردها: Am7 – Fmaj7 – Cmaj7 – G6 (هر کدام ۲ میزان)
CHORDS = [
    ([57, 60, 64, 67], 45, [69, 72, 76, 79, 76, 72, 69, 67]),
    ([53, 57, 60, 64], 41, [65, 69, 72, 76, 72, 69, 65, 64]),
    ([48, 52, 55, 59], 48, [67, 71, 72, 76, 72, 71, 67, 64]),
    ([55, 59, 62, 64], 43, [67, 71, 74, 76, 74, 71, 67, 62]),
]


def compose(total, bpm=100, drums_from=0.0, arp_from=0.0, end_fade=3.0, sfx=()):
    beat = 60 / bpm
    bar = beat * 4
    n = int((total + 2) * SR)
    L = np.zeros(n)
    R = np.zeros(n)
    t = 0.0
    ci = 0
    while t < total:
        chord, root, arp = CHORDS[ci % 4]
        seg = bar * 2
        p = pad_chord(chord, seg + 1.0)
        place(L, p, t, 0.55)
        place(R, p, t, 0.55)
        if t >= drums_from - 0.01:
            for k in range(8):  # بیس روی ضرب‌های ۱ و ۳ با کمی سنکوپ
                if k % 2 == 0:
                    b = bass(root, beat * 0.9)
                    place(L, b, t + k * beat)
                    place(R, b, t + k * beat)
            for k in range(8):
                kk = kick()
                if k % 2 == 0:
                    place(L, kk, t + k * beat, 0.55)
                    place(R, kk, t + k * beat, 0.55)
            for k in range(16):  # شیکر روی هشتم‌ها
                sh = shaker()
                g = 0.9 if k % 2 else 0.5
                place(L, sh, t + k * beat / 2, g * 1.0)
                place(R, sh, t + k * beat / 2 + 0.004, g * 0.8)
        if t >= arp_from - 0.01:
            for k in range(16):
                m = arp[k % 8]
                pl = pluck(m, 0.8, 0.8)
                pan = 0.5 + 0.35 * np.sin(k * 0.8)
                place(L, pl, t + k * beat / 2, 0.16 * (1 - pan) * 2)
                place(R, pl, t + k * beat / 2, 0.16 * pan * 2)
        t += seg
        ci += 1
    # افکت‌ها
    for kind, at in sfx:
        s = SFX[kind]()
        place(L, s, at)
        place(R, s, at)
    out = np.stack([L, R], 1)[: int(total * SR)]
    # فید ورود و خروج
    fi = int(1.2 * SR)
    out[:fi] *= np.linspace(0, 1, fi)[:, None]
    fo = int(end_fade * SR)
    out[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
    return out


def sfx_pop():
    n = int(0.18 * SR)
    t = np.arange(n) / SR
    f = 500 + 900 * np.exp(-t * 40)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30) * 0.25


def sfx_swish():
    n = int(0.7 * SR)
    t = np.arange(n) / SR
    x = rng.standard_normal(n)
    x = np.diff(np.concatenate([[0], x]))
    e = np.sin(np.pi * t / t[-1]) ** 2
    return x * e * 0.06


def sfx_riser():
    n = int(1.6 * SR)
    t = np.arange(n) / SR
    x = rng.standard_normal(n) * 0.5 + np.sin(2 * np.pi * (200 + 600 * t / t[-1]) * t) * 0.3
    return x * (t / t[-1]) ** 2 * 0.07


def sfx_click():
    n = int(0.03 * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * 2200 * t) * np.exp(-t * 300) * 0.12


def sfx_chime():
    s = np.zeros(int(1.8 * SR))
    for i, m in enumerate([76, 79, 84]):
        p = pluck(m, 1.6, 0.4)
        s[int(i * 0.09 * SR): int(i * 0.09 * SR) + len(p)] += p[: len(s) - int(i * 0.09 * SR)] * 0.18
    return s


SFX = {'pop': sfx_pop, 'swish': sfx_swish, 'riser': sfx_riser, 'click': sfx_click, 'chime': sfx_chime}


def read_wav(path):
    w = wave.open(path)
    a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    if w.getnchannels() == 2:
        a = a.reshape(-1, 2).mean(1)
    assert w.getframerate() == SR, path
    return a


def write_wav(path, x):
    x = np.clip(x, -1, 1)
    w = wave.open(path, 'wb')
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((x * 32767).astype(np.int16).tobytes())
    w.close()


def mix(spec):
    total = spec['total']
    music = compose(total, drums_from=spec['drums_from'], arp_from=spec['arp_from'], sfx=[tuple(s) for s in spec['sfx']])
    vo = np.zeros(int(total * SR))
    for path, at in spec['vo']:
        a = read_wav(path)
        i = int(at * SR)
        vo[i:i + len(a)] += a[: len(vo) - i]
    # داکینگ: پوش صاف گوینده
    win = int(0.05 * SR)
    envv = np.convolve(np.abs(vo), np.ones(win) / win, mode='same')
    active = (envv > 0.01).astype(float)
    k = int(0.35 * SR)
    smooth = np.convolve(active, np.ones(k) / k, mode='same')
    duck = 1 - 0.55 * np.clip(smooth * 1.5, 0, 1)
    m = music * duck[:, None] * spec.get('music_gain', 0.6)
    voice = vo * spec.get('vo_gain', 0.95)
    out = m + voice[:, None]
    peak = np.max(np.abs(out))
    out = out / max(peak, 1e-6) * 0.89
    write_wav(spec['out'], out)
    print('wrote', spec['out'], round(total, 2), 's peak', round(peak, 3))


if __name__ == '__main__':
    mix(json.load(open(sys.argv[1])))
