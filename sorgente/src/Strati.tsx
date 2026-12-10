import { useEffect, useLayoutEffect, useRef } from 'react'
import { FRAGRANZE, type Fragranza } from './dati'
import './strati.css'

/* Scena fissa dietro alle prime sezioni: la foto della bottiglia con il liquido che si muove, lo zoom sull'elsa,
   l'elsa che si preme e lo spruzzo in caratteri. Le misure sono in pixel della foto (895 × 1120).
   Per costare poco: la foto è già colorata per ogni fragranza (niente filtri CSS), l'onda del liquido lavora solo
   sul riquadro del flacone interno, lo spruzzo disegna timbri già pronti invece di scrivere testo a ogni carattere. */
const S = (f: string) => `${import.meta.env.BASE_URL}img/strati/${f}`
const FW = 895, FH = 1120
const ELSA = { x: 320, y: 90, w: 255, h: 296 }          // riquadro dell'elsa nella foto; sotto y = 386 sparisce nel tondo
const CORSA = 9                                          // px di foto: quanto scende l'elsa quando si preme
const UGELLO = { x: 456, y: 310 }                        // il foro al centro della guardia, che guarda verso chi osserva
const CAV = { x: 350, y: 462, w: 292, h: 402, r: 38 }    // flacone interno, dove sta il liquido
const SEGNI = '.:·*+°\'`^~"x/\\|<>=-RE01'
const CELLA = 40, CORPO = 26                             // timbri dei caratteri: casella e corpo del carattere, in px
const liscia = (t: number) => t * t * (3 - 2 * t)
const stringi = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b)
const pct = (v: number, su: number) => `${(v / su * 100).toFixed(3)}%`

type Segno = { x: number; y: number; vx: number; vy: number; i: number; d: number; vita: number; dur: number; nube?: boolean }

