# On bouge !

Des jeux où l'on bouge devant une webcam. À l'ouverture, on choisit une porte :

- **Petits** : La grande aventure, pensée pour un enfant de 4 ans.
- **Grands** : une salle d'arcade en 3D semi-réaliste, pensée pour des ados.

Tout tourne sur le PC : aucune image de la caméra n'est envoyée sur Internet.

## Lancer le jeu

1. Double-cliquez sur **`Lancer le jeu.bat`**. Une fenêtre noire s'ouvre (laissez-la ouverte), puis le navigateur.
2. La première fois, **autorisez la caméra** quand le navigateur le demande.
3. Cliquez sur **Jouer**. Le jeu passe en plein écran.
4. Posez la main sur la porte **Petits** ou **Grands**, ou cliquez dessus.

Il faut une connexion Internet au lancement : la détection du corps (MediaPipe, de Google) et le moteur 3D (Three.js) se téléchargent depuis Internet.

## Régler la caméra et le volume

Le jeu prend la caméra par défaut. Pour en changer, cliquez sur la roue ⚙️ en haut à droite de l'écran Petits / Grands : on y choisit la caméra (avec aperçu), le volume, et on peut couper la voix des personnages. Le jeu retient la caméra choisie pour les fois suivantes. En pleine partie, la touche **C** passe à la caméra suivante. Si la caméra est débranchée, le jeu reprend tout seul celle par défaut.

## Les voix des personnages

