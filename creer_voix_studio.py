"""Crée les voix de Pistache, Caramel et Lila avec VoiceStudio, sur ce PC : ni Internet, ni clé, ni quota.

VoiceStudio doit être ouvert, avec son modèle OmniVoice installé. Pour chaque personnage, le programme
fabrique d'abord une voix modèle (voix/modeles/), puis la réutilise pour toutes ses phrases : le timbre
reste le même partout. Chaque phrase est réécoutée automatiquement et refaite si elle n'est pas claire.

On peut arrêter et relancer quand on veut : seules les phrases qui manquent sont créées.

Options : --essai (deux phrases par personnage)   --liste (voir sans rien créer)
          --autre-voix chiot|ourson|lapine (nouvelle voix pour ce personnage)   --refaire (tout recommencer)
"""
import argparse
import difflib
import glob
import hashlib
import io
import json
import os
import random
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import uuid
import wave

import numpy as np

import creer_voix as base

URL = os.environ.get("VOICESTUDIO_URL", "http://127.0.0.1:3900")
MODEL = "k2-fsa/OmniVoice"
FIN = "_vs.wav"                 # reconnaît les voix faites ici (les anciennes voix Google sont remplacées)
ESSAIS = 3                      # tentatives par phrase
CLAIR = 0.7                     # ressemblance entre le texte voulu et le texte entendu
COURT = 16                      # « Saute ! », « But ! » : peu de lettres, donc plus d'essais, plus lents, et plus d'exigence
ESSAIS_COURT = 6
CLAIR_COURT = 0.9

# Étiquettes comprises par OmniVoice, et phrase dite par la voix modèle.
VOIX_MODELES = {
    "chiot": {"instruct": "male, teenager, high pitch", "seed": 11, "speed": 1.0,
              "texte": "Salut, c'est moi, Pistache ! On va bouger, sauter et courir ensemble. Allez, tu es prêt ? C'est parti !"},
    "ourson": {"instruct": "male, middle-aged, low pitch", "seed": 22, "speed": 0.95,
               "texte": "Bonjour, moi c'est Caramel. J'adore les pommes et les gros câlins. Viens, on va bien s'amuser tous les deux !"},
    "lapine": {"instruct": "female, child, high pitch", "seed": 33, "speed": 1.0,
               "texte": "Coucou, je m'appelle Lila ! Regarde comme je saute haut ! À ton tour maintenant, montre-moi !"},
}


class Arret(Exception):
    """Problème à expliquer à l'utilisateur, sans détail technique."""


# ---------------------------------------------------------------- VoiceStudio
def http(path, fields=None, files=None, timeout=900):
    data, headers = None, {}
    if fields is not None:
        b = uuid.uuid4().hex
        out = io.BytesIO()
        for k, v in fields.items():
            out.write(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
        for k, (name, content) in (files or {}).items():
            out.write(f'--{b}\r\nContent-Disposition: form-data; name="{k}"; filename="{name}"\r\n'
                      'Content-Type: audio/wav\r\n\r\n'.encode() + content + b"\r\n")
        out.write(f"--{b}--\r\n".encode())
        data, headers = out.getvalue(), {"Content-Type": f"multipart/form-data; boundary={b}"}
    req = urllib.request.Request(URL + path, data=data, headers=headers)
    for k in range(5):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read(), r.headers
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="replace")
            if e.code in (429, 503) and k < 4:             # occupé ou en train de charger
                try:
                    pause = float(e.headers.get("Retry-After") or 5)
                except ValueError:
                    pause = 5
                time.sleep(min(30, pause))
                continue
            raise Arret(f"VoiceStudio a refusé la demande ({e.code}) : {msg[:300]}")
        except (urllib.error.URLError, OSError) as e:
            raise Arret("VoiceStudio ne répond pas. Ouvrez VoiceStudio, attendez que sa fenêtre soit prête, "
                        f"puis relancez ce programme.\n({e})")


def controle():
    """Vérifie que VoiceStudio est ouvert et que le modèle de voix est installé."""
    http("/health", timeout=30)
    modeles = json.loads(http("/models", timeout=120)[0])["models"]
    m = next((x for x in modeles if x["repo_id"] == MODEL), None)
    if not m or not m["installed"]:
        raise Arret("Le modèle de voix OmniVoice n'est pas installé dans VoiceStudio (environ 3 Go).\n"
                    "Dans VoiceStudio, ouvrez la page des modèles, installez « VoiceStudio TTS (k2-fsa/OmniVoice) », "
                    "puis relancez ce programme.")
    if (m.get("license_acceptance") or {}).get("state") not in (None, "accepted", "not_required"):
        raise Arret("La licence du modèle OmniVoice n'est pas encore acceptée. Lisez-la et acceptez-la dans VoiceStudio, "
                    "puis relancez ce programme.")


def lire(wav):
    with wave.open(io.BytesIO(wav)) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32768
        return x.reshape(-1, w.getnchannels()).mean(axis=1), w.getframerate()


