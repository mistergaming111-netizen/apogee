# Apogée

L'Univers réel, à explorer et à piloter dans le navigateur, en français et en anglais (*Apogee*). Une exploration en 3D, 17 vraies missions spatiales et 40 jeux.

## L'Univers en 3D

Un seul espace continu, de la surface d'un astéroïde au fond diffus cosmologique :

- Les planètes et leurs lunes à leur **position réelle** à la date choisie, avec leur inclinaison et leur rotation
- 7 436 étoiles du catalogue Hipparcos à leur vraie distance, et 43 166 galaxies du relevé 2MASS
- Des trous noirs calculés en suivant les rayons de lumière dans une métrique de Schwarzschild : Cygnus X-1, Gaia BH1, Sagittarius A*, TON 618
- 88 destinations avec leur fiche et leur photo, le temps qu'on peut accélérer, et une visite guidée à toutes les échelles

## Les missions

Huit lanceurs, 17 missions tirées de l'histoire spatiale : Spoutnik 1, Vostok 1, Hubble, Apollo 11, Voyager 1, Cassini-Huygens, Curiosity, James Webb… Il faut choisir une fusée capable de les emporter, piloter la montée, attendre la fenêtre de tir, allumer au bon endroit, puis se poser. Masses, poussées et vitesses sont celles des vrais engins, arrondies.

## Les autres jeux

- **L'aventure** : L'atlas, Directeur de vol, Centre spatial, Base Mars, Cartographie du ciel
- **Reconnaître** : Astre mystère, Gros plan, Fenêtre d'observation, Cinq indices, Sonar, Quelle constellation ?, L'intrus, Les paires
- **Histoire** : Vrai ou faux, La frise, Qui suis-je ?, En quelle année ?, Silhouettes, Avant ou après
- **Arcade** : Fusion, Comète, Champ de débris, Étage par étage, Mot secret, Bouclier
- **Adresse** : Atterrissage en douceur, Ceinture d'astéroïdes, Assistance gravitationnelle, Amarrage, Horizon des événements, Liaison radio, Étoiles filantes
- **Grandeurs** : Comparaison, Classement, Ordres de grandeur, Gravité de surface, Temps de trajet, Duel d'astres, Contre-la-montre, Échelle de l'Univers

Dix-huit jeux ont un défi du jour, identique pour tout le monde. S'y ajoutent un album de vignettes, un équipage de pionniers, des sondes, des médailles, des rangs, des succès et une boutique payée en éclats gagnés en jouant. Aucun paiement réel.

## Vie privée

Pas de compte, pas de serveur, pas de publicité ni de mesure d'audience. La progression reste dans le navigateur (`localStorage`) et peut s'enregistrer dans un fichier. La police vient de Google Fonts, les photos et les textures de Wikimedia Commons.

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

- **Photos** : NASA, ESA, ESO, STScI, collaboration EHT et contributeurs de Wikimedia Commons. L'auteur et la licence sont affichés sous chaque image
- **Textures des planètes** : Solar System Scope, CC BY 4.0
- **Ciel** : panorama de la Voie lactée ESO/S. Brunier, CC BY 4.0
- **Carte de la Voie lactée** : Nick Risinger, NASA
- **Étoiles** : catalogue Hipparcos, ESA
- **Galaxies** : 2MASS Redshift Survey
- **Orbites** : éléments képlériens approchés du JPL. **Rotations** : rapports de l'Union astronomique internationale
- **Constellations** : [d3-celestial](https://github.com/ofrohn/d3-celestial), licence BSD 3-Clause (texte dans `LICENSE`)
- **Images de `public/rendu/`** : calculées pour ce projet par `tools/rendu.ts`

Tailles, distances et températures sont arrondies. Certaines sont des estimations que les astronomes révisent encore, comme la masse de TON 618.

Site indépendant, sans lien avec la NASA, l'ESA ou une autre agence spatiale.
