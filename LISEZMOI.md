# Orchestre gestuel

**Binôme :** MARCOLE Mattéo et POCACHARD Ianis.

## Lancement

Depuis le dossier du projet, lancer `npx serve .`, puis ouvrir
<http://localhost:3000>. Cliquer sur **Activer la caméra** et autoriser son accès.
Une webcam, un navigateur récent et une connexion Internet (chargement de MediaPipe)
sont nécessaires. Aucune dépendance à installer.

## Gestes reconnus

- Pincer le pouce et l’index pour jouer ; relâcher ou sortir la main du champ pour arrêter.
- Monter la main pour une note plus aiguë, la descendre pour une note plus grave.
- Les deux mains peuvent jouer simultanément : triangle à gauche, sinus à droite.

## Principaux choix

- **Pincement :** distance pouce–index divisée par la distance poignet–base du majeur,
  avec correction du rapport largeur/hauteur de l’image. Déclenchement sous **0,25**,
  maintien sous **0,35** (hystérésis). Pour éviter de reconnaître un poing fermé,
  au moins un doigt hors pouce doit avoir son extrémité à plus de **1,1 fois**
  la distance entre son articulation intermédiaire et le poignet.
- **Lissage :** hystérésis du pincement et des notes, sans moyenne temporelle des positions.
  Une note reste active dans sa bande élargie de **0,02** de chaque côté (hauteur normalisée).
  Le volume monte en **25 ms** et descend en **75 ms** pour atténuer les clics.
- **Gamme et hauteur :** do majeur réparti en
  **8 bandes verticales égales**, du grave en bas à l’aigu en haut. La position retenue
  est la moyenne des coordonnées verticales du poignet et de la base du majeur.
  Main droite : **261,63 à 523,25 Hz** ; main gauche : une octave plus bas (fréquences divisées par deux).
- **Identification :** MediaPipe Hand Landmarker détecte au maximum deux mains.
  Ses étiquettes `Left` et `Right` attribuent les instruments, avec un état indépendant
  par main. 
