#!/usr/bin/env python3
"""
Trilha original de 30 s — ambiente cinematográfico (piano + pad + pulso suave).

Não usa biblioteca de samples: tudo é sintetizado aqui, então não há
questão de licença. 60 BPM, 4/4, um acorde por compasso de 4 s — os cortes
do vídeo caem exatamente no primeiro tempo de cada compasso.

Uso:
  python3 build.py            -> out/trilha.wav (48 kHz, estéreo, 30,0 s)
"""
import os
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
DUR = 30.0
N = int(SR * DUR)
rng = np.random.default_rng(20270206)

NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def hz(name):
    """'F5' -> 698.46"""
    letter, rest = name[0], name[1:]
    acc = 0
    if rest[:1] in ('#', 'b'):
        acc = 1 if rest[0] == '#' else -1
        rest = rest[1:]
    octave = int(rest)
    semi = NOTE[letter] + acc
    return 440.0 * 2 ** ((semi - 9) / 12 + (octave - 4))


def env_ad(n, attack, decay, curve=4.0):
    a = max(1, int(attack * SR))
    e = np.ones(n)
    e[:a] = np.linspace(0, 1, a)
    tail = np.exp(-curve * np.arange(n - a) / max(1, int(decay * SR)))
    e[a:] = tail[: n - a]
    return e


# ---------------------------------------------------------------- piano
def piano(freq, dur, vel=0.5):
    n = int(dur * SR)
    t = np.arange(n) / SR
    # amortecimento depende da altura da nota
    t60 = np.interp(freq, [80, 400, 1200, 4000], [5.0, 3.2, 1.8, 0.9])
    out = np.zeros(n)
    for k in range(1, 13):
        if freq * k > 16000:
            break
        amp = 1.0 / k ** 1.55
        det = 1 + (rng.random() - 0.5) * 0.0007 * k
        beat = np.exp(-t / (t60 * 0.9 / (1 + 0.08 * k)))
        out += amp * np.sin(2 * np.pi * freq * k * det * t) * beat
    # ruído de martelo
    ham = rng.normal(0, 1, n) * np.exp(-t / 0.012)
    ham = signal.sosfilt(signal.butter(2, min(6000, freq * 6), 'low', fs=SR, output='sos'), ham)
    out = out * env_ad(n, 0.004, t60) + 0.05 * ham * vel
    return vel * out / (np.abs(out).max() + 1e-9)