def dire(texte, seed, speed, instruct=None, ref=None, ref_text=None):
    f = {"text": texte, "language": "fr", "seed": seed, "speed": speed, "engine": "omnivoice",
         "num_step": 32, "effect_preset": "broadcast"}
    files = None
    if ref:
        f["ref_text"] = ref_text
        files = {"ref_audio": ("modele.wav", ref)}
    else:
        f["instruct"] = instruct
    wav, h = http("/generate", f, files)
    return lire(wav) + (h.get("X-OmniVoice-Dropped-Text"),)


class Oreille:
    """Réécoute avec le petit modèle Whisper déjà installé par VoiceStudio, sur le processeur : la carte
    graphique reste libre pour fabriquer les voix. S'il est introuvable, on demande à VoiceStudio."""
    chercher = True

    def __init__(self):
        self.p = None
        if not self.chercher:
            return
        try:
            with open(os.path.join(os.environ["APPDATA"], "VoiceStudio", "runtime-location.json"), encoding="utf-8") as f:
                racine = json.load(f)["root"]
        except (OSError, KeyError, ValueError):
            return
        py = os.path.join(racine, "project", ".venv", "Scripts", "python.exe")
        m = glob.glob(os.path.join(racine, "models", "models--Systran--faster-whisper-base", "snapshots", "*", "model.bin"))
        if not m or not os.path.exists(py):
            return
        self.p = subprocess.Popen([py, os.path.join(base.ROOT, "ecoute_voix.py"), os.path.dirname(m[0])],
                                  stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                                  encoding="utf-8", env={**os.environ, "HF_HUB_OFFLINE": "1", "PYTHONDONTWRITEBYTECODE": "1"})
        if not self.p.stdout.readline():
            self.fermer()

    def entendre(self, wav):
        if not self.p:
            return json.loads(http("/v1/audio/transcriptions", {"language": "fr"}, {"file": ("phrase.wav", wav)})[0]).get("text", "")
        fd, tmp = tempfile.mkstemp(suffix=".wav")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(wav)
            self.p.stdin.write(tmp + "\n")
            self.p.stdin.flush()
            rep = self.p.stdout.readline()
        except OSError:
            rep = ""
        finally:
            os.remove(tmp)
        if not rep:
            raise Arret("La réécoute des phrases s'est arrêtée (mémoire pleine ?). Fermez d'autres programmes, puis relancez.")
        return json.loads(rep)

    def fermer(self):
        if self.p:
            self.p.stdin.close()
            try:
                self.p.wait(10)
            except subprocess.TimeoutExpired:
                self.p.kill()
            self.p = None


def lettres(t):
    return base.simple(t).replace(" ", "")              # « tu as » et « tuas » se disent pareil


def son(t):
    """Écriture approchée de la prononciation : « saute » et « SOT » se disent pareil, « danse » et « dance » aussi."""
    mots = []
    for m in base.simple(t).split():
        for a, b in (("eau|au", "o"), ("ph", "f"), ("c(?=[eiy])", "s"), ("qu", "k"), ("[ae][nm](?![aeiouynm])", "an"),
                     (r"(.)\1", r"\1"), ("(?<=..)es?$", ""), ("(?<=..)s$", "")):
            m = re.sub(a, b, m)
        mots.append(m)
    return "".join(mots)


def court(texte):
    return len(lettres(texte)) <= COURT


def exigence(texte):
    return CLAIR_COURT if court(texte) else CLAIR


def ressemblance(texte, wav, oreille):
    entendu = oreille.entendre(wav)
    return max(difflib.SequenceMatcher(None, f(texte), f(entendu)).ratio() for f in (lettres, son)), entendu