export default function Strati({ scroll, coda, fermo, pronto, fragranza }: { scroll: { current: number }; coda: { current: boolean }; fermo: boolean; pronto: () => void; fragranza: Fragranza }) {
  const palco = useRef<HTMLDivElement>(null), quadro = useRef<HTMLDivElement>(null), onda = useRef<SVGSVGElement>(null)
  const elsa = useRef<HTMLImageElement>(null), tela = useRef<HTMLCanvasElement>(null), nebbia = useRef<HTMLElement>(null)
  const rgb = useRef(fragranza.rgb); rgb.current = fragranza.rgb

  // le altre due tinte si scaricano subito, così il cambio di fragranza non aspetta la rete
  useEffect(() => { FRAGRANZE.forEach(f => { new Image().src = S(`foto-${f.id}.jpg?v=3`); new Image().src = S(`elsa-${f.id}.webp`) }) }, [])

  useEffect(() => {
    let pPrima = -1, mosso = 0, inPausa = false
    let topo = false, mx = 0, my = 0, fx = -1, fy = -1, velo = ''      // nebbia colorata: segue il puntatore, altrimenti vaga piano
    const punta = (e: PointerEvent) => { if (e.pointerType === 'mouse') { topo = true; mx = e.clientX; my = e.clientY } }
    addEventListener('pointermove', punta, { passive: true })
    let ps = -1, armato = true, spruzzaFino = 0                   // scorrimento ammorbidito; lo spruzzo parte una volta sola per discesa
    let id = 0, prima = performance.now(), visto = true, pulita = true, mossa = '', premuta = '', u = 1, resto = 0, restoNube = 0
    const segni: Segno[] = []
    const c = tela.current!, cx = c.getContext('2d')!
    // --- timbri: i caratteri e la nuvola, disegnati una volta per colore
    const timbri = document.createElement('canvas'), tx = timbri.getContext('2d')!
    const nube = document.createElement('canvas'), nx = nube.getContext('2d')!
    let tinta = ''
    const prepara = () => {
      tinta = rgb.current
      timbri.width = CELLA * SEGNI.length; timbri.height = CELLA
      tx.font = `500 ${CORPO}px "JetBrains Mono",ui-monospace,monospace`; tx.textAlign = 'center'; tx.textBaseline = 'middle'; tx.fillStyle = `rgb(${tinta})`
      for (let i = 0; i < SEGNI.length; i++) tx.fillText(SEGNI[i], (i + 0.5) * CELLA, CELLA / 2)
      nube.width = nube.height = 64
      const g = nx.createRadialGradient(32, 32, 0, 32, 32, 32)
      g.addColorStop(0, `rgba(${tinta},1)`); g.addColorStop(1, `rgba(${tinta},0)`)
      nx.clearRect(0, 0, 64, 64); nx.fillStyle = g; nx.fillRect(0, 0, 64, 64)
    }
    document.fonts?.ready.then(() => { tinta = '' })                         // rifà i timbri con il carattere giusto

    const giro = (ora: number) => {
      id = requestAnimationFrame(giro)
      const vero = Math.min((ora - prima) / 1000, 0.5), dt = Math.min(vero, 0.05); prima = ora
      const t = ora / 1000, p = scroll.current
      ps = ps < 0 || fermo ? p : ps + (p - ps) * (1 - Math.exp(-vero * 9))  // insegue lo scroll senza scatti (rotella, tastiera)
      const inCoda = coda.current                               // in fondo alla pagina la bottiglia torna, intera
      const visibile = p < 2.3 || inCoda
      if (visibile !== visto) {                                 // fuori scena si ferma tutto, anche l'onda del liquido
        visto = visibile
        palco.current!.style.visibility = visibile ? 'visible' : 'hidden'
        palco.current!.classList.toggle('fuori', !visibile)               // ferma anche il bagliore in CSS che pulsa
        if (visibile) onda.current?.unpauseAnimations(); else { onda.current?.pauseAnimations(); segni.length = 0 }
      }
      if (!visibile) return
      // sul telefono, mentre il dito scorre, l'onda del liquido si ferma: il testo sopra scorre senza sfarfallii
      if (p !== pPrima) { pPrima = p; mosso = ora }
      const scorre = innerWidth / innerHeight < 0.9 && ora - mosso < 180
      if (scorre !== inPausa) { inPausa = scorre; if (scorre) onda.current?.pauseAnimations(); else onda.current?.unpauseAnimations() }
      const stretto = innerWidth / innerHeight < 0.9
      const k = inCoda ? 0 : liscia(stringi(ps, 0, 1))
      // --- posizione e zoom del quadro
      const q = quadro.current!
      const lato = stretto ? 0 : (1 - 0.2 * k) * innerWidth * 0.21
      const su = fermo ? 0 : Math.sin(t * 0.7) * 3 * (1 - k)
      const m = `translate3d(${lato.toFixed(1)}px,${su.toFixed(1)}px,0) scale(${(1 + (stretto ? 0.5 : 1.05) * k).toFixed(3)})`
      if (m !== mossa) q.style.transform = mossa = m
      // --- nebbia: un alone nel colore dell'elisir, sopra foto e fondo insieme, così la foto non stacca dal nero
      const gx = topo ? mx : innerWidth * (stretto ? 0.5 : 0.68) + (fermo ? 0 : Math.cos(t * 0.23) * innerWidth * 0.16)
      const gy = topo ? my : innerHeight * 0.42 + (fermo ? 0 : Math.sin(t * 0.31) * innerHeight * 0.13)
      const passo = fx < 0 ? 1 : 1 - Math.exp(-vero * 2.6)
      fx += (gx - fx) * passo; fy += (gy - fy) * passo
      const n = `translate3d(${fx.toFixed(1)}px,${fy.toFixed(1)}px,0)`
      if (n !== velo && nebbia.current) nebbia.current.style.transform = velo = n
      // --- l'elsa scende con lo scroll: comincia quando compare «si affonda» e arriva in fondo poco prima che il testo sia al centro.
      //     Risalendo torna su. Niente ciclo a tempo: la posizione dipende solo da dove si è nella pagina.
      const da = stretto ? 0.05 : 0.35, a = stretto ? 0.4 : 0.9
      const giu = fermo || inCoda ? 0 : liscia((stringi(ps, da, a) - da) / (a - da))
      if (inCoda && (spruzzaFino || segni.length)) { spruzzaFino = 0; segni.length = 0 }   // in fondo alla pagina la bottiglia torna pulita
      if (!fermo && !inCoda) {
        if (armato && ps >= a - 0.02) { armato = false; spruzzaFino = ora + 520 }      // in fondo alla corsa: uno spruzzo solo
        else if (!armato && ps < da + (a - da) * 0.45) armato = true                    // risaliti a metà corsa: si ricarica
      }
      const e = `translate3d(0,${(giu * CORSA / ELSA.h * 100).toFixed(2)}%,0)`
      if (e !== premuta) elsa.current!.style.transform = premuta = e
      // --- spruzzo: una nuvola di caratteri che esce dall'ugello verso chi guarda, quindi si allarga in tutte le direzioni
      const fuori = !fermo && !inCoda && ora < spruzzaFino
      if (!fuori && !segni.length) {                                         // niente in aria: la tela si pulisce una volta e basta
        if (!pulita) { cx.clearRect(0, 0, c.width, c.height); pulita = true }
        return
      }
      const dpr = Math.min(devicePixelRatio || 1, stretto ? 1.25 : 1.5), W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr)   // misure della tela, non della finestra: sul telefono la finestra cambia altezza mentre si scorre
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
      if (tinta !== rgb.current) prepara()
      cx.clearRect(0, 0, W, H); pulita = false
      cx.globalCompositeOperation = 'lighter'
      if (fuori) {
        const R = q.getBoundingClientRect(); u = R.height / FH * dpr           // pixel di tela per pixel di foto
        const ox = (R.left + R.width * UGELLO.x / FW) * dpr, oy = (R.top + R.height * (UGELLO.y + giu * CORSA) / FH) * dpr
        restoNube += dt * 150; resto += dt * (stretto ? 620 : 1050)            // quanti al secondo, a qualsiasi frequenza di schermo
        for (; restoNube >= 1; restoNube--) {                                  // nebbia morbida dietro ai caratteri
          const a = Math.random() * 6.2832, v = Math.pow(Math.random(), 0.7) * 420 * u
          segni.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, i: 0, d: (10 + Math.random() * 14) * u, vita: 0, dur: 1 + Math.random() * 0.9, nube: true })
        }
        for (; resto >= 1; resto--) {
          const a = Math.random() * 6.2832, v = Math.pow(Math.random(), 0.6) * 760 * u
          segni.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.72 + 30 * u, i: (Math.random() * SEGNI.length) | 0,
            d: (5 + Math.random() * 6) * u, vita: 0, dur: 0.9 + Math.random() * 1.5 })
        }
        const r = 150 * u                                                     // bagliore corto sul foro mentre spruzza
        cx.globalAlpha = 0.34; cx.drawImage(nube, ox - r, oy - r, r * 2, r * 2)
      }
      const fr = Math.pow(0.1, dt), peso = 34 * u * dt
      let vivi = 0
      for (let j = 0; j < segni.length; j++) {
        const s = segni[j]; s.vita += dt
        if (s.vita > s.dur) continue
        segni[vivi++] = s
        s.vx *= fr; s.vy = s.vy * fr + peso
        s.x += s.vx * dt; s.y += s.vy * dt; s.d += (s.nube ? 70 : 19) * u * dt
        const z = 1 - s.vita / s.dur
        if (s.nube) { cx.globalAlpha = 0.07 * z * z; cx.drawImage(nube, s.x - s.d, s.y - s.d, s.d * 2, s.d * 2); continue }
        const lato = s.d * CELLA / CORPO
        cx.globalAlpha = 0.9 * z * Math.min(s.vita * 14, 1)
        cx.drawImage(timbri, s.i * CELLA, 0, CELLA, CELLA, s.x - lato / 2, s.y - lato / 2, lato, lato)
      }
      segni.length = vivi
      cx.globalAlpha = 1
    }
    // scheda nascosta: il ciclo si ferma da sé; al ritorno si riparte senza salto di tempo
    const torna = () => { if (!document.hidden) prima = performance.now() }
    document.addEventListener('visibilitychange', torna)
    id = requestAnimationFrame(giro)
    return () => { cancelAnimationFrame(id); removeEventListener('pointermove', punta); document.removeEventListener('visibilitychange', torna) }
  }, [scroll, coda, fermo])

  // cambio di fragranza: una copia della bottiglia, sempre montata, prende la tinta di prima e sfuma sopra quella nuova.
  // Così si passa da un colore all'altro senza tinte di mezzo e senza scatti.
  const velo = useRef<HTMLDivElement>(null), veloFoto = useRef<HTMLImageElement>(null), veloElsa = useRef<HTMLImageElement>(null), prima = useRef(fragranza)
  useLayoutEffect(() => {
    const v = velo.current!, vecchia = prima.current
    if (vecchia !== fragranza) {
      veloFoto.current!.src = S(`foto-${vecchia.id}.jpg?v=3`); veloElsa.current!.src = S(`elsa-${vecchia.id}.webp`)
      v.style.setProperty('--luce', vecchia.colore)
      v.style.transition = 'none'; v.style.opacity = '1'
      void v.offsetWidth                                           // fa partire la dissolvenza da opacità piena
      v.style.transition = 'opacity 1.1s cubic-bezier(.4,0,.2,1)'; v.style.opacity = '0'
      prima.current = fragranza
    }
  }, [fragranza])
  const posElsa = { left: pct(ELSA.x, FW), top: pct(ELSA.y, FH), width: pct(ELSA.w, FW), height: pct(ELSA.h, FH) }
  const posCav = { left: pct(CAV.x, FW), top: pct(CAV.y, FH), width: pct(CAV.w, FW), height: pct(CAV.h, FH) }
  const foto = S(`foto-${fragranza.id}.jpg?v=3`)
  return (
    <div className="palco" ref={palco} aria-hidden="true">
      <div className="quadro" ref={quadro}>
        <div className="foto">
          <img className="foto-base" src={foto} alt="" width={FW} height={FH} onLoad={pronto} decoding="async" />
          {/* il liquido della foto, ridisegnato solo dentro il flacone interno con un'onda lenta che lo deforma */}
          <svg className="foto-liquido" ref={onda} style={posCav} viewBox={`${CAV.x} ${CAV.y} ${CAV.w} ${CAV.h}`} preserveAspectRatio="none">
            <defs>
              <clipPath id="cav"><rect x={CAV.x} y={CAV.y} width={CAV.w} height={CAV.h} rx={CAV.r} /></clipPath>
              <filter id="onda" filterUnits="userSpaceOnUse" x={CAV.x} y={CAV.y} width={CAV.w} height={CAV.h}>
                <feTurbulence type="fractalNoise" baseFrequency="0.011 0.03" numOctaves="2" seed="4" result="rumore">
                  {!fermo && <animate attributeName="baseFrequency" dur="11s" values="0.010 0.028;0.017 0.04;0.010 0.028" repeatCount="indefinite" />}
                </feTurbulence>
                <feDisplacementMap in="SourceGraphic" in2="rumore" scale="9" xChannelSelector="R" yChannelSelector="G" />
              </filter>
            </defs>
            <g clipPath="url(#cav)"><image href={foto} width={FW} height={FH} filter="url(#onda)" /></g>
          </svg>
          <i className="foto-luce" style={{ '--luce': fragranza.colore } as React.CSSProperties} />
          <div className="foto-elsa" style={posElsa}><img ref={elsa} src={S(`elsa-${fragranza.id}.webp`)} alt="" /></div>
        </div>
        <div className="foto foto-prima" ref={velo}>
          <img className="foto-base" ref={veloFoto} src={foto} alt="" />
          <i className="foto-luce ferma" />
          <div className="foto-elsa" style={posElsa}><img ref={veloElsa} src={S(`elsa-${fragranza.id}.webp`)} alt="" /></div>
        </div>
        <i className="foto-ombra" />
      </div>
      <i className="nebbia" ref={nebbia} />
      <canvas className="spruzzo" ref={tela} />
    </div>
  )
}
