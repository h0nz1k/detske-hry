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
- `krecek/js/costumes2.js` – dalších 12 kostýmů (kostičkový svět, pódiové hvězdy): kresby i jejich schopnosti
- `krecek/js/hamster.js` – povahy a chování křečků (Spáč, Jedlík, Sprintér, Zvědavec, Útěkář, Kouzelník, Kopáč…)
- `krecek/js/rooms.js` – pokoje (světy): dětský pokoj, kuchyň, zahrada, koupelna, vánoční obývák, půda za tmy, dílna
- `krecek/js/levels.js` – světy a úrovně (nový svět = řádek v `ROOMS`, šest řádků v `L`, řádek v `TIMES`)
- `krecek/js/worlds.js` – věci z novějších světů: tma a baterka, měsíční světlo, sova Hu-Hu, autíčko na ovládání, pás
- `krecek/js/render.js`, `krecek/js/scene.js` – terárium/akvárium, tunel, domeček, kolečko, mostek, kočka, robot Vilda, bubliny
- `krecek/js/texts.js` – všechny hlášky, povahy, tituly a kartičky do Křeččího alba
