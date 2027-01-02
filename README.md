<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/dark_logo@2x.png"><img src="docs/logo@2x.png" alt="Plan 3D Maison" width="340"></picture></p>

<h1 align="center">🏠 Plan 3D Maison pour Home Assistant</h1>

<p align="center"><b>Ton logement en 3D sur ton tableau de bord, dessiné au doigt, sans une ligne de code.</b></p>

<p align="center">
  <a href="https://github.com/Dujonkev/plan-3d-maison/releases"><img src="https://img.shields.io/github/v/release/Dujonkev/plan-3d-maison?label=version&color=0b5fa5" alt="Dernière version"></a>
  <a href="https://github.com/Dujonkev/plan-3d-maison/actions/workflows/validate.yaml"><img src="https://github.com/Dujonkev/plan-3d-maison/actions/workflows/validate.yaml/badge.svg" alt="Validation"></a>
  <a href="https://dujonkev.github.io/mr-django-domotic/plan-3d-maison.html"><img src="https://img.shields.io/badge/tuto-pas%20%C3%A0%20pas-FFD21F" alt="Tuto pas à pas"></a>
  <a href="https://forum.hacf.fr/t/86987"><img src="https://img.shields.io/badge/forum-HACF-18BCF2" alt="Sujet sur le forum HACF"></a>
  <a href="https://buymeacoffee.com/mrdjango"><img src="https://img.shields.io/badge/M'offrir%20un%20caf%C3%A9-FF813F?logo=buymeacoffee&logoColor=white" alt="M'offrir un café"></a>
</p>

<p align="center"><img src="docs/illustration.jpg" alt="Illustration de Plan 3D Maison" width="820"></p>

<p align="center"><i>English summary at the <a href="#-english">end of this page</a>.</i></p>

Une carte Lovelace qui montre tes pièces, tes meubles, tes lampes allumées, les températures et **les personnes dans leur pièce**. Tu dessines le plan directement dans l'éditeur de la carte, sur téléphone, tablette ou ordinateur.

100 % local : la bibliothèque 3D est fournie, rien n'est chargé depuis Internet.

## 👀 Aperçu

| La nuit, lampes allumées | Le jour, avec les ombres du soleil |
| :---: | :---: |
| <img src="docs/nuit.png" alt="Appartement en 3D la nuit" width="410"> | <img src="docs/jour.png" alt="Appartement en 3D le jour" width="410"> |
| **Vue de dessus** | **L'éditeur** |
| <img src="docs/dessus.png" alt="Vue de dessus" width="410"> | <img src="docs/editeur.png" alt="Éditeur de pièces" width="410"> |

## 🚀 Installation

1. **Paramètres → Marketplace → Ajouter grâce à un lien** → colle `https://github.com/Dujonkev/plan-3d-maison` → type **Tableau de bord** → **Ajouter**.
2. Installe **Plan 3D Maison**, puis recharge la page.
3. Sur ton tableau de bord : **Modifier → Ajouter une carte → Plan 3D Maison**.

Installation manuelle : copie `dist/plan-3d-maison.js` dans `/config/www/`, puis ajoute `/local/plan-3d-maison.js` dans les ressources du tableau de bord (type **module JavaScript**).

## ✏️ Dessiner son logement

- **Pièce** ajoute une pièce. Glisse-la pour la déplacer, tire son coin pour l'agrandir. Les murs voisins se collent tout seuls.
- **Porte**, **Fenêtre**, **Porte-fenêtre** et **Ouverture (sans mur)** se posent sur le mur le plus proche et s'étirent par leurs poignées. Pour retirer tout un côté d'une pièce (ou un retour de pièce en L), coche **Murs retirés sur ce bloc**.
- **Ajouter un meuble** propose 37 éléments (largeur et longueur modifiables sur chacun) : canapé, lit double ou simple 90 cm, table ronde ou rectangulaire, escaliers droit, quart tournant ou double tournant, baignoire droite ou d'angle, plan de cuisine ou plan de travail sans évier, télé, lampes, climatiseur, tapis colorable, voiture, scooter…
- **Annuler** revient en arrière.

Touche une pièce et choisis sa **pièce Home Assistant** : son nom, ses lampes et sa température se remplissent tout seuls.

## 👆 Sur la carte

- Un doigt pour tourner, deux doigts pour zoomer et déplacer.
- Touche une **pièce** pour allumer ou éteindre ses lampes.
- Touche une **lampe**, une **télé** ou un **climatiseur** lié à une entité pour l'utiliser.
- La lumière suit le soleil (`sun.sun`), et la couleur et la luminosité de tes lampes.

## 🧍 Voir les personnes

Avec l'intégration [Qui est où](https://github.com/Dujonkev/qui-est-ou), les personnes apparaissent toutes seules et marchent d'une pièce à l'autre. Sinon, choisis dans **Personnes** des capteurs dont l'état est le nom d'une pièce (Bermuda, ESPresense…).

## ⚙️ Options

Tout se règle dans l'éditeur. En YAML :

| Option | Rôle | Défaut |
| --- | --- | --- |
| `title` | Titre affiché | aucun |
| `rooms` | Pièces : `name`, `area`, `x`, `y`, `w`, `h` (mètres), `floor`, `color`, `lights`, `temperature`, `open_sides` (`n`/`s`/`w`/`e`), `outside` | `[]` |
| `openings` | Portes, fenêtres et ouvertures (`door`, `window`, `french_door`, `open`) : `kind`, `x`, `y`, `w`, `dir` | `[]` |
| `furniture` | Meubles : `type`, `x`, `y`, `r` (degrés), `w`, `d` (mètres), `sw` (largeur des marches), `color` (tapis), `entity` | `[]` |
| `people` | Capteurs de pièce des personnes | ceux de Qui est où |
| `wall_height` | Hauteur des murs, en mètres | `1.2` |
| `north` | Rotation du nord, pour les ombres | `0` |
| `view` | `biais` ou `dessus` | `biais` |
| `aspect_ratio` | Format de la vue | `4/3` |

Sols : `parquet`, `carrelage`, `beton`, `moquette`, `terrasse`.

## 💡 Bon à savoir

- L'image n'est redessinée que quand quelque chose change, pour ménager les tablettes.
- Les huit premières pièces éclairent vraiment la scène. Au-delà, le sol et l'étiquette s'allument, mais pas le reste.
- Il faut un écran compatible WebGL. Certaines vieilles tablettes et télés ne le sont pas.
- Un seul étage par carte : fais une carte par étage.

## 🛠️ Développement

```bash
npm install
npm test
npm run build
```

Le code est dans `src/`, la carte prête à l'emploi dans `dist/`. La 3D utilise [Three.js](https://threejs.org) (licence MIT).

## 🇬🇧 English

A Lovelace card that shows your home in 3D: rooms, furniture, lit lamps, temperatures and people in their rooms. Draw the plan with your finger in the card editor; picking a Home Assistant area fills in its name, lights and temperature. Shadows follow the sun. People appear automatically with the [Qui est où](https://github.com/Dujonkev/qui-est-ou) integration, or from any sensor whose state is a room name. Fully local, Three.js included, English and French.

## Licence

[MIT](LICENSE). Projet personnel. L'illustration en haut de page a été créée avec Gemini ; les aperçus de la carte sont de vraies captures, avec des prénoms et des valeurs d'exemple.
