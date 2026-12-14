<p align="center">
  <img src=".github/header.svg" alt="RocciaElixir: the first bottle, the sword in the stone, by Roccia Industries" width="100%">
</p>

<h3 align="center">🗡️ The sword doesn't come out of the stone. It sinks in.</h3>

<p align="center">
  <a href="https://rocciaelixir.com"><img src="https://img.shields.io/badge/rocciaelixir.com-5B2A96?style=for-the-badge&logo=googlechrome&logoColor=white" alt="rocciaelixir.com"></a>
  <a href="https://github.com/TheRealGalli"><img src="https://img.shields.io/badge/part%20of-Roccia%20Industries-111111?style=for-the-badge&logo=github&logoColor=white" alt="Part of Roccia Industries"></a>
</p>

---

**Roccia Elixir 01** is the first bottle of Roccia Industries: **the sword in the stone**.
A rock split open, a blade driven into it, and the hilt is the spray. Two fingers on the guard, the blade goes down,
the hole in the centre of the hilt sprays. Three elixirs, one bottle.

> *La spada nella roccia.* The new King's power doesn't need muscle.

### 🧪 Three elixirs

Each one an Extrait de Parfum, 100 ml.

| | | |
|---|---|---|
| 🔥 **01 · Brace** | smoky mineral amber | *Something burning inside the stone.* |
| 🗡️ **02 · Tiranno** | green metallic fougère | *Cold iron, green cloak, no mercy.* |
| 👑 **03 · Corona** | dark iris and oud | *Flies like a record. Weighs like a rock.* |

### 🪨 The bottle, piece by piece

- **Hilt**: the cap is the button. It doesn't come off: you press the guard.
- **Seal**: a fixed ring, turned from solid, that holds the blade and hides the pump.
- **Flask**: a smoked black shell shaped like a split rock. The liquid's light comes through the cracks.
- **Vinyl**: what's engraved on it, nobody knows. The King had it forged with the Power gem.

### 🏰 The Roccia family

[RocciaMusic](https://github.com/TheRealGalli/RocciaMusic) ·
[RocciaGames](https://github.com/TheRealGalli/RocciaGames) ·
[RocciaCards](https://github.com/TheRealGalli/RocciaCards) ·
[RocciaKarats](https://github.com/TheRealGalli/RocciaKarats) ·
**RocciaElixir** ·
[RocciaTech](https://github.com/TheRealGalli/RocciaTech) ·
[Roccia Music MCP](https://github.com/TheRealGalli/rocciamusic-mcp)

<details>
<summary><b>For developers</b></summary>

#### How the repo is built

- The **root** is the built site (`index.html`, `privacy.html`, `termini.html`, `assets/`, `img/`, `fonts/`):
  GitHub Pages publishes it from the `main` branch, with the custom domain in `CNAME`.
- `sorgente/` is the source project (Vite + React 19 + TypeScript, GSAP, three.js).
  - `sorgente/src/Strati.tsx`: the bottle as a layered photo (moving liquid, zoom, the hilt pressing down, an ASCII spray).
  - `sorgente/src/dati.ts`: the three fragrances (notes, colour, format) and the four pieces of the bottle.
    The liquid colour is changed with a filter on the photo.
  - `sorgente/src/Ascii.tsx`: a piece's photo born in ASCII. `sorgente/src/Disco.tsx`: the CSS 3D vinyl crossing the screen.
  - `sorgente/src/parked/`: the earlier real-time 3D version of the bottle (three.js), parked.
- `strumenti/`: scripts that prepared the 3D models (Blender) and the textures and layers (Python).
- `privacy.html` and `termini.html` exist both in the root and in `sorgente/public/`: two copies, update them together.

#### Edit and publish

```bash
cd sorgente && npm install && npm run dev
```

```bash
./pubblica.sh
```

`pubblica.sh` builds from `sorgente/` and replaces only `index.html` and `assets/` in the root (`img/`, `fonts/`,
`CNAME` and the legal pages stay as they are); it warns if the two copies of the legal pages differ. Then commit and push.

**To do**: the pump with its dip tube is still a placeholder.

</details>

<p align="center"><sub>🗡️ pulled from the rock, built to last 🪨</sub></p>
