# On bouge !

![Écran de démarrage de On bouge !](captures/demarrage.jpg)

**Des jeux où ton corps est la manette.** Une webcam suffit : pas de manette, pas de capteur, rien à installer pour essayer.

### [▶ Jouer en ligne : on-bouge.pages.dev](https://on-bouge.pages.dev)

Il faut un ordinateur avec une webcam et un navigateur récent (Edge ou Chrome). Placez-vous à 2 ou 3 mètres, en entier dans l'image.

- **17 jeux** : 7 pour les Petits, 10 pour les Grands
- **Vie privée** : l'image de la caméra est analysée dans le navigateur, elle n'est jamais envoyée sur Internet
- **En français**, avec des personnages qui parlent, des musiques et une foule qui encourage
- **Sans compte, sans publicité**

## Deux portes

![Le choix entre Petits et Grands](captures/accueil.jpg)

On choisit en gardant la main sur une porte, ou d'un clic. La roue ⚙️ permet de changer la caméra et le volume.

## Les Petits : La grande aventure

Pensée pour les enfants à partir de 4 ans. On ne perd jamais : chaque partie se termine par trois étoiles et un autocollant sur la carte. Pistache le chiot, Caramel l'ourson et Lila la lapine encouragent tout au long du jeu.

![La carte de la grande aventure](captures/carte.jpg)

Sur ces captures, une silhouette remplace l'image de la webcam : en vrai, l'enfant se voit à l'écran.

