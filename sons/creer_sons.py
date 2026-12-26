"""Fabrique les bruits de foule des jeux des Grands (acclamations, applaudissements…).

Tout est calculé ici, sans enregistrement ni Internet. Le jeu lit seulement les fichiers .wav.
À relancer seulement pour changer un son :  python creer_sons.py
"""
import os
import wave
import numpy as np

SR = 32000
R = np.random.default_rng(7)
ICI = os.path.dirname(os.path.abspath(__file__))
#          F1   F2    F3
VOY = {"ou": (330, 800, 2300), "è": (610, 1750, 2550), "é": (430, 2050, 2700), "o": (480, 880, 2450), "a": (780, 1300, 2500), "i": (300, 2250, 3000)}


def env(n, a, r):
    """montée en a secondes, descente en r secondes"""
    e = np.ones(n); a, r = max(2, int(a * SR)), max(2, int(r * SR))
    e[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2; e[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return e


def voix(dur, f0, courbe, voyelles, rauque=0.02):
    """une personne qui crie : harmoniques dont le timbre glisse d'une voyelle à l'autre"""
    n = int(dur * SR); t = np.linspace(0, 1, n)
    f = f0 * np.interp(t, np.linspace(0, 1, len(courbe)), courbe)
    k = max(4, int(dur * 45)); f = f * (1 + rauque * np.interp(t, np.linspace(0, 1, k), R.normal(0, 1, k)))
    ph = 2 * np.pi * np.cumsum(f) / SR + R.uniform(0, 7)
    x = np.linspace(0, 1, len(voyelles)); g = R.uniform(0.92, 1.12)
    F = [np.interp(t, x, [VOY[v][i] * g for v in voyelles]) for i in range(3)]
    out = np.zeros(n)
    for h in range(1, int(5200 / f0) + 1):
        fh = f * h; a = 0.02
        for (Fi, bw, am) in zip(F, (95, 130, 200), (1, 0.75, 0.4)):
            a = a + am / (1 + ((fh - Fi) / bw) ** 2)
        out += a / h ** 0.35 * np.sin(h * ph)
    souffle = R.normal(0, 1, n); souffle = np.diff(souffle, prepend=0) * 0.03
    return out + souffle


def foule(dur, qui, courbe, voyelles, retard=0.12, longueur=(0.7, 1), grave=1.0):
    n = int(dur * SR); st = np.zeros((2, n))
    for _ in range(qui):
        d = dur * R.uniform(*longueur) * 0.92; f0 = (R.uniform(190, 330) if R.random() < 0.55 else R.uniform(320, 520)) * grave
        c = [v * R.uniform(0.94, 1.06) for v in courbe]; s = voix(d, f0, c, voyelles); s *= env(len(s), R.uniform(0.04, 0.12), d * R.uniform(0.3, 0.55))
        i = int(min(abs(R.normal(0, retard)), dur - d) * SR); s = s[:n - i] * R.uniform(0.35, 1); p = R.uniform(0.1, 0.9)
        st[0, i:i + len(s)] += s * np.sqrt(1 - p); st[1, i:i + len(s)] += s * np.sqrt(p)
    return st / np.sqrt(qui)


def clap(f):
    n = int(0.05 * SR); t = np.arange(n) / SR; b = R.normal(0, 1, n)
    return (b * 0.35 + np.sin(2 * np.pi * f * t + R.uniform(0, 7)) * R.normal(1, 0.5, n)) * np.exp(-t / R.uniform(0.005, 0.011))


def claps(dur, instants, qui, ecart, st=None):
    """instants : moments des claquements ; None = applaudissements libres"""
    n = int(dur * SR); st = np.zeros((2, n)) if st is None else st
    for _ in range(qui):
        f, p, v = R.uniform(750, 2400), R.uniform(0.05, 0.95), R.uniform(0.3, 1)
        if instants is None:
            pas = R.uniform(0.19, 0.3); T = np.arange(R.uniform(0, 0.35), dur * R.uniform(0.6, 1), pas)
        else:
            T = np.array(instants)
        for t0 in T + R.normal(0, ecart, len(T)):
            i = int(max(0, t0) * SR); c = clap(f * R.uniform(0.93, 1.07)) * v * R.uniform(0.7, 1); c = c[:max(0, n - i)]
            st[0, i:i + len(c)] += c * np.sqrt(1 - p); st[1, i:i + len(c)] += c * np.sqrt(p)
    return st / np.sqrt(qui)


def sifflet(dur, notes, v=1.0):
    n = int(dur * SR); t = np.linspace(0, 1, n); f = np.interp(t, np.linspace(0, 1, len(notes)), notes) * (1 + 0.012 * np.sin(2 * np.pi * 28 * t * dur))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.03, 0.08); return s * v


def pose(st, s, t0, p=0.5):
    i = int(t0 * SR); s = s[:st.shape[1] - i]; st[0, i:i + len(s)] += s * np.sqrt(1 - p); st[1, i:i + len(s)] += s * np.sqrt(p); return st


def salle(st, mouille=0.35, queue=0.7):
    """écho d'une grande salle"""
    n = st.shape[1] + int(queue * SR); L = 2 ** int(np.ceil(np.log2(n + queue * SR + 1))); m = int(queue * SR); t = np.arange(m) / SR; out = []
    for c in range(2):
        ir = R.normal(0, 1, m) * np.exp(-t / (queue / 5)); I = np.fft.rfft(ir, L); fr = np.fft.rfftfreq(L, 1 / SR); I = I / (1 + (fr / 2600) ** 2) / np.sqrt(np.sum(ir ** 2))
        w = np.fft.irfft(np.fft.rfft(st[c], L) * I, L)[:n]; d = np.zeros(n); d[:st.shape[1]] = st[c]; out.append(d * (1 - mouille) + w * mouille * 1.6)
    return np.array(out)


def ecrire(nom, st, fort=0.17):
    fr = np.fft.rfftfreq(st.shape[1], 1 / SR); st = np.fft.irfft(np.fft.rfft(st, axis=1) * (fr > 110), st.shape[1], axis=1)
    e = np.sqrt(np.mean(st ** 2, axis=0)); actif = e > e.max() * 0.15; st = st * fort / np.sqrt(np.mean(st[:, actif] ** 2)); st = np.tanh(st * 1.15) / 1.15
    st[:, -400:] *= np.linspace(1, 0, 400)
    with wave.open(os.path.join(ICI, nom + ".wav"), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(st, -1, 1) * 32767).astype("<i2").T.tobytes())
    print(f"{nom:10} {st.shape[1] / SR:.1f} s   crête {np.abs(st).max():.2f}")


