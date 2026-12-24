# Apogée

40 jeux sur l'espace, en français et en anglais (*Apogee*), dans un décor d'affiche rétro des années 60.

## L'aventure

| Jeu | Principe |
| --- | --- |
| **Le grand voyage** | 128 astres à découvrir en répondant à trois questions, de la station spatiale au trou noir TON 618. |
| **L'expédition** | Trois cœurs, huit escales, un monstre au bout. La route, l'équipement et les événements changent à chaque départ. |
| **Le hangar** | Une fusée à construire pièce par pièce. Plus elle est puissante, plus elle ouvre de régions de l'Univers. |
| **Base Mars** | Une colonie qui produit des éclats toutes les heures, même site fermé. |
| **Relier les étoiles** | Les 88 constellations à dessiner sur leurs vraies étoiles, chacune avec sa légende. |

## Les autres jeux

- **Reconnaître** : Astre mystère, Gros plan, Derrière le hublot, Cinq indices, Sonar, Quelle constellation ?, L'intrus, Les paires
- **Histoire** : Vrai ou fou, La frise, Qui suis-je ?, En quelle année ?, Ombres de légende, Avant ou après
- **Arcade** : Fusion, Comète, Champ de débris, Étage par étage, Mot secret, Bouclier
- **Adresse** : Atterrissage en douceur, Pluie de cailloux, Coup de fronde, Amarrage, Au ras du gouffre, Allô Houston, Étoiles filantes
- **Grandeurs** : Plus grand que nature, Tout ranger, À la louche, La balance, On arrive quand ?, Bataille cosmique, Course au fantôme, Vertige

Dix-huit jeux ont un défi du jour, identique pour tout le monde.

## Et aussi

- Un **album** de 128 vignettes, avec une version dorée de chacune et les chances affichées
- Un **équipage** de pionniers qui sont vraiment allés dans l'espace, chacun avec un petit pouvoir
- Des **sondes** à envoyer pour quelques minutes ou une nuit
- Un **monstre de la semaine** à vaincre en jouant, plus coriace à chaque fois
- Des **médailles** pour chaque jeu, des rangs, des succès, des missions, une roue gratuite par jour et quatre saisons
- Un **carnet** qui garde les fiches des astres trouvés
- Une **boutique** payée en éclats gagnés en jouant. Aucun paiement réel
- Des musiques, des ambiances et des bruitages entièrement synthétisés par le navigateur

## Vie privée

Pas de compte, pas de serveur, pas de publicité ni de mesure d'audience. La progression reste dans le navigateur (`localStorage`) et peut s'enregistrer dans un fichier. Seule la police vient de l'extérieur (Google Fonts).

## Lancer le projet

Il faut Node.js 20 ou plus récent.

```bash
npm install
npm run dev      # http://localhost:5185
npm run build    # vérifie les types et construit le site dans dist/
npm run data     # régénère les étoiles et les constellations
```

Le workflow `.github/workflows/deploy.yml` publie le site sur GitHub Pages à chaque envoi sur `main`.

## Sources

- Étoiles et tracés des constellations : [d3-celestial](https://github.com/ofrohn/d3-celestial), licence BSD 3-Clause (texte dans `LICENSE`), d'après le catalogue Hipparcos
- Tailles, distances et températures : valeurs arrondies. Certaines sont des estimations que les astronomes révisent encore, comme la masse de TON 618
- Dessins, musiques et textes : réalisés pour ce projet

Projet de fan, sans lien avec la NASA, l'ESA ou une autre agence spatiale.

Le code est sous licence MIT (voir `LICENSE`).