# ---------------------------------------------------------------- pad
def pad(freqs, dur, vel=0.5):
    n = int(dur * SR) + int(1.8 * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for f in freqs:
        for det in (-0.0035, 0.0, 0.0041):
            fd = f * (1 + det)
            # dente-de-serra suave: harmônicos ímpares decaindo
            v = np.zeros(n)
            for k in range(1, 9):
                if fd * k > 9000:
                    break
                v += np.sin(2 * np.pi * fd * k * t + rng.random() * 6.28) / k ** 1.35
            out += v / len(freqs) / 3
    sos = signal.butter(2, 2200, 'low', fs=SR, output='sos')
    out = signal.sosfilt(sos, out)
    # abertura e fechamento longos
    a = int(1.6 * SR)
    r = int(1.8 * SR)
    e = np.ones(n)
    e[:a] = np.linspace(0, 1, a) ** 1.5
    e[-r:] = np.linspace(1, 0, r) ** 1.6
    lfo = 1 + 0.02 * np.sin(2 * np.pi * 0.17 * t + 1.1)
    return vel * out * e * lfo


def bass(freq, dur, vel=0.6):
    n = int(dur * SR)
    t = np.arange(n) / SR
    v = np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(4 * np.pi * freq * t)
    e = env_ad(n, 0.02, dur * 0.9, curve=3.2)
    return vel * v * e


def kick(vel=0.8):
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    f = 64 * np.exp(-t * 9) + 46
    v = np.sin(2 * np.pi * np.cumsum(f) / SR)
    e = np.exp(-t * 9)
    click = rng.normal(0, 1, n) * np.exp(-t * 120) * 0.15
    return vel * (v * e + click)


def hat(vel=0.1):
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    v = rng.normal(0, 1, n)
    v = signal.sosfilt(signal.butter(4, 7000, 'high', fs=SR, output='sos'), v)
    return vel * v * np.exp(-t * 55)


def whoosh(dur=0.9, vel=0.5):
    n = int(dur * SR)
    t = np.arange(n) / SR
    v = rng.normal(0, 1, n)
    out = np.zeros(n)
    # varredura de banda: várias cópias filtradas, misturadas por envelope
    for lo, hi in [(300, 900), (900, 2200), (2200, 5200)]:
        out += signal.sosfilt(signal.butter(2, [lo, hi], 'band', fs=SR, output='sos'), v)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    e *= np.linspace(0.25, 1.0, n)
    return vel * out * e * 0.25


# ---------------------------------------------------------------- arranjo
# compassos de 4 s: os cortes do vídeo caem no tempo 1 de cada um
CHORDS = [
    # (baixo, vozes do pad, arpejo)
    ('F2', ['F3', 'A3', 'C4', 'E4'], ['F3', 'A3', 'C4', 'E4', 'C4', 'A3']),
    ('A2', ['A3', 'C4', 'E4', 'G4'], ['A3', 'C4', 'E4', 'G4', 'E4', 'C4']),
    ('Bb2', ['Bb3', 'D4', 'F4', 'A4'], ['Bb3', 'D4', 'F4', 'A4', 'F4', 'D4']),
    ('A2', ['A3', 'C4', 'F4', 'C5'], ['A3', 'C4', 'F4', 'A4', 'F4', 'C4']),
    ('G2', ['G3', 'Bb3', 'D4', 'F4'], ['G3', 'Bb3', 'D4', 'F4', 'D4', 'Bb3']),
    ('Bb2', ['Bb3', 'D4', 'F4', 'A4'], ['Bb3', 'D4', 'F4', 'D5', 'F4', 'D4']),
    ('C3', ['C4', 'F4', 'A4', 'C5'], ['C4', 'F4', 'A4', 'C5', 'A4', 'F4']),
    ('F2', ['F3', 'A3', 'C4', 'E4'], ['F3', 'A3', 'C4', 'F4', 'C4', 'A3']),
]

MELODY = [
    [('C6', 0.0, 1.6), ('A5', 1.0, 1.2), ('F5', 2.0, 2.2), ('G5', 3.0, 1.0)],
    [('E5', 0.0, 2.6), ('C5', 1.5, 1.4), ('A5', 2.5, 1.4)],
    [('D6', 0.0, 1.8), ('F5', 1.0, 1.2), ('A5', 2.0, 1.4), ('Bb5', 3.0, 1.0)],
    [('A5', 0.0, 2.4), ('F5', 1.5, 1.6), ('C6', 3.0, 1.1)],
    [('Bb5', 0.0, 2.0), ('G5', 1.0, 1.2), ('D5', 2.0, 1.6), ('F5', 3.0, 1.1)],
    [('F5', 0.0, 1.8), ('Bb5', 1.5, 1.4), ('D6', 2.5, 1.6)],
    [('C6', 0.0, 2.0), ('A5', 1.5, 1.4), ('F5', 3.0, 2.6)],
    [('A5', 0.0, 3.2), ('F5', 2.0, 3.6)],
]

L = np.zeros(N)
R = np.zeros(N)


def add(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N:
        return
    n = min(len(sig), N - i)
    gl = gain * np.sqrt(0.5 * (1 - pan))
    gr = gain * np.sqrt(0.5 * (1 + pan))
    L[i:i + n] += sig[:n] * gl
    R[i:i + n] += sig[:n] * gr


# pads e baixos
for b, (root, voices, _) in enumerate(CHORDS):
    at = b * 4.0
    dur = 4.0
    lvl = 0.13 if b > 0 else 0.11
    add(pad([hz(v) for v in voices], dur, lvl), at, 1.0, pan=0.0)
    add(pad([hz(v) for v in voices[:2]], dur, lvl * 0.5), at + 0.02, 1.0, pan=0.35)
    add(bass(hz(root), dur * 1.02, 0.20), at, 1.0, pan=0.0)

# arpejo de piano: entra no compasso 3, em colcheias a partir do 4
for b, (root, voices, arp) in enumerate(CHORDS):
    if b < 2:
        continue
    step = 1.0 if b == 2 else 0.5
    count = int(4.0 / step)
    for k in range(count):
        t0 = b * 4.0 + k * step + rng.normal(0, 0.012)
        note = arp[k % len(arp)]
        f = hz(note) * (2 if k >= count // 2 and b % 2 == 1 else 1)
        vel = 0.030 + 0.010 * (k % 3) + rng.normal(0, 0.004)
        add(piano(f, 2.4, max(0.015, vel)), t0, 1.0, pan=(-0.25 if k % 2 else 0.25))

# melodia: nota longa por compasso, sem pressa
for b, notes in enumerate(MELODY):
    for name, bt, dur in notes:
        vel = 0.155 if b < 2 else 0.165
        add(piano(hz(name), dur + 1.4, vel), b * 4.0 + bt, 1.0,
            pan=0.12 * (-1) ** b)

# pulso: só do compasso 4 em diante, e sempre discreto
for b in range(3, 8):
    level = 0.10 if b < 5 else (0.13 if b < 7 else 0.16)
    for beat in (0.0, 2.0):
        add(kick(level), b * 4.0 + beat, 1.0, 0.0)
for b in range(4, 8):
    for k in range(8):
        if k % 2 == 1:
            add(hat(0.020 if b < 7 else 0.028), b * 4.0 + k * 0.5, 1.0,
                pan=(-0.3 if k % 4 == 1 else 0.3))

# transições: whoosh baixinho em cada corte + impacto no CTA
for cut in (4.0, 8.0, 12.0, 16.0, 20.0):
    add(whoosh(0.85, 0.10), cut - 0.42, 1.0, pan=0.0)
add(whoosh(1.1, 0.20), 23.35, 1.0, 0.0)
add(kick(0.26), 24.0, 1.0, 0.0)
add(piano(hz('F2'), 6.0, 0.16), 24.0, 1.0, 0.0)

# ---------------------------------------------------------------- reverb
def make_ir(seconds=2.6):
    n = int(seconds * SR)
    t = np.arange(n) / SR
    out = []
    for ch in range(2):
        v = rng.normal(0, 1, n)
        v = signal.sosfilt(signal.butter(2, 5200, 'low', fs=SR, output='sos'), v)
        v *= np.exp(-t / 0.62)
        v[: int(0.02 * SR)] = 0
        out.append(v / np.abs(v).max())
    return out


irL, irR = make_ir()
wetL = signal.fftconvolve(L, irL)[:N] * 0.10
wetR = signal.fftconvolve(R, irR)[:N] * 0.10
L = L + wetL
R = R + wetR

# ---------------------------------------------------------------- master
def soft_clip(x):
    return np.tanh(x * 1.05) / np.tanh(1.05)


def compress(x, thr=0.35, ratio=2.2):
    a = np.abs(x)
    over = a > thr
    y = x.copy()
    y[over] = np.sign(x[over]) * (thr + (a[over] - thr) / ratio)
    return y


mix = np.stack([L, R], axis=1)

# ---- master: fala bem em alto-falante de celular
sos = signal.butter(2, 42, 'high', fs=SR, output='sos')
mix = signal.sosfilt(sos, mix, axis=0)
# tira o excesso de graves e abre presença/ar
b, a = signal.iirpeak(140, 1.0, fs=SR)          # corte suave em 140 Hz
mix = mix - 0.16 * signal.lfilter(b, a, mix, axis=0)
b, a = signal.iirpeak(3200, 1.2, fs=SR)         # presença
mix = mix + 0.30 * signal.lfilter(b, a, mix, axis=0)
sos = signal.butter(2, 9000, 'high', fs=SR, output='sos')
mix = mix + 0.10 * signal.sosfilt(sos, mix, axis=0)

# compressão só para colar o conjunto, sem achatar
mix = compress(mix, 0.55, 1.5)
# fade final (deixa o último acorde respirar)
fade = int(0.9 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.4
mix = soft_clip(mix)
mix /= np.abs(mix).max() / 0.89          # pico ~ -1 dBFS
# alvo de loudness de entrega (streaming fica entre -16 e -14 LUFS)
# normaliza por RMS (alvo ~ -21,3 dBFS RMS => ~ -16 LUFS integrado)
rms = np.sqrt((mix ** 2).mean()) + 1e-12
mix *= 10 ** ((-17.05 - 20 * np.log10(rms)) / 20)
if np.abs(mix).max() > 0.91:                 # teto de pico -0,8 dBFS
    mix *= 0.91 / np.abs(mix).max()
mix = (mix * 32767).astype(np.int16)

os.makedirs('out', exist_ok=True)
wavfile.write('out/trilha.wav', SR, mix)
print('out/trilha.wav  %.1fs  %.1f MB  pico %.2f dBFS'
      % (DUR, os.path.getsize('out/trilha.wav') / 1e6,
         20 * np.log10(np.abs(mix).max() / 32768)))
