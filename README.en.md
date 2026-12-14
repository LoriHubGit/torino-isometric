# Torino Isometric

**The whole city of Turin, Italy, as a 3D isometric-style map in your browser.** Buildings, streets, parks, the river Po, trees, trams: the city is built from public data, and the landmarks are modelled one by one.

> 🚧 **Work in progress.** You can already explore the whole map, but there are mistakes and there are things I still want to add. See the honest list below.

### [▶ Open the map](https://lorihubgit.github.io/torino-isometric/)

Versione italiana: [README.md](README.md)

![Central Turin from above, with the Teatro Regio and the Royal Gardens](docs/anteprima.png)

| The Mole Antonelliana | The centre at night |
|---|---|
| ![The Mole Antonelliana among the buildings](immagini/mole.png) | ![Central Turin at night, with lit windows and street lamps](immagini/notte.png) |

## What you can do

- **Explore**: drag to move, use the wheel (or two fingers) to zoom, right-drag to rotate.
- **Discover places**: yellow "i" pins mark 66 places. Click one to open its card (in Italian).
- **Switch on the night**: the "Notte" button lights windows, street lamps and landmarks.
- **Watch the traffic**: trams and buses move on the GTT timetable.

The first visit downloads the city data: it takes a few seconds and a recent browser. It works best on a computer.

## How it is made

The picture is not hand-drawn and not AI-generated. It is a real 3D scene that your browser builds from the data and draws with few colours and dark outlines.

- **About 118,000 buildings**, with shape and height from the City's technical map.
- **About 680,000 trees**, from the City's tree census and aerial photos; in woods and wooded gardens they are placed by the program.
- **Real terrain**, with the hills and the river banks, from Piedmont Region data.
- **Crossings, traffic lights and tracks** from OpenStreetMap.
- **Landmarks** rebuilt from photos and measurements. They are interpretations, not surveys.

Some things are plausible, not real: parked cars, windows of ordinary buildings, roof details and most street lamps are placed by the program.

## Where it stands

**Already there**
- The whole municipality of Turin, from the centre to the outskirts.
- 66 places with their own card.
- Day and night.
- Trams and buses, simulated on a weekday timetable.

**To be improved**
- Some industrial areas are missing a few sheds.
- Some sloping roads and underpasses still have flaws.
- The map can slow down when you move fast, especially on phones.

**What I would like to add**
- Live trams and buses, at their real position.
- A more animated city, starting with the river.
- More hand-built landmarks.

Found a mistake? Open an [issue](https://github.com/LoriHubGit/torino-isometric/issues): just say where it is and what is wrong.

## Who made it and how

A project by **Lorenzo Atzeni**. The code was written with AI coding agents (Claude Code) under my direction: I chose what to build and corrected the result by looking at the map. For the landmarks I also used a vision model that compares pictures of the map with real photos.

The idea comes from [Isometric Warsaw](https://bedirhanyildirim.com/pixel-art-map-of-warsaw/) by Bedirhan Yıldırım. His code is not public and was not used here.

## For those who want to look at the code

To run it on your computer you need Python and an internet connection:

```
cd docs
python -m http.server 8000
```

Then open http://localhost:8000/. Double-clicking `index.html` is not enough: the browser would block the data.

| Folder | What it contains |
|---|---|
| `docs/` | The published map: `main.js` builds the scene with [three.js](https://threejs.org), the `mon-*.js` files are the landmarks |
| `docs/data/` | The ready-made data, in 1 km squares |
| `scripts/` | The Python programs that prepared the data |
| `ricerca/` | The texts of the place cards (Italian) |

The scripts show how the data was made, but there is no single command that rebuilds everything: the original files must be downloaded from the sources.

## Licences

Code and data follow different rules.

| What | Licence |
|---|---|
| Code (`docs/*.js`, `docs/index.html`, `scripts/`) | [MIT](LICENSE): use it and change it, keeping my name |
| Map data (`docs/data/`) | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) for the OpenStreetMap part, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) for the City of Turin and the Piedmont Region |
| Tram routes (`docs/data/mezzi-tram/`) | ODbL 1.0 |
| GTT data (`docs/data/gtt/`) | **Non-commercial use only**, with attribution |

Details are in [DATI-LICENZE.md](DATI-LICENZE.md), sources with links in [FONTI.md](FONTI.md) (Italian).

A personal, unofficial project, with no ads and no paid features. Not endorsed by the City of Turin, the Piedmont Region or GTT.
