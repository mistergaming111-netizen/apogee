# Apogée

L'Univers réel, à explorer et à piloter dans le navigateur, en français et en anglais (*Apogee*). Une exploration en 3D, 24 vraies missions spatiales et 41 jeux.

## L'Univers en 3D

Un seul espace continu, de la surface d'un astéroïde au fond diffus cosmologique :

- Les planètes et leurs lunes à leur **position réelle** à la date choisie, avec leur inclinaison et leur rotation
- 117 949 étoiles du catalogue Hipparcos à leur distance mesurée, et 43 166 galaxies du relevé 2MASS
- Des trous noirs calculés en suivant les rayons de lumière dans une métrique de Schwarzschild : Cygnus X-1, Gaia BH1, Sagittarius A*, TON 618
- 69 autres systèmes planétaires, de Proxima à Kepler-90 : 175 planètes sur leur orbite mesurée, ovale quand elle l’est, avec la zone habitable et une étoile double
- Les nébuleuses, les amas et les galaxies en **volume** : on tourne autour et on entre dedans. Leur aspect vu de la Terre vient de vraies photos, leur profondeur est une interprétation
- Une trentaine de vrais engins modélisés : la Station spatiale, Hubble, James Webb, Gaia, Juice, les Voyager, la Tesla de Starman… et ceux des missions que l'on a réussies
- Des comètes avec leurs queues, les anneaux des quatre géantes, de Chariklo, d'Hauméa et de Quaoar, une centaine de lunes, d'astéroïdes et de mondes glacés
- On peut **se poser** sur 71 mondes solides, marcher et sauter avec leur vraie gravité, dans un relief 3D calculé par la carte graphique. L'étoile, les planètes voisines et les lunes ont dans le ciel leur vraie taille ; Io, Encelade et Triton ont leurs panaches, et les engins posés sur la Lune, Mars, Vénus et Titan sont à l'échelle
- **427 endroits précis** sur 30 mondes, à leurs vraies coordonnées : sites d'Apollo, robots martiens, volcans d'Io, mers de Titan
- De près, une vingtaine de mondes passent sur les **mosaïques des sondes** : la Lune à 100 m par point, Mars, Mercure, Cérès, Vesta, Pluton, Charon, les lunes de Jupiter, de Saturne, Triton et la Terre. Autour des sites d'Apollo et des robots martiens, le détail descend à quelques mètres
- **Vénus sans ses nuages** : un bouton dissipe la brume et montre la surface relevée par le radar de Magellan
- Une **carte** de tout l'Univers pour s'y retrouver, mesurer une distance et partir n'importe où
- Un **comparateur** qui aligne plusieurs astres à la même échelle
- **31 visites guidées** racontées de lieu en lieu : la vie d'une étoile, le voyage de Voyager 2, les robots de Mars, où chercher la vie…
- **De vraies éclipses** : la Lune suit la théorie lunaire, son ombre passe sur la Terre à la bonne minute et au bon endroit, de 1999 à 2081.
- 926 destinations avec leur fiche, le vol libre et le temps qu'on peut accélérer

## Les missions

Un premier vol guidé explique la mise en orbite, geste par geste.

Huit lanceurs, 17 missions tirées de l'histoire spatiale : Spoutnik 1, Vostok 1, Hubble, Apollo 11, Voyager 1, Cassini-Huygens, Curiosity, James Webb… Il faut choisir une fusée capable de les emporter, piloter la montée, attendre la fenêtre de tir, allumer au bon endroit, puis se poser. Masses, poussées et vitesses sont celles des vrais engins, arrondies.

## Les autres jeux

- **L'aventure** : L'atlas, Directeur de vol, Centre spatial, Bases (Mars, Lune, Mercure, Callisto, Titan), Cartographie du ciel
- **Reconnaître** : Astre mystère, Gros plan, Fenêtre d'observation, Cinq indices, Sonar, Quelle constellation ?, Quel ciel ?, L'intrus, Les paires
- **Histoire** : Vrai ou faux, La frise, Qui suis-je ?, En quelle année ?, Silhouettes, Avant ou après
- **Arcade** : Fusion, Comète, Champ de débris, Étage par étage, Mot secret, Bouclier
- **Adresse** : Atterrissage en douceur, Ceinture d'astéroïdes, Assistance gravitationnelle, Amarrage, Horizon des événements, Liaison radio, Étoiles filantes
- **Grandeurs** : Comparaison, Classement, Ordres de grandeur, Gravité de surface, Temps de trajet, Duel d'astres, Contre-la-montre, Échelle de l'Univers