def rogner(x, rate):
    """Enlève les silences du début et de la fin, pour que la phrase parte tout de suite."""
    hop = max(1, int(rate * 0.01))
    n = len(x) // hop
    if n < 10:
        return x
    db = 20 * np.log10(np.sqrt(np.mean(x[:n * hop].reshape(n, hop) ** 2, axis=1)) + 1e-9)
    fort = np.where(db > np.percentile(db, 95) - 36)[0]
    a, b = max(0, fort[0] - 5) * hop, min(n, fort[-1] + 13) * hop
    y = x[a:b].copy()
    f = min(len(y) // 4, int(rate * 0.012))
    y[:f] *= np.linspace(0, 1, f)
    y[-f:] *= np.linspace(1, 0, f)
    return y


def essayer(texte, seed, oreille, speed=1.0, **k):
    """Plusieurs tentatives ; renvoie la plus claire : (ressemblance, son, cadence, texte entendu).
    Les phrases courtes sont aussi essayées plus lentement."""
    mieux, bref, clair = None, court(texte), exigence(texte)
    for n in range(ESSAIS_COURT if bref else ESSAIS):
        x, rate, perdu = dire(texte, seed + 1000 * n, round(speed * (1, 0.85, 0.75)[n % 3 if bref else 0], 3), **k)
        if len(x) < rate * 0.2 or np.max(np.abs(x)) < 0.01:
            continue                                                       # vide ou muet
        x = base.level(rogner(x, rate))
        r, entendu = ressemblance(texte, base.to_wav(x, rate), oreille)
        if perdu:
            r = min(r, clair - 0.01)
        if mieux is None or r > mieux[0]:
            mieux = (r, x, rate, entendu)
        if r >= clair:
            break
    return mieux


# ---------------------------------------------------------------- programme
def ecrire(path, contenu):
    """Écrit à côté puis remplace : un arrêt au mauvais moment ne laisse jamais un fichier à moitié écrit."""
    with open(path + ".tmp", "wb") as f:
        f.write(contenu)
    os.replace(path + ".tmp", path)


def modele(who, voix, oreille, nouvelle=False):
    d = os.path.join(voix, "modeles")
    os.makedirs(d, exist_ok=True)
    p, v = os.path.join(d, who + ".wav"), VOIX_MODELES[who]
    if nouvelle or not os.path.exists(p):
        r = essayer(v["texte"], random.randrange(1, 10 ** 6) if nouvelle else v["seed"], oreille,
                    speed=v["speed"], instruct=v["instruct"])
        if r is None or r[0] < CLAIR:
            raise Arret(f"La voix modèle de {who} n'est pas claire (entendu : « {r[3] if r else 'rien'} »). Relancez.")
        ecrire(p, base.to_wav(r[1], r[2]))
    with open(p, "rb") as f:
        return f.read()


def nom(who, texte):
    return f"{who}_{hashlib.sha1(texte.encode('utf-8')).hexdigest()[:10]}{FIN}"


def main(argv=None, voix=base.VOIX):
    ap = argparse.ArgumentParser(description="Crée les voix des personnages avec VoiceStudio.")
    ap.add_argument("--essai", action="store_true")
    ap.add_argument("--liste", action="store_true")
    ap.add_argument("--refaire", action="store_true")
    ap.add_argument("--autre-voix", choices=sorted(VOIX_MODELES))
    a = ap.parse_args(argv)

    P = base.load_phrases()
    chemin = os.path.join(voix, "index.json")
    index = {}
    if os.path.exists(chemin):
        with open(chemin, encoding="utf-8") as f:
            index = json.load(f)

    def fait(who, t):
        f = index.get(base.norm_key(who, t), "")
        return f.endswith(FIN) and os.path.exists(os.path.join(voix, f))

    tout = base.wanted(P)
    reste = [(w, t) for w, t in tout if a.refaire or w == a.autre_voix or not fait(w, t)]
    if a.essai:
        reste = [x for w in VOIX_MODELES for x in [y for y in reste if y[0] == w][:2]]
    print(f"\n{len(reste)} phrase(s) à créer sur {len(tout)}.")
    if a.liste:
        for w, t in reste:
            print(f"  {P['speakers'][w]['name']:8} {t}")
        return 0
    if not reste:
        print("Toutes les voix sont déjà prêtes !")
        return 0

    os.makedirs(voix, exist_ok=True)
    refs, rates, debut, n, oreille = {}, [], time.time(), 0, None
    try:
        controle()
        oreille = Oreille()
        for i, (who, t) in enumerate(reste, 1):
            if who not in refs:
                print(f"\n{P['speakers'][who]['name']} : préparation de sa voix…", flush=True)
                refs[who] = modele(who, voix, oreille, nouvelle=a.autre_voix == who)
            v = VOIX_MODELES[who]
            # tirage au hasard : relancer le programme donne vraiment de nouveaux essais
            r = essayer(t, random.randrange(1, 10 ** 6), oreille, speed=v["speed"], ref=refs[who], ref_text=v["texte"])
            if r is None or r[0] < exigence(t):
                rates.append((P["speakers"][who]["name"], t, r[3] if r else "rien"))
                print(f"  ✗ « {t} »  entendu : « {rates[-1][2]} »", flush=True)
                continue
            f = nom(who, t)
            ecrire(os.path.join(voix, f), base.to_wav(r[1], r[2]))
            index[base.norm_key(who, t)] = f
            ecrire(chemin, json.dumps(index, ensure_ascii=False, indent=0).encode("utf-8"))
            n += 1
            minutes = (time.time() - debut) / i * (len(reste) - i) / 60
            print(f"  ✓ [{i}/{len(reste)}] {t}   (encore {minutes:.0f} min)", flush=True)
    except Arret as e:
        print(f"\n{e}")
        return 1
    except KeyboardInterrupt:
        print("\nArrêté. Relancez pour continuer là où vous en étiez.")
        return 1
    finally:
        if oreille:
            oreille.fermer()
        if n:
            print(f"\n{n} phrase(s) créée(s). Rechargez le jeu (F5) pour les entendre.")
    if rates:
        print(f"{len(rates)} phrase(s) pas assez claires : la voix de l'ordinateur les dit en attendant. Relancez pour réessayer.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
