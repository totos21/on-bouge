"""Essaie creer_voix_studio.py avec un faux VoiceStudio. Lancer : python -m unittest tests.test_voix_studio"""
import email
import json
import os
import sys
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import creer_voix as base
import creer_voix_studio as cv


class Faux(BaseHTTPRequestHandler):
    etat = {}

    def log_message(self, *a):
        pass

    def rep(self, code, body, typ="application/json", **h):
        self.send_response(code)
        self.send_header("Content-Type", typ)
        self.send_header("Content-Length", str(len(body)))
        for k, v in h.items():
            self.send_header(k.replace("_", "-"), v)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            return self.rep(200, b"{}")
        self.rep(200, json.dumps({"models": [{"repo_id": cv.MODEL, "installed": self.etat["installe"],
                                              "license_acceptance": {"state": self.etat["licence"]}}]}).encode())

    def do_POST(self):
        raw = self.rfile.read(int(self.headers["Content-Length"]))
        m = email.message_from_bytes(b"Content-Type: " + self.headers["Content-Type"].encode() + b"\r\n\r\n" + raw)
        f = {p.get_param("name", header="content-disposition"): p.get_payload(decode=True) for p in m.get_payload()}
        e = self.etat
        if self.path == "/generate":
            if e["occupe"]:
                e["occupe"] -= 1
                return self.rep(503, b"{}", Retry_After="0")
            e["dernier"] = f["text"].decode()
            e["demandes"].append({k: (v if k == "ref_audio" else v.decode()) for k, v in f.items()})
            t = np.arange(24000) / 24000
            x = np.concatenate([np.zeros(12000), 0.3 * np.sin(2 * np.pi * 300 * t), np.zeros(12000)])
            return self.rep(200, base.to_wav(x, 24000), "audio/wav")
        flou = e["flou"] and e["flou"] in e["dernier"]
        self.rep(200, json.dumps({"text": "zzz" if flou else e["dernier"]}, ensure_ascii=False).encode())


class Voix(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cv.Oreille.chercher = False                              # le faux VoiceStudio fait la réécoute
        cls.s = ThreadingHTTPServer(("127.0.0.1", 0), Faux)
        threading.Thread(target=cls.s.serve_forever, daemon=True).start()
        cv.URL = f"http://127.0.0.1:{cls.s.server_port}"

    @classmethod
    def tearDownClass(cls):
        cls.s.shutdown()
        cls.s.server_close()

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        Faux.etat.clear()
        Faux.etat.update(installe=True, licence="accepted", occupe=0, demandes=[], dernier="", flou="")

    def index(self):
        with open(os.path.join(self.tmp.name, "index.json"), encoding="utf-8") as f:
            return json.load(f)

    def test_tout_puis_reprise(self):
        Faux.etat["occupe"] = 2
        self.assertEqual(cv.main([], self.tmp.name), 0)
        tout = base.wanted(base.load_phrases())
        ix = self.index()
        self.assertEqual({base.norm_key(w, t) for w, t in tout}, set(ix))
        self.assertEqual(len(set(ix.values())), len(ix))
        with open(os.path.join(self.tmp.name, next(iter(ix.values()))), "rb") as f:
            x, rate = cv.lire(f.read())
        self.assertLess(len(x) / rate, 1.3)                       # silences enlevés
        d = Faux.etat["demandes"]
        self.assertEqual(sum("instruct" in q for q in d), 3)       # une voix modèle par personnage
        self.assertTrue(all("ref_audio" in q for q in d if "instruct" not in q))
        d.clear()
        cv.main([], self.tmp.name)
        self.assertEqual(d, [])                                   # plus rien à faire

    def test_remplace_google_et_garde_ses_fichiers(self):
        w, t = base.wanted(base.load_phrases())[0]
        g = os.path.join(self.tmp.name, "google.wav")
        open(g, "wb").close()
        with open(os.path.join(self.tmp.name, "index.json"), "w", encoding="utf-8") as f:
            json.dump({base.norm_key(w, t): "google.wav"}, f)
        cv.main(["--essai"], self.tmp.name)
        self.assertEqual(len(self.index()), 6)
        self.assertTrue(all(v.endswith(cv.FIN) for v in self.index().values()))
        self.assertTrue(os.path.exists(g))

    def test_phrase_pas_claire(self):
        t = base.wanted(base.load_phrases())[0][1]
        Faux.etat["flou"] = t
        cv.main(["--essai"], self.tmp.name)
        self.assertEqual(len(self.index()), 5)
        self.assertEqual(sum(q["text"] == t for q in Faux.etat["demandes"]),
                         cv.ESSAIS_COURT if cv.court(t) else cv.ESSAIS)

    def test_phrase_courte(self):
        Faux.etat["flou"] = "But !"
        o = cv.Oreille()
        self.assertLess(cv.essayer("But !", 1, o, speed=1.0, instruct="x")[0], cv.exigence("But !"))
        d = Faux.etat["demandes"]
        self.assertEqual(len({q["seed"] for q in d}), cv.ESSAIS_COURT)
        self.assertEqual({float(q["speed"]) for q in d}, {1.0, 0.85, 0.75})

    def test_oreille(self):
        class Dit:
            def __init__(self, t): self.t = t
            def entendre(self, wav): return self.t
        ok = lambda voulu, entendu: cv.ressemblance(voulu, b"", Dit(entendu))[0] >= cv.exigence(voulu)
        for a, b in (("Saute, saute !", "SOT SOT!"), ("Danse, danse !", "Dance ! Dance !"), ("But !", "but"), ("Bravo !", "Bravo")):
            self.assertTrue(ok(a, b), (a, b))
        for a, b in (("But !", " BIT!"), ("But !", "Bite"), ("Danse, danse !", "DOS! DOS!"), ("Statue !", "S'il te plait !"),
                     ("Pop pop pop !", "BAP BAP BAP"), ("Quel jus !", "Et qu'elle..."), ("Saute !", "Sout !")):
            self.assertFalse(ok(a, b), (a, b))

    def test_autre_voix(self):
        cv.main(["--essai"], self.tmp.name)
        Faux.etat["demandes"].clear()
        cv.main(["--essai", "--autre-voix", "lapine"], self.tmp.name)
        neuves = [q for q in Faux.etat["demandes"] if "instruct" in q]
        self.assertEqual([q["instruct"] for q in neuves], [cv.VOIX_MODELES["lapine"]["instruct"]])

    def test_modele_absent_ou_licence(self):
        for k, v in (("installe", False), ("licence", "not_accepted")):
            with self.subTest(k):
                Faux.etat.update(installe=True, licence="accepted")
                Faux.etat[k] = v
                self.assertEqual(cv.main([], self.tmp.name), 1)
                self.assertEqual(Faux.etat["demandes"], [])

    def test_studio_ferme(self):
        u, cv.URL = cv.URL, "http://127.0.0.1:9"
        try:
            self.assertEqual(cv.main([], self.tmp.name), 1)
        finally:
            cv.URL = u


if __name__ == "__main__":
    unittest.main()