| | |
|---|---|
| ![La cabane aux déguisements](captures/deguisements.jpg) | ![La rivière aux bulles](captures/bulles.jpg) |
| **La cabane aux déguisements**<br>Chapeaux, oreilles et nez rigolos suivent la tête. Agiter les bras fait des étoiles. | **La rivière aux bulles**<br>Des bulles arrivent de partout : on les éclate avec les mains, les pieds ou la tête. |
| ![Le verger magique](captures/verger.jpg) | ![La fête de la forêt](captures/fete.jpg) |
| **Le verger magique**<br>On tranche les fruits d'un grand geste du bras. Attention à la vieille chaussette : beurk ! | **La fête de la forêt**<br>On danse avec la musique, et on fait la statue quand elle s'arrête. |
| ![La descente en skate](captures/skate.jpg) | ![Les ballons rigolos](captures/ballons.jpg) |
| **La descente en skate**<br>Un pas de côté pour changer de voie, un saut pour les troncs, on se baisse sous les guirlandes. | **Les ballons rigolos**<br>On renvoie les ballons vers les cibles, avec les mains ou les pieds. |
| ![Les bébés animaux d'Europe](captures/animaux.jpg) | ![Les bébés animaux du safari](captures/safari.jpg) |
| **Les bébés animaux**<br>L'enfant choisit son monde en posant la main sur une image. En Europe, douze bébés animaux (chaton, faon, hérisson…) veulent un câlin, à manger, un bain ou jouer à la balle. À la fin, tout le monde pose pour la photo de famille. | **Le safari**<br>Dix bébés animaux de la savane (éléphanteau, girafon, zébreau, suricate…) avec leurs propres envies : un bain de boue, une douche, des mouches à chasser. Un invité surprise passe à chaque partie. |

## Les Grands : la salle d'arcade

Des jeux en 3D pour les ados et les adultes. La difficulté monte, on peut perdre, et chaque joueur garde ses records.

![La salle d'arcade](captures/salle-arcade.jpg)

| | |
|---|---|
| ![Boxe](captures/boxe.jpg) | ![Bowling](captures/bowling.jpg) |
| **Boxe**<br>On se défoule : rafales de directs, crochets et uppercuts, garde, esquives, jauge de rage et compte au tapis. | **Bowling**<br>Un pas pour se placer, le bras en arrière, et on lance. Finir le geste sur le côté donne de l'effet. |
| ![Fitness](captures/fitness.jpg) | ![Course](captures/course.jpg) |
| **Fitness**<br>Squats, jumping jacks, montées de genoux et boxe : on imite le coach. | **Course**<br>Les deux mains sur un volant imaginaire, six circuits (France, Suisse, Égypte, Japon, États-Unis, Brésil) avec côtes, descentes et tremplins. |
| ![Avion](captures/avion.jpg) | ![Tir sur rails](captures/tir.jpg) |
| **Avion**<br>L'avion suit les mains : à gauche, à droite, en haut, en bas. On traverse les anneaux au-dessus des îles. | **Tir sur rails**<br>On vise bras tendu des robots et des drones, et on s'accroupit pour se mettre à l'abri. |
| ![Épées de lumière](captures/epees.jpg) | ![Athlétisme](captures/athletisme.jpg) |
| **Épées de lumière**<br>Une épée par main pour renvoyer les tirs et trancher les drones. | **Athlétisme**<br>On court sur place et on saute les haies : quatre courses contre cinq coureurs. |
| ![Descente à ski](captures/ski.jpg) | ![Équitation](captures/equitation.jpg) |
| **Descente à ski**<br>On se penche pour prendre les étoiles, on saute les troncs, on lève les bras sur les tremplins. Cinq pistes : France, Japon sous la neige, Canada au coucher du soleil, Norvège sous les aurores boréales et Chili. | **Équitation**<br>En selle ! On secoue les rênes pour galoper, on écarte les mains pour freiner, on les lève pour sauter. Cinq chevaux et cinq parcours : Normandie, Camargue, Québec, Alpes et Far West. |

## Lancer le jeu sur son PC

Sous Windows, avec [Python 3](https://www.python.org) installé :

1. Téléchargez le projet (bouton **Code**, puis **Download ZIP**) et décompressez-le.
2. Double-cliquez sur **`Lancer le jeu.bat`** et laissez la fenêtre noire ouverte.
3. Autorisez la caméra, puis cliquez sur **Jouer**.

Sur un autre système :

```
python3 serveur.py
```

Le jeu s'ouvre sur `http://localhost:8642`. Une connexion Internet est nécessaire au lancement, pour charger la détection du corps et le moteur 3D.

**Pas de webcam ?** On peut essayer au clavier et à la souris. Toutes les commandes, les réglages et les conseils d'installation sont dans [LISEZMOI.md](LISEZMOI.md).

## Un vrai bouton de tir (facultatif)

Un petit boîtier M5Stack Atom Lite peut servir de gâchette sans fil pour le tir sur rails. Le programme est dans [`bouton-tir`](bouton-tir/bouton-tir.ino), et le mode d'emploi dans [LISEZMOI.md](LISEZMOI.md#le-bouton-de-tir-m5stack-atom-lite).

## Comment ça marche

Du JavaScript simple, sans étape de compilation : `index.html` charge directement les fichiers.

| Dossier | Contenu |
|---|---|
| `js/pose.js`, `js/pose-worker.js` | la caméra et la détection du corps (dans un fil séparé) |
| `js/scenes`, `js/kids` | les menus et les jeux des Petits |
| `js/teens` | la salle d'arcade et les jeux des Grands |
| `js/tunes.js`, `sons` | les musiques et les bruits de foule, créés par programme |
| `assets3d` | les personnages et les matières |
| `tests` | les tests et un joueur simulé |

Lancer les tests (avec Node.js) :

```
node --test tests/*.mjs
```

## Crédits

- Détection du corps : [MediaPipe](https://ai.google.dev/edge/mediapipe) de Google
- Moteur 3D : [Three.js](https://threejs.org)
- Personnages : [MakeHuman](https://static.makehumancommunity.org) (CC0)
- Matières photographiées : [Poly Haven](https://polyhaven.com) (CC0)
- Voix des personnages, créées par intelligence artificielle : [OmniVoice](https://huggingface.co/k2-fsa/OmniVoice), de Han Zhu et ses coauteurs, avec un codage du son de Boson AI et Meta (usage non commercial)

## Licence

Le code est sous [licence MIT](LICENSE) : vous pouvez le réutiliser et le modifier, en gardant la mention de l'auteur. Les personnages MakeHuman et les matières Poly Haven restent sous CC0. Les voix enregistrées des personnages ne sont pas dans ce dépôt et ne sont pas couvertes par la licence MIT : elles s'entendent sur le site, ou se créent sur votre PC (voir [LISEZMOI.md](LISEZMOI.md)).