Pistache (le chiot, un vrai coach), Caramel (l'ourson tout doux) et Lila (la lapine pétillante) ont chacun leur voix. Pendant les jeux, ils encouragent l'enfant à se donner à fond. Ils parlent régulièrement, le relancent s'il ne bouge plus, l'applaudissent à la moitié du parcours et au dernier effort.

Les voix sont créées une seule fois avec **VoiceStudio**, directement sur le PC : sans clé, sans quota, et le texte des phrases ne part pas sur Internet.

1. Une seule fois : dans VoiceStudio, installez le modèle « VoiceStudio TTS (k2-fsa/OmniVoice) », environ 3 Go. Sa licence interdit l'usage commercial.
2. Ouvrez VoiceStudio, puis double-cliquez sur **Créer les voix.bat**.
3. Laissez tourner, puis rechargez le jeu (F5).

On peut arrêter et relancer quand on veut : seules les phrases qui manquent sont créées. Chaque phrase est réécoutée automatiquement et refaite si elle n'est pas claire. Une phrase qui manque est dite par la voix de l'ordinateur.

Une voix ne plaît pas ? `python creer_voix_studio.py --autre-voix lapine` (ou `chiot`, `ourson`) en fabrique une autre et refait toutes ses phrases. Ajoutez `--essai` pour n'en écouter que deux. Les phrases se règlent dans `js/phrases.js`.

L'ancienne méthode avec Google (Gemini) reste possible : `python creer_voix.py`.

## Musiques et encouragements

Chaque jeu des Petits a sa musique, écrite dans `js/tunes.js` (`bpm` règle la vitesse, `vol` le volume). Chez les Grands, une foule réagit : elle acclame les beaux coups, tape dans les mains pour relancer, applaudit même après une défaite. Ses bruits sont dans le dossier `sons`, et leur volume dans `js/teens/crowd.js`.

## Installation conseillée

- PC branché sur la télé, webcam posée sous ou sur la télé.
- L'enfant se tient à 2 ou 3 m, **en entier dans l'image** (les pieds comptent pour les bulles).
- Une pièce bien éclairée, sans lumière forte derrière l'enfant.

## Commandes pour le parent

| Touche / action | Effet |
|---|---|
| Garder la main sur une image 1,5 s | choisir (l'enfant le fait seul) |
| Clic souris | choisir directement |
| Échap | remonter d'un cran : jeu, puis menu, puis choix Petits / Grands |
| 🏠 ou 🕹️ (en haut à gauche d'un jeu) | retour au menu |
| 🚪 (sur la carte) | retour au choix Petits / Grands |
| Espace ou clic (skate) | faire sauter le chiot si la détection n'y arrive pas |
| Espace (bébés animaux) | faire partir l'animal, comme un saut |
| ⚙️ (en haut à droite des menus) | changer la caméra (avec aperçu), le volume ou la voix |
| Touche **C** (n'importe quand) | passer à la caméra suivante ; son nom s'affiche en bas de l'écran |

## Les jeux des Petits

1. **La cabane aux déguisements** : des chapeaux, des oreilles et des nez suivent sa tête. Agiter les bras fait des étoiles.
2. **La rivière aux bulles** : des bulles arrivent de partout (des côtés, du haut, du bas et du fond de l’écran) ; on les éclate avec les mains, les pieds ou la tête.
3. **Le verger magique** : trancher les fruits en balayant les bras. La chaussette fait « Beurk ! » sans faire perdre de points.
4. **La fête de la forêt** : danser avec la musique, faire la statue quand elle s'arrête.
5. **La descente en skate** : Pistache roule sur un chemin. L'enfant fait un pas à gauche ou à droite pour changer de voie et attraper les étoiles, saute pour passer les troncs et se baisse sous les guirlandes. En cas de chute, c'est juste « Oups ! » et on repart.
6. **Les ballons rigolos** : l'enfant se voit à l'écran, des ballons lui arrivent dessus. Il tape dedans avec les mains, ou les pieds pour ceux du bas, et ils repartent vers les cibles. Les étoiles dorées rapportent plus, le ballon arc-en-ciel touche toutes les cibles.
7. **Les bébés animaux** : l'enfant choisit d'abord un monde en gardant la main sur une des deux grandes images. S'il ne choisit pas, le jeu choisit au bout de 30 secondes.
   - **Europe** : chaton, chiot, lapin, renardeau, poussin, ourson, faon, agneau, porcelet, écureuil, caneton, hérisson.
   - **Safari** : éléphanteau, lionceau, girafon, zébreau, bébé hippopotame, bébé rhinocéros, suricate, petit singe, bébé guépard, autruchon.
   - Le panda ou le manchot passe une fois par partie, en invité surprise, dans les deux mondes.

   Une bulle avec une image montre ce que veut l'animal, et une main montre le geste :
   - **un câlin** (les deux mondes) : le caresser en bougeant doucement la main sur lui ;
   - **à manger** (les deux mondes) : attraper la nourriture avec la main et la porter à sa bouche ;
   - **un bain** (Europe) : frotter la boue avec les mains, la mousse apparaît, puis il s'ébroue ;
   - **jouer** (Europe) : lui renvoyer la balle ;
   - **un bain de boue** (safari) : étaler la boue sur l'éléphanteau, l'hippopotame ou le rhinocéros ;
   - **une douche** (safari) : tenir la main au-dessus de l'animal, l'eau coule et enlève la poussière ;
   - **les mouches** (safari) : approcher la main des mouches pour les faire partir.

   Si l'enfant ne trouve pas, le jeu l'aide tout seul. S'il saute, l'animal s'enfuit et un autre vient. À la fin (environ 2 minutes), les animaux se rassemblent autour de l'enfant pour la photo de famille. Cette photo s'affiche quelques secondes et n'est jamais enregistrée.

On ne perd jamais : chaque partie se termine par 3 étoiles et un autocollant sur la carte.

## Les jeux des Grands

On peut perdre, la difficulté monte, et chaque joueur a ses records. En bas de la salle d'arcade, **Ajouter** crée un joueur, et le bouton du milieu passe au joueur suivant.

| Jeu | Gestes |
|---|---|
| **Boxe** | Frapper librement des deux mains, aussi vite qu'on veut : directs, crochets, uppercuts, à la tête ou au ventre. L'adversaire couvre l'un ou l'autre ; insister finit par casser sa garde. Son visage garde les marques des coups (rougeurs, œil au beurre noir), sans sang. Son gant s'allume avant qu'il frappe : jaune, mains devant le visage ; rouge, se pencher ou s'accroupir. La jauge de rage pleine, il ne se défend plus pendant 6 secondes. Au tapis, frapper vite dans le vide pour se relever (trois chutes au plus). |
| **Bowling** | Un pas de côté pour se placer, bras en arrière, puis lancer vers l'avant. Finir le geste sur le côté donne de l'effet. |
| **Fitness** | Imiter le coach : squats, jumping jacks, montées de genoux, boxe. Reculer pour que les genoux soient visibles. |
| **Course** | Les deux mains sur un volant imaginaire. L'accélération est automatique, les flèches jaunes au sol donnent un turbo. Six circuits au choix : France (plat), Suisse (grande montée et ravin), Égypte (dunes et bosses), Japon (virages serrés), États-Unis (saut du canyon) et Brésil (plage et colline). On ralentit en montée, on accélère en descente, et les sauts rapportent des points. Il faut finir dans les 3 premiers. |
| **Avion** | L'avion suit les mains : les déplacer à gauche, à droite, en haut ou en bas, et il y va. Une seule main suffit. Le rond jaune montre où il va. Chaque anneau redonne du carburant ; rater un anneau n'est pas grave. |
| **Tir sur rails** | Viser avec le bras tendu, tirer d'un petit coup de poignet vers le haut, ou avec le bouton Bluetooth (voir plus bas). S'accroupir met à l'abri et recharge. |
| **Épées de lumière** | Une épée par main. Renvoyer les tirs vers les drones, trancher ceux qui foncent. |
| **Athlétisme** | Courir sur place : plus les pas sont rapides, plus on va vite. Sauter juste avant les haies (repère jaune au sol). Quatre courses contre cinq coureurs, il faut finir dans les 3 premiers du classement. Partir avant « Partez ! » fait perdre du temps. |
| **Descente à ski** | Se pencher pour tourner et prendre les étoiles. Sauter les troncs, s'accroupir sous les arches et pour foncer, lever les bras pendant les grands sauts. Quatre chutes et c'est fini. Cinq pistes au choix, chacune avec son record : France (large, pour commencer), Japon (il neige, portiques rouges), Canada (coucher du soleil, beaucoup de troncs), Norvège (de nuit, slaloms entre les lampadaires) et Chili (la plus rapide, grands sauts). |
| **Équitation** | Choisir un cheval (vitesse, saut et virages différents), puis un parcours : Normandie (facile), Camargue (rapide), Québec (virages), Alpes (montées et descentes) ou Far West (gros obstacles). Tenir des rênes imaginaires devant soi. Secouer les deux mains : le cheval accélère. Les écarter : il freine. Les déplacer à gauche ou à droite : il tourne. Les lever toutes les deux quand le rond devient vert : il saute. Deux tours contre quatre cavaliers, il faut finir dans les 3 premiers. |

Tous les jeux des Grands ont un décor semi-réaliste et de vrais personnages. L'affichage s'adapte à la carte graphique : version allégée sur une puce Intel, plus de détails et des ombres plus fines sur une carte NVIDIA. Pour qu'Edge utilise la carte NVIDIA : Paramètres Windows > Système > Écran > Graphismes > Microsoft Edge > Options > Performances élevées, puis redémarrer Edge.

Les personnages (`assets3d/gens`) viennent de MakeHuman et les matières photographiées (`assets3d/mat`) de Poly Haven, toutes deux libres de droits (CC0). Elles sont enregistrées sur le PC : rien n'est téléchargé pendant le jeu.

**Du monde autour ?** Le jeu suit une seule personne, celle qui est la plus grande, debout, de face et au centre de l'image, et ignore les autres. Dans la petite image de la caméra, des coins jaunes entourent le joueur suivi. Pour changer de joueur, revenez au menu : la nouvelle personne se place devant, ou lève la main.

Pendant le décompte, tenez-vous droit face à l'écran : le jeu mesure votre position de départ.

Sans caméra, on peut essayer au clavier et à la souris : flèches (se pencher, tourner, se baisser, se protéger), F et J (coups de poing), clic (tirer, lancer, frapper), Espace (tirer, sauter, un mouvement de fitness), ← et → l'une après l'autre (courir). À cheval : ↑ pour accélérer, ↓ pour freiner, Espace pour sauter.

**Un geste passe mal ou part tout seul ?** Les seuils sont regroupés au début de `js/teens/rig.js` (bloc `TUNE`) : par exemple `flick` pour le tir et `punchAngVel` pour les coups de poing, `runFull` pour la vitesse de course et `jumpOn` pour les sauts. Plus le nombre est petit, plus le geste est facile à déclencher.

## Le bouton de tir (M5Stack Atom Lite)

L'Atom Lite devient un bouton sans fil pour le tir sur rails : la caméra garde la visée et l'abri, le bouton tire.

**Installer le programme (une seule fois)**

1. Branchez l'Atom Lite au PC avec un câble USB-C qui transmet les données (certains câbles ne font que charger).
2. Ouvrez `bouton-tir/bouton-tir.ino` avec l'IDE Arduino.
3. Menu **Outils > Type de carte > M5Stack > M5Atom**, puis **Outils > Port** : celui qui apparaît quand on branche l'Atom.
4. Cliquez sur la flèche **Téléverser**. À la fin, le voyant clignote en bleu.

**Le connecter au PC (une seule fois)**

1. Windows : **Paramètres > Bluetooth et appareils > Ajouter un appareil > Bluetooth**.
2. Choisissez **Bouton On bouge**. Le voyant passe au vert. Ensuite, il se reconnecte tout seul.

**Jouer** : branchez l'Atom sur une petite batterie USB et lancez le tir sur rails. Un appui pendant les consignes passe au décompte : c'est un bon moyen de vérifier qu'il marche. En jeu, « Bouton actif » s'affiche au-dessus des munitions, et le coup de poignet ne tire plus. Il se réactive après 30 secondes sans appui, au cas où la batterie serait vide.

| Voyant | Sens |
|---|---|
| Bleu qui clignote | attend le PC |
| Vert | connecté |
| Éclair blanc | tir |
| Rouge | les PC connus sont oubliés |

**Ajouter un plus gros bouton (facultatif)** : un simple bouton poussoir entre **G32** et **GND**, sur la prise Grove. Sur un câble Grove M5Stack, c'est en général le fil blanc (G32) et le fil noir (GND) ; vérifiez avec les noms écrits sur l'Atom. Ne branchez rien sur le 5V. Les deux boutons marchent en même temps.

**Il ne se connecte plus ?** Supprimez « Bouton On bouge » dans les réglages Bluetooth de Windows. Débranchez l'Atom, gardez son bouton appuyé, rebranchez-le et tenez au moins 3 secondes, jusqu'au voyant rouge. Puis refaites la connexion.
