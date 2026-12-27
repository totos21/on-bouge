// Toutes les phrases dites dans le jeu, avec le personnage qui les dit.
// C'est aussi la liste que « Créer les voix.bat » envoie à Google pour enregistrer les vraies voix.
// ⚠️ Ce qui suit le signe = doit rester du JSON strict (guillemets doubles, pas de virgule finale).
// « who » : chiot = Pistache, ourson = Caramel, lapine = Lila ; une liste = l'un des trois au hasard.
// Aucun prénom, et des phrases qui conviennent à une fille comme à un garçon.
export const PHRASES = {
  "speakers": {
    "chiot": {
      "name": "Pistache", "voice": "Fenrir", "pitch": 1.3, "rate": 1.0,
      "style": "Pistache, un petit chien coach sportif débordant d'énergie. Il parle à un enfant de 4 ans pour le pousser à se dépenser à fond, comme un supporter enthousiaste au bord du terrain : rythmé, joyeux, voix qui sourit, très expressif, jamais crié, jamais méchant."
    },
    "ourson": {
      "name": "Caramel", "voice": "Achird", "pitch": 0.8, "rate": 0.92,
      "style": "Caramel, un gros ourson gourmand, tendre et rigolo. Voix chaleureuse et ronde, un peu grave, pleine d'admiration ; il encourage un enfant de 4 ans avec beaucoup de gentillesse et de bonne humeur, en riant un peu."
    },
    "lapine": {
      "name": "Lila", "voice": "Leda", "pitch": 1.5, "rate": 1.0,
      "style": "Lila, une petite lapine pétillante et malicieuse. Voix claire, aiguë, enjouée, avec des rires dans la voix ; elle s'émerveille de tout et pousse un enfant de 4 ans à bouger encore plus, en l'applaudissant."
    }
  },
  "lines": {
    "map_where": { "who": "chiot", "lines": ["Où veux-tu aller ? Pose ta main sur une image !"] },
    "go_costume": { "who": "chiot", "lines": ["C'est parti pour la cabane aux déguisements !"] },
    "go_bubbles": { "who": "chiot", "lines": ["C'est parti pour la rivière aux bulles !"] },
    "go_orchard": { "who": "chiot", "lines": ["C'est parti pour le verger magique !"] },
    "go_statue": { "who": "chiot", "lines": ["C'est parti pour la fête de la forêt !"] },
    "go_skate": { "who": "chiot", "lines": ["C'est parti pour la descente en skate !"] },
    "go_balls": { "who": "chiot", "lines": ["C'est parti pour les ballons rigolos !"] },
    "go_pets": { "who": "lapine", "lines": ["Viens vite, les bébés animaux t'attendent !"] },
    "reward": { "who": ["chiot", "ourson", "lapine"], "lines": ["Bravo ! Tu as gagné un autocollant !"] },

    "absent": { "who": ["chiot", "ourson", "lapine"], "lines": ["Viens devant la caméra !", "Hé, où es-tu ? Reviens jouer !"] },
    "half": { "who": ["chiot", "ourson", "lapine"], "lines": ["Déjà la moitié ! Continue, tu es incroyable !", "On est à la moitié ! Tu te débrouilles super bien !"] },
    "last10": { "who": "chiot", "lines": ["Dernier effort ! Donne tout !", "Encore un tout petit peu ! Vas-y, à fond !"] },
    "hype_chiot": { "who": "chiot", "lines": ["Allez, plus vite !", "Allez, allez, allez !", "Quel talent !", "Encore plus fort !", "On ne lâche rien !", "Montre-moi tes muscles !"] },
    "hype_ourson": { "who": "ourson", "lines": ["Waouh, moi je suis tout essoufflé, mais toi, quelle force !", "Tu as la force d'un grand ours !", "Continue comme ça, tu es formidable !", "Quelle énergie ! J'adore !"] },
    "hype_lapine": { "who": "lapine", "lines": ["Plus haut, plus haut !", "Tu es super rapide !", "Waouh, quelle énergie !", "Tu bouges trop bien !"] },
    "nudge_chiot": { "who": "chiot", "lines": ["Allez, on bouge ! Je veux voir tes bras !", "Hop hop hop, réveille tes jambes !"] },
    "nudge_ourson": { "who": "ourson", "lines": ["Oh, tu fais une petite sieste ? Allez, on bouge !"] },
    "nudge_lapine": { "who": "lapine", "lines": ["Remue-toi comme un petit lapin !", "Allez, bouge tes bras très fort !"] },

    "costume_explorer": { "who": "lapine", "lines": ["Oh ! Un chapeau d'aventure ! En route pour la jungle !"] },
    "costume_puppy": { "who": "chiot", "lines": ["Wouf wouf ! Tu es un petit chiot, comme moi !"] },
    "costume_crown": { "who": "lapine", "lines": ["Une couronne en or ! Fais coucou avec la main !"] },
    "costume_bunny": { "who": "lapine", "lines": ["De grandes oreilles, comme moi ! Fais des petits sauts !"] },
    "costume_clown": { "who": "chiot", "lines": ["Un nez de clown ! Fais une grosse grimace !"] },
    "costume_star": { "who": "lapine", "lines": ["Des lunettes de star ! Agite les bras très fort pour faire des étoiles !"] },
    "costume_end": { "who": "lapine", "lines": ["C'était trop rigolo ! Bravo !"] },

    "bubbles_intro": { "who": "lapine", "lines": ["Éclate les bulles avec tes mains, tes pieds, ou même ta tête !"] },
    "bubbles_gold": { "who": "lapine", "lines": ["Une bulle magique !"] },
    "bubbles_foot": { "who": "chiot", "lines": ["Avec le pied ! Bravo !"] },
    "bubbles_head": { "who": "lapine", "lines": ["Avec la tête ! Trop fort !"] },
    "bubbles_enc": { "who": ["chiot", "lapine"], "lines": ["Bravo !", "Encore une !", "Essaie avec les pieds !", "Et avec la tête ?", "Super !", "Pop pop pop !"] },
    "bubbles_end": { "who": "lapine", "lines": ["Toutes les bulles sont éclatées ! Bravo !"] },

    "orchard_intro": { "who": "ourson", "lines": ["Coupe les fruits en bougeant tes bras très vite ! Mais attention à la vieille chaussette !"] },
    "orchard_combo": { "who": "chiot", "lines": ["Génial !"] },
    "orchard_enc": { "who": ["ourson", "chiot"], "lines": ["Miam !", "Trop fort !", "Coupe, coupe !", "Bravo !", "Quel jus !"] },
    "orchard_sock": { "who": "ourson", "lines": ["Beurk ! Une vieille chaussette !"] },
    "orchard_end": { "who": "ourson", "lines": ["Quel bon jus de fruits ! Bravo !"] },

    "statue_intro": { "who": "lapine", "lines": ["Quand la musique joue, tu danses ! Quand elle s'arrête, tu fais la statue !"] },
    "statue_dance": { "who": "chiot", "lines": ["Danse !"] },
    "statue_again": { "who": "chiot", "lines": ["La musique revient ! Danse !"] },
    "statue_dancing": { "who": ["chiot", "lapine"], "lines": ["Danse, danse !", "Bouge tes bras !", "Saute, saute !", "Tourne sur toi-même !", "Fais la fête !"] },
    "statue_freeze": { "who": "lapine", "lines": ["Statue !"] },
    "statue_caught": { "who": "lapine", "lines": ["Hi hi ! Je t'ai vu bouger !"] },
    "statue_held": { "who": "lapine", "lines": ["Bravo ! Quelle belle statue !", "Waouh, tu ne bouges plus du tout !", "Superbe statue !"] },
    "statue_end": { "who": "lapine", "lines": ["Quelle belle fête ! Bravo !"] },

    "skate_intro": { "who": "chiot", "lines": ["En route ! Va à gauche et à droite pour attraper les étoiles. Saute par-dessus les troncs, et baisse-toi sous les guirlandes !"] },
    "skate_jump": { "who": "chiot", "lines": ["Saute !"] },
    "skate_duck": { "who": "chiot", "lines": ["Baisse-toi !"] },
    "skate_enc": { "who": "chiot", "lines": ["Plein d'étoiles !", "Bravo !", "Trop fort !"] },
    "skate_log": { "who": "chiot", "lines": ["Super saut !", "Hop ! Bravo !"] },
    "skate_arch": { "who": "chiot", "lines": ["Super, tout en bas !", "Bravo, en plein dessous !"] },
    "skate_crash": { "who": "chiot", "lines": ["Oups ! Pas grave, on continue !", "Oh là là ! Allez, on repart !"] },
    "skate_end": { "who": "chiot", "lines": ["Quelle belle balade en skate ! Bravo !"] },

    "balls_intro": { "who": "chiot", "lines": ["Voilà les ballons ! Tape dedans avec tes mains ou tes pieds, et vise les cibles !"] },
    "balls_foot_cue": { "who": "chiot", "lines": ["Celui-là, avec le pied !"] },
    "balls_foot": { "who": "chiot", "lines": ["Quel tir du pied !", "But !"] },
    "balls_gold": { "who": "chiot", "lines": ["En plein dans l'étoile !", "L'étoile ! Bien visé !"] },
    "balls_rainbow": { "who": "ourson", "lines": ["Waouh ! Le ballon arc-en-ciel touche toutes les cibles !"] },
    "balls_enc": { "who": ["chiot", "ourson"], "lines": ["En plein dans le mille !", "Bien joué !", "Encore un !", "Tape fort !"] },
    "balls_end": { "who": "chiot", "lines": ["Quel talent au ballon ! Bravo !"] },

    "pets_intro": { "who": "lapine", "lines": ["Chut... Les bébés animaux arrivent ! Caresse-les tout doucement avec ta main."] },
    "pets_choix": { "who": "lapine", "lines": ["Où veux-tu aller ? En Europe, ou au safari ? Pose ta main sur une image !"] },
    "pets_safari": { "who": "ourson", "lines": ["En route pour le safari ! Les bébés animaux de la savane arrivent !"] },
    "pets_elephanteau": { "who": "ourson", "lines": ["Oh, un bébé éléphant ! Regarde sa petite trompe !"] },
    "pets_girafon": { "who": "lapine", "lines": ["Une bébé girafe ! Quel grand cou !"] },
    "pets_zebreau": { "who": "ourson", "lines": ["Un bébé zèbre, avec plein de rayures !"] },
    "pets_hippo": { "who": "lapine", "lines": ["Un bébé hippopotame ! Il est tout rond !"] },
    "pets_rhino": { "who": "ourson", "lines": ["Un bébé rhinocéros, avec une toute petite corne !"] },
    "pets_suricate": { "who": "lapine", "lines": ["Un petit suricate ! Il se tient debout !"] },
    "pets_singe": { "who": "ourson", "lines": ["Un petit singe ! Ouh ouh, bonjour !"] },
    "pets_guepard": { "who": "lapine", "lines": ["Un bébé guépard ! Il est tout ébouriffé !"] },
    "pets_autruchon": { "who": "ourson", "lines": ["Un bébé autruche ! Quelles grandes pattes !"] },
    "pets_herisson": { "who": "lapine", "lines": ["Un petit hérisson ! Doucement, ça chatouille !"] },
    "pets_boue": { "who": "ourson", "lines": ["Il adore la boue, ça le protège du soleil ! Étale-la avec ta main !", "Splatch ! Frotte-le avec de la boue !"] },
    "pets_boueux": { "who": ["lapine", "ourson"], "lines": ["Il est plein de boue, il adore ça !", "Splatch ! Quel bon bain de boue !"] },
    "pets_douche": { "who": "lapine", "lines": ["Il a chaud ! Mets ta main au-dessus de lui, l'eau va couler !", "Il est plein de poussière ! Lève ta main pour faire la douche !"] },
    "pets_mouches": { "who": "ourson", "lines": ["Bzz ! Des mouches l'embêtent ! Chasse-les avec tes mains !", "Aide-le ! Fais partir les mouches !"] },
    "pets_mouches_ok": { "who": ["lapine", "ourson"], "lines": ["Plus une seule mouche ! Merci !", "Ouf ! Il est tranquille maintenant !"] },
    "pets_chaton": { "who": "lapine", "lines": ["Oh, un petit chaton !"] },
    "pets_chiot": { "who": "lapine", "lines": ["Regarde, un bébé chien !"] },
    "pets_lapin": { "who": "lapine", "lines": ["Un petit lapin, comme moi !"] },
    "pets_renardeau": { "who": "ourson", "lines": ["Oh, un bébé renard ! Il est tout doux."] },
    "pets_panda": { "who": "ourson", "lines": ["Un bébé panda ! Quelle belle fourrure !"] },
    "pets_poussin": { "who": "ourson", "lines": ["Un petit poussin tout jaune !"] },
    "pets_ourson": { "who": "ourson", "lines": ["Un petit ourson, comme moi !"] },
    "pets_lionceau": { "who": "ourson", "lines": ["Oh, un bébé lion ! Il est tout gentil."] },
    "pets_faon": { "who": "lapine", "lines": ["Un bébé biche, avec des petites taches blanches !"] },
    "pets_agneau": { "who": "lapine", "lines": ["Un petit agneau tout frisé !"] },
    "pets_porcelet": { "who": "ourson", "lines": ["Un petit cochon tout rose !"] },
    "pets_ecureuil": { "who": "lapine", "lines": ["Un écureuil ! Regarde sa grande queue !"] },
    "pets_caneton": { "who": "ourson", "lines": ["Coin coin ! Un bébé canard !"] },
    "pets_manchot": { "who": "lapine", "lines": ["Un bébé manchot ! Il vient de la banquise !"] },
    "pets_manger": { "who": "lapine", "lines": ["Il a faim ! Attrape son repas et donne-le-lui !", "Miam ! Apporte-lui son repas avec ta main."] },
    "pets_bain": { "who": "ourson", "lines": ["Il est plein de boue ! Frotte-le avec l'éponge !", "Oh, il est tout sale ! On lui donne un bain ?"] },
    "pets_balle": { "who": "lapine", "lines": ["Il veut jouer ! Pousse la balle, il te la rapporte !", "Pousse la balle, avec ta main ou ton pied !"] },
    "pets_encore": { "who": ["lapine", "ourson"], "lines": ["Il te la rapporte ! Encore une fois !", "Bien joué ! Pousse encore !"] },
    "pets_miam": { "who": ["lapine", "ourson"], "lines": ["Il s'est régalé !", "Miam miam ! C'était bon !"] },
    "pets_propre": { "who": ["lapine", "ourson"], "lines": ["Il est tout propre ! Il brille !", "Comme il sent bon !"] },
    "pets_photo": { "who": "lapine", "lines": ["Tout le monde se rassemble pour la photo ! Fais un grand sourire !"] },
    "pets_call": { "who": "lapine", "lines": ["Pose ta main sur lui, il adore les caresses !", "Il t'attend ! Fais-lui une petite caresse."] },
    "pets_happy": { "who": ["lapine", "ourson"], "lines": ["Il est trop content !", "Oh, il t'aime beaucoup !", "Quelle douceur !"] },
    "pets_flee": { "who": "lapine", "lines": ["Hi hi ! Ton saut l'a surpris ! Un autre arrive !", "Oh ! Il est parti se cacher !"] },
    "pets_end": { "who": "lapine", "lines": ["Les animaux ont adoré tes câlins ! Bravo !"] }
  }
};
