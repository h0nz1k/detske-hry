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
- `krecek/js/hamster.js` – džungarský křeček (pohled z boku do hry, zepředu jako maskot)
- `krecek/js/render.js` – pokoj, terárium/akvárium, tunel, domeček, kolečko, mostek
