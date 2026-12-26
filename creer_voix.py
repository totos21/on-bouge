"""Crée les vraies voix de Pistache, Caramel et Lila avec Google (Gemini).

Toutes les phrases du jeu sont dans js/phrases.js. Ce programme les envoie à Google par paquets
(une quinzaine de phrases par demande, pour rester dans le quota gratuit d'environ 10 demandes par jour),
découpe chaque enregistrement phrase par phrase, fait vérifier chaque morceau par Google, puis range
les fichiers dans le dossier voix/. Le jeu les joue ensuite sans Internet.

- La clé Google n'est jamais enregistrée : elle est lue dans la variable GKEY (ou GEMINI_API_KEY),
  sinon demandée à chaque lancement.
- On peut relancer autant de fois qu'on veut : seules les phrases qui manquent sont enregistrées.
- Ce qui part chez Google : le texte des phrases. Jamais d'image ni de vidéo.

Options : --refaire (tout réenregistrer)   --max-demandes 9   --liste (voir sans rien envoyer)
"""
import argparse
import base64
import difflib
import getpass
import hashlib
import io
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.request
import wave

import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
VOIX = os.path.join(ROOT, "voix")
INDEX = os.path.join(VOIX, "index.json")
BRUT = os.path.join(VOIX, "brut")          # enregistrements reçus mais pas encore vérifiés
TTS_MODELS = ["gemini-3.8-flash-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"]
STT_MODELS = ["gemini-3.5-flash-lite", "gemini-2.5-flash"]
BATCH = 18
API = "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent"

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")


class DayLimit(Exception):
    pass


class ModelMissing(Exception):
    pass


# ---------------------------------------------------------------- phrases
def load_phrases():
    src = open(os.path.join(ROOT, "js", "phrases.js"), encoding="utf-8").read()
    start = src.index("{", src.index("PHRASES ="))
    return json.loads(src[start:src.rindex("}") + 1])


def wanted(P):
    """Toutes les phrases à enregistrer : (personnage, texte)."""
    out = []
    for e in P["lines"].values():
        whos = e["who"] if isinstance(e["who"], list) else [e["who"]]
        for who in whos:
            for line in e["lines"]:
                if (who, line) not in out:
                    out.append((who, line))
    return out


def norm_key(who, text):
    # même règle que dans le jeu (js/audio.js) : minuscules, forme unicode NFC
    return unicodedata.normalize("NFC", who + "|" + text).lower().strip()


def file_for(who, text):
    return f"{who}_{hashlib.sha1(text.encode('utf-8')).hexdigest()[:10]}.wav"


