"""Réécoute les phrases pour creer_voix_studio.py. Lancé avec le Python de VoiceStudio, qui contient déjà
la reconnaissance vocale : reçoit un chemin de fichier par ligne, répond le texte entendu (JSON)."""
import json
import sys

from faster_whisper import WhisperModel

sys.stdin.reconfigure(encoding="utf-8")
m = WhisperModel(sys.argv[1], device="cpu", compute_type="int8", cpu_threads=3)
print(json.dumps("prêt"), flush=True)
for ligne in sys.stdin:
    try:
        morceaux, _ = m.transcribe(ligne.strip(), language="fr")
        texte = " ".join(s.text for s in morceaux)
    except Exception as e:                       # une phrase illisible ne doit pas tout arrêter
        print(e, file=sys.stderr)
        texte = ""
    print(json.dumps(texte), flush=True)