Dix-neuf jeux ont un défi du jour, identique pour tout le monde. S'y ajoutent un album de vignettes, un équipage de pionniers, des sondes, des médailles, des rangs, des succès et une boutique payée en éclats gagnés en jouant. Aucun paiement réel.

## Vie privée

Pas de compte, pas de serveur, pas de publicité ni de mesure d'audience. La progression reste dans le navigateur (`localStorage`) et peut s'enregistrer dans un fichier. La police vient de Google Fonts, les photos et les textures de Wikimedia Commons.

## Lancer le projet

Il faut Node.js 20 ou plus récent.

```bash
npm install
npm run dev      # http://localhost:5185
npm run build    # vérifie les types et construit le site dans dist/
npm run data     # régénère les étoiles et les constellations
node scripts/build-etoiles.mjs   # régénère les étoiles faibles (etoiles-1.bin et etoiles-2.bin)
```

Le workflow `.github/workflows/deploy.yml` publie le site sur GitHub Pages à chaque envoi sur `main`.

## Sources

- **Photos** : NASA, ESA, ESO, STScI, collaboration EHT et contributeurs de Wikimedia Commons. L'auteur et la licence sont affichés sous chaque image
- **Cartes des planètes** : Solar System Scope, CC BY 4.0
- **Cartes de Callisto, Ganymède, Phobos, Deimos et Bennu** : Askaniy Anpilogov, CC BY-SA 3.0. **Pluton** : NASA/JHUAPL/SwRI, CC BY-SA 4.0. **Europe** : Seek9750, CC0
- **Cartes des autres lunes, de Cérès, de Vesta et de Charon** : NASA/JPL, USGS, LPI, domaine public. Les régions qu'aucune sonde n'a photographiées sont comblées avec le terrain voisin, et les mondes sans carte sont illustrés
- **Vues rapprochées** : mosaïques de [NASA Solar System Treks](https://trek.nasa.gov/) (LRO, Viking, Mars Odyssey, MESSENGER, Dawn, Galileo, Voyager, Cassini) et, pour la Terre, Blue Marble servie par [NASA GIBS](https://earthdata.nasa.gov/gibs), domaine public. Vénus (Magellan), Pluton, Charon (New Horizons), Triton (Voyager 2) et les lunes glacées de Saturne (Cassini) viennent des cartes de l'[USGS Astrogeology Science Center](https://planetarymaps.usgs.gov/), domaine public. Les images arrivent seulement quand on s'approche. Les bandes que Magellan n'a pas vues sont comblées avec le terrain voisin, et sa teinte ambrée est une interprétation : un radar ne voit pas les couleurs
- **Noms et coordonnées des sites** : nomenclature de l'Union astronomique internationale et pages des missions
- **Ciel** : panorama de la Voie lactée ESO/S. Brunier, CC BY 4.0
- **Carte de la Voie lactée** : Nick Risinger, NASA
- **Relief de Jezero et de Gale** : modèles de terrain HiRISE et CTX de Mars Reconnaissance Orbiter (NASA, USGS) et altimètre MOLA (NASA), domaine public
- **Relief de Taurus-Littrow** : caméra (NASA, Arizona State University) et altimètre LOLA (NASA, USGS) de Lunar Reconnaissance Orbiter, domaine public
- **Étoiles** : catalogue Hipparcos, ESA (1997), table I/239 de VizieR, CDS Strasbourg. Quand la parallaxe est plus petite que son erreur, la distance affichée est la plus courte compatible avec la mesure. Les étoiles plus faibles que le catalogue, dans la bande de la Voie lactée, sont tirées au sort d’après la carte de Gaia
- **Galaxies** : 2MASS Redshift Survey
- **Exoplanètes** : [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/). **Zone habitable** : Kopparapu et al. 2014. **Kepler-16** : Doyle et al. 2011
- **Sondes** : JPL Horizons
- **Orbites** : éléments képlériens approchés du JPL. **Rotations** : rapports de l'Union astronomique internationale
- **Constellations** : [d3-celestial](https://github.com/ofrohn/d3-celestial), licence BSD 3-Clause (texte dans `LICENSE`)
- **Équipements des engins** (pneu, jerrycan, caisses) : [Poly Haven](https://polyhaven.com), CC0
- **Sons enregistrés** (moteurs, pas, vent, station, ondes radio) : [Freesound](https://freesound.org), CC0. Auteurs dans `public/audio/CREDITS.md`
- **Images de `public/rendu/`** : calculées pour ce projet par `tools/rendu.ts`

Tailles, distances et températures sont arrondies. Certaines sont des estimations que les astronomes révisent encore, comme la masse de TON 618.

Site indépendant, sans lien avec la NASA, l'ESA ou une autre agence spatiale.