def simple(t):
    t = unicodedata.normalize("NFD", t.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


# ---------------------------------------------------------------- Google
def call(model, body, key):
    req = urllib.request.Request(API.format(model), data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", "x-goog-api-key": key})
    for k in range(4):
        try:
            return json.load(urllib.request.urlopen(req, timeout=180))
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="replace")
            if e.code == 429:
                if "PerDay" in msg or "per day" in msg.lower():
                    raise DayLimit(model)
                time.sleep(25 * (k + 1))
                continue
            if e.code == 404:
                raise ModelMissing(model)
            if e.code in (400, 401, 403):
                raise SystemExit(f"\nGoogle refuse la demande ({e.code}). La clé est-elle correcte ?\n{msg[:300]}")
            print(f"  (erreur {e.code}, nouvel essai)", flush=True)
            time.sleep(6)
        except (urllib.error.URLError, TimeoutError) as e:
            print(f"  (pas de réponse : {e}, nouvel essai)", flush=True)
            time.sleep(6)
    raise RuntimeError("Google ne répond pas, réessayez plus tard.")


class Google:
    def __init__(self, key, budget):
        self.key, self.budget, self.tts_model, self.used = key, budget, None, 0

    def _spend(self):
        if self.used >= self.budget:
            raise DayLimit("budget")
        self.used += 1

    def tts(self, prompt, voice):
        body = {"contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"responseModalities": ["AUDIO"],
                                     "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
        models = [self.tts_model] if self.tts_model else TTS_MODELS
        for m in models:
            try:
                self._spend()
                r = call(m, body, self.key)
            except ModelMissing:
                self.used -= 1
                continue
            part = r["candidates"][0]["content"]["parts"][0]["inlineData"]
            raw = base64.b64decode(part["data"])
            if raw[:4] == b"RIFF":
                with wave.open(io.BytesIO(raw)) as w:
                    rate, pcm = w.getframerate(), np.frombuffer(w.readframes(w.getnframes()), np.int16)
            else:
                m_rate = re.search(r"rate=(\d+)", part.get("mimeType", ""))
                rate, pcm = int(m_rate.group(1)) if m_rate else 24000, np.frombuffer(raw, "<i2")
            self.tts_model = m        # on garde le même modèle partout : même timbre de voix
            return pcm.astype(np.float32) / 32768, rate
        raise SystemExit("Aucun modèle de voix Google n'est disponible avec cette clé.")

    def transcribe(self, clips, rate):
        parts = [{"text": f"Voici {len(clips)} extraits audio en français, dans l'ordre. Transcris chacun mot pour mot. "
                          f"Réponds uniquement avec une liste JSON de {len(clips)} chaînes de caractères."}]
        for c in clips:
            parts.append({"inlineData": {"mimeType": "audio/wav", "data": base64.b64encode(to_wav(c, rate)).decode()}})
        body = {"contents": [{"parts": parts}], "generationConfig": {"responseMimeType": "application/json"}}
        why = []
        for m in STT_MODELS:
            try:
                r = call(m, body, self.key)
                out = json.loads(r["candidates"][0]["content"]["parts"][0]["text"])
                if isinstance(out, list) and len(out) == len(clips):
                    return [str(x) for x in out], ""
                why.append(f"{m} : réponse incomplète")
            except ModelMissing:
                why.append(f"{m} : modèle introuvable")
            except DayLimit:
                why.append(f"{m} : quota du jour atteint")
            except (ValueError, KeyError, IndexError):
                why.append(f"{m} : réponse illisible")
            except (RuntimeError, SystemExit) as e:
                why.append(f"{m} : {str(e).strip()[:120]}")
        return None, " ; ".join(why)


# ---------------------------------------------------------------- audio
def to_wav(x, rate):
    b = io.BytesIO()
    with wave.open(b, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
    return b.getvalue()


def align(texts, runs, quiet, s0, s1, sentences):
    """Rattache les silences à la ponctuation du texte (fin de phrase, et si sentences=True aussi les « ! . ? »
    à l'intérieur d'une réplique). Chaque morceau doit durer, en temps réellement parlé, à peu près
    proportionnellement à son nombre de lettres. Renvoie le silence de coupure entre chaque réplique."""
    pieces = []                                    # (nombre de lettres, fin de réplique ?)
    for t in texts:
        parts = [p for p in re.split(r"(?<=[.!?…])\s+", t.strip()) if p] if sentences else [t]
        for k, p in enumerate(parts):
            pieces.append((max(1, len(re.sub(r"\W", "", p))), k == len(parts) - 1))
    K, M = len(pieces), len(runs)
    if M < K - 1:
        return None
    voiced = np.concatenate([[0], np.cumsum(~quiet)])
    rv = (voiced[s1 + 1] - voiced[s0]) / sum(c for c, _ in pieces)     # trames parlées par lettre

    def cost(i, a, b):
        e = rv * pieces[i][0]
        return ((voiced[b] - voiced[a] - e) / (e + 25)) ** 2

    def bonus(i, j):                               # une fin de réplique aime les silences longs
        return -0.4 * min(1.5, (runs[j][1] - runs[j][0]) / 100) if pieces[i][1] else 0

    if K == 1:
        return []
    INF = 1e18
    best = np.full((K - 1, M), INF)
    back = np.zeros((K - 1, M), int)
    for j in range(M):
        best[0, j] = cost(0, s0, runs[j][0]) + bonus(0, j)
    for i in range(1, K - 1):
        for j in range(i, M):
            c = [best[i - 1, p] + cost(i, runs[p][1], runs[j][0]) for p in range(i - 1, j)]
            p = int(np.argmin(c))
            best[i, j] = c[p] + bonus(i, j)
            back[i, j] = p + i - 1
    last = [best[K - 2, j] + cost(K - 1, runs[j][1], s1 + 1) for j in range(M)]
    j = int(np.argmin(last))
    if last[j] >= INF:
        return None
    chosen = [j]
    for i in range(K - 2, 0, -1):
        j = back[i, j]
        chosen.append(j)
    chosen.reverse()
    return [runs[chosen[i]] for i in range(K - 1) if pieces[i][1]]


def split(x, rate, texts):
    """Découpe un enregistrement de plusieurs répliques en morceaux, un par réplique."""
    n = len(texts)
    hop = int(rate * 0.01)
    frames = len(x) // hop
    if frames < 10:
        return None
    rms = np.sqrt(np.mean(x[:frames * hop].reshape(frames, hop) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms)
    loud = np.percentile(db, 95)
    quiet = db < loud - 33
    speech = np.where(~quiet)[0]
    if len(speech) == 0:
        return None
    s0, s1 = speech[0], speech[-1]
    runs, i = [], s0
    while i <= s1:
        if quiet[i]:
            j = i
            while j <= s1 and quiet[j]:
                j += 1
            if j - i >= 15:                       # silence d'au moins 0,15 s
                runs.append((i, j))
            i = j
        else:
            i += 1
    if n == 1:
        cuts = []
    else:
        cuts = align(texts, runs, quiet, s0, s1, sentences=True) or align(texts, runs, quiet, s0, s1, sentences=False)
        if cuts is None:
            return None
    bounds = [s0] + [v for c in cuts for v in c] + [s1 + 1]
    pad = 8
    out = []
    for k in range(n):
        a, b = max(0, bounds[2 * k] - pad), min(frames, bounds[2 * k + 1] + pad)
        seg = x[a * hop:b * hop].copy()
        f = min(len(seg) // 4, int(rate * 0.012))
        if f > 0:
            seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
        out.append(seg)
    return out


def level(seg):
    """Même volume pour toutes les phrases (environ -18 dB), sans saturer."""
    r = np.sqrt(np.mean(seg ** 2) + 1e-12)
    g = min(10 ** (-18 / 20) / r, 0.95 / (np.max(np.abs(seg)) + 1e-9))
    return seg * g


def prompt_for(sp, texts):
    # Les titres doivent rester en anglais (AUDIO PROFILE, DIRECTOR'S NOTES, TRANSCRIPT) : c'est le modèle de
    # consigne de Google. Avec des titres traduits, Google lit toute la consigne à voix haute.
    return (f"# AUDIO PROFILE: {sp['name']}\n\n"
            "### DIRECTOR'S NOTES\n"
            f"Style: {sp['style']}\n"
            "Pace: très articulé et un peu lent, car on parle à un enfant de 4 ans, mais plein d'énergie. "
            "Un long silence (au moins une seconde) entre deux répliques.\n"
            "Accent: français de France, naturel.\n\n"
            "#### TRANSCRIPT\n" + "\n\n".join(texts))


# ---------------------------------------------------------------- programme
def main():
    ap = argparse.ArgumentParser(description="Crée les voix des personnages avec Google.")
    ap.add_argument("--refaire", action="store_true")
    ap.add_argument("--liste", action="store_true")
    ap.add_argument("--max-demandes", type=int, default=9)
    a = ap.parse_args()

    os.makedirs(VOIX, exist_ok=True)
    P = load_phrases()
    index = {} if a.refaire or not os.path.exists(INDEX) else json.load(open(INDEX, encoding="utf-8"))
    todo = [(w, t) for w, t in wanted(P)
            if norm_key(w, t) not in index or not os.path.exists(os.path.join(VOIX, index[norm_key(w, t)]))]
    print(f"\n{len(todo)} phrase(s) à enregistrer.")
    if a.liste:
        for w, t in todo:
            print(f"  {P['speakers'][w]['name']:8} {t}")
        return
    if not todo:
        print("Toutes les voix sont déjà prêtes !")
        return

    key = os.environ.get("GKEY") or os.environ.get("GEMINI_API_KEY") or getpass.getpass(
        "Collez votre clé Google Gemini puis Entrée (elle ne s'affiche pas et n'est pas enregistrée) : ").strip()
    if not key:
        raise SystemExit("Pas de clé : rien n'a été envoyé.")
    g = Google(key, a.max_demandes)

    os.makedirs(BRUT, exist_ok=True)
    done, waiting = 0, 0

    def handle(who, texts, x, rate, raw_path=None):
        """Découpe, fait vérifier par Google et range les phrases reconnues. Renvoie False si la
        vérification n'a pas pu se faire : l'audio reçu est alors gardé pour un prochain lancement."""
        nonlocal done
        segs = split(x, rate, texts)
        if segs is None:
            print("  ⚠ découpage impossible : ces phrases seront redemandées au prochain lancement")
            return True
        heard, why = g.transcribe(segs, rate)
        if heard is None:
            if raw_path is None:
                raw_path = os.path.join(BRUT, f"{who}_{hashlib.sha1('|'.join(texts).encode()).hexdigest()[:10]}")
                open(raw_path + ".wav", "wb").write(to_wav(x, rate))
                json.dump({"who": who, "texts": texts}, open(raw_path + ".json", "w", encoding="utf-8"), ensure_ascii=False)
            print(f"  … vérification Google impossible pour l'instant ({why}).")
            print("    L'enregistrement est gardé de côté et sera vérifié au prochain lancement, sans le redemander.")
            return False
        saved = 0
        for t, seg, h in zip(texts, segs, heard):
            if difflib.SequenceMatcher(None, simple(t), simple(h)).ratio() < 0.6:
                print(f"  ✗ « {t} »  entendu : « {h} »")
                continue
            f = file_for(who, t)
            open(os.path.join(VOIX, f), "wb").write(to_wav(level(seg), rate))
            index[norm_key(who, t)] = f
            done += 1
            saved += 1
        json.dump(index, open(INDEX, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
        print(f"  ✓ {saved} phrase(s) vérifiée(s) et rangée(s)", flush=True)
        if raw_path:
            for ext in (".wav", ".json"):
                if os.path.exists(raw_path + ext):
                    os.remove(raw_path + ext)
        return True

    try:
        # 1) d'abord les enregistrements déjà reçus qui attendent leur vérification
        pending = set(todo)
        for fn in sorted(os.listdir(BRUT)):
            if not fn.endswith(".json"):
                continue
            base = os.path.join(BRUT, fn[:-5])
            meta = json.load(open(base + ".json", encoding="utf-8"))
            who, texts = meta["who"], meta["texts"]
            if not any((who, t) in pending for t in texts) or not os.path.exists(base + ".wav"):
                for ext in (".wav", ".json"):
                    if os.path.exists(base + ext):
                        os.remove(base + ext)
                continue
            with wave.open(base + ".wav") as w:
                rate, x = w.getframerate(), np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
            print(f"\nVérification d'un enregistrement gardé de côté ({P['speakers'][who]['name']}, {len(texts)} phrases)…", flush=True)
            if handle(who, texts, x, rate, base):
                pending -= {(who, t) for t in texts}
            else:
                waiting += len(texts)
                pending -= {(who, t) for t in texts}   # déjà reçues : on ne les redemande pas
        todo_new = [(w, t) for w, t in todo if (w, t) in pending]

        # 2) puis les nouvelles demandes d'enregistrement
        batches = []
        for who in P["speakers"]:
            mine = [t for w, t in todo_new if w == who]
            n = max(1, -(-len(mine) // BATCH)) if mine else 0
            for i in range(n):
                batches.append((who, mine[i::n]))       # paquets de taille égale
        for bi, (who, texts) in enumerate(batches, 1):
            sp = P["speakers"][who]
            print(f"\n[{bi}/{len(batches)}] {sp['name']} ({sp['voice']}) : {len(texts)} phrases…", flush=True)
            x, rate = g.tts(prompt_for(sp, texts), sp["voice"])
            if not handle(who, texts, x, rate):
                waiting += len(texts)
    except DayLimit as e:
        print("\nLe quota Google du jour est atteint" + (" (nombre de demandes maximum de ce lancement)" if str(e) == "budget" else "")
              + ". Relancez demain (après 9 h) : le programme reprendra là où il s'est arrêté.")
    json.dump(index, open(INDEX, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    left = len(todo) - done
    print(f"\nTerminé : {done} phrase(s) enregistrée(s), {left} restante(s). Demandes Google utilisées : {g.used}.")
    if waiting:
        print(f"{waiting} phrase(s) reçues attendent leur vérification (au prochain lancement).")
    if left:
        print("Les phrases restantes sont dites par la voix de l'ordinateur en attendant. Relancez ce programme pour les finir.")
    print("Rechargez le jeu (F5) pour entendre les nouvelles voix.")


if __name__ == "__main__":
    main()
