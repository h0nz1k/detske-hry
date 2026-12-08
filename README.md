# Dětské hry / Kids Games

Kolekce jednoduchých webových her pro děti. Spustitelné přímo v prohlížeči, žádný build.

**English**: A collection of static browser games for children — no build step, no dependencies, works offline.

## Hry

| Hra | Složka |
|-----|--------|
| Chyť si svého křečka! | `krecek/` |

## Spuštění lokálně

```
python3 -m http.server 8000
```

## Grafika

Žádné obrázky, fonty ani emoji — všechno se kreslí kódem:

- `krecek/js/icons.js` – sada ikon (jedna definice, vykreslení jako inline SVG i na canvas)
- `krecek/js/hamsterart.js` – džungarský křeček (z boku, zepředu, v ruce), kostýmy a doplňky
- `krecek/js/hamster.js` – povahy a chování křečků (Spáč, Jedlík, Sprintér, Zvědavec, Útěkář…)
- `krecek/js/rooms.js` – pět pokojů: dětský pokoj, kuchyň, zahrada, koupelna, vánoční obývák
- `krecek/js/render.js`, `krecek/js/scene.js` – terárium/akvárium, tunel, domeček, kolečko, mostek, kočka, robot Vilda, bubliny
- `krecek/js/texts.js` – všechny hlášky, povahy, tituly a kartičky do Křeččího alba
