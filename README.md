# RocciaElixir

Sito di Roccia Elixir: la prima bottiglia, «la spada nella roccia». Una casa di Roccia Industries, accanto a RocciaMusic.com, RocciaGames.com e RocciaCards.com.

## Com'è fatto

- `sorgente/` è il progetto (Vite + React + three.js). `sorgente/public` punta a `modelli/`, `fonts/` e `img/` della radice.
- `modelli/` contiene i modelli 3D usati dal sito (`elsa.glb`, `tondo.glb`, `flacone.glb`) e le texture (`flacone-vetro.jpg`, `vinile.jpg`).
  `modelli/grezzi/` sono gli originali di Seed3D (Atlas Cloud), `modelli/controllo/` le viste di verifica.
- `riferimenti/` sono le immagini di partenza: bottiglia finale, pezzi singoli, logo.
- `strumenti/` sono gli script che preparano i modelli (Blender) e le texture (Python con Pillow).

## Modificare

```bash
cd sorgente && npm install && npm run dev
```

La scena è in `sorgente/src/Scena.tsx`: in cima ci sono le misure del montaggio e le tappe dello scroll.
I testi sono in `sorgente/src/App.tsx`.

## Pubblicare

`./pubblica.sh` costruisce da `sorgente/` e sostituisce in radice solo `index.html` e `assets/` (provato il 9 dicembre 2026). `img/`, `fonts/`, `modelli/`, `CNAME` e le pagine legali restano come sono; lo script avvisa se le due copie delle pagine legali non coincidono. Poi commit e push.

## Rifare un modello

```bash
~/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python strumenti/prepara_modello.py -- modelli/grezzi/elsa.glb modelli/elsa.glb modelli/controllo
```

Per il flacone, dopo la riduzione: `strumenti/flacone_taglia_collo.py` (toglie il collo) e `strumenti/texture.py` (maschera del vetro e vinile).

## Da fare

- La pompa con il tubicino è provvisoria (cilindri): manca il modello definitivo.

## Pagina (dicembre 2026)

La bottiglia non è più in 3D: `sorgente/src/Strati.tsx` usa la foto finale a strati (liquido che si muove, zoom, elsa che si preme, spruzzo in caratteri). La versione 3D è parcheggiata in `sorgente/src/parked/`.

- `sorgente/src/dati.ts`: le tre fragranze (Brace, Tiranno, Corona), sentori, prezzo e i quattro pezzi. Il colore del liquido si cambia con un filtro sulla foto.
- `sorgente/src/Ascii.tsx`: la foto di un pezzo che nasce in ASCII. `sorgente/src/Disco.tsx`: il vinile in CSS 3D che attraversa lo schermo.
- `privacy.html` e `termini.html` stanno sia in radice sia in `sorgente/public/`: sono due copie, vanno aggiornate insieme.