if __name__ == "__main__":
    for i, k in ((1, 1.0), (2, 1.1)):       # « Ouaiiis ! »
        s = foule(1.7, 60, [0.82 * k, 1.12 * k, 1.05 * k, 0.8 * k], ["ou", "è", "è", "è"]); ecrire(f"ouais{i}", salle(s))
    s = foule(3.6, 70, [0.85, 1.15, 1.1, 1.05, 0.8], ["ou", "è", "a", "è"], retard=0.35) * 1.0 + claps(3.6, None, 90, 0.018) * 2.2
    pose(s, sifflet(0.55, [1900, 3000, 2500], 0.35), 0.5, 0.2); pose(s, sifflet(0.7, [1700, 2700, 2600, 1900], 0.3), 1.3, 0.85); ecrire("ovation", salle(s), 0.19)
    ecrire("bravo", salle(claps(2.6, None, 70, 0.02) * 2.4 + foule(2.6, 14, [0.9, 1.1, 0.85], ["ou", "è", "è"], retard=0.5, longueur=(0.3, 0.5)) * 0.35))
    b = 0.25; T = [0, 2 * b, 4 * b, 5 * b, 6 * b]        # tap… tap… tap-tap-tap, HÉ !
    s = claps(2.5, T, 60, 0.012) * 2.2; h = foule(0.5, 45, [0.95, 1.1, 0.9], ["è", "é"], retard=0.02); s[:, int(7.6 * b * SR):int(7.6 * b * SR) + h.shape[1]] += h[:, :s.shape[1] - int(7.6 * b * SR)] * 1.2; ecrire("allez", salle(s, 0.3))
    ecrire("he", salle(foule(0.5, 50, [0.95, 1.12, 0.9], ["è", "é"], retard=0.02), 0.3, 0.5))
    ecrire("oh", salle(foule(1.4, 50, [1.05, 0.98, 0.78], ["o", "o", "ou"], retard=0.08, grave=0.8)), 0.14)
    ecrire("wouh", salle(foule(1.8, 50, [0.8, 1.25, 1.4, 1.2], ["ou", "ou", "o", "ou"], retard=0.12)), 0.16)
    n = int(0.95 * SR); t = np.arange(n) / SR; s = np.zeros(n)      # corne de stade : deux coups brefs, un long
    for a, d in ((0, 0.11), (0.17, 0.11), (0.34, 0.55)):
        i, m = int(a * SR), int(d * SR); u = t[:m]; s[i:i + m] += sum(sum(np.sin(2 * np.pi * f * k * u + k) / k ** 0.8 for k in range(1, 12)) for f in (466, 470, 588)) * env(m, 0.008, 0.05)
    ecrire("corne", salle(np.array([s, s]) * 0.1, 0.25), 0.12)
