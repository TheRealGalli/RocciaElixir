import { useEffect, useLayoutEffect, useRef } from 'react'
import type { Fragranza } from './dati'
import './strati.css'

/* Scena fissa dietro alle prime due sezioni: la foto della bottiglia con il liquido che si muove, lo zoom sull'elsa,
   l'elsa che si preme e lo spruzzo in caratteri. Le misure sono in pixel della foto (895 × 1120). */
const S = (f: string) => `${import.meta.env.BASE_URL}img/strati/${f}`
const FW = 895, FH = 1120
const ELSA = { x: 320, y: 90, w: 255, h: 296 }          // riquadro dell'elsa nella foto; sotto y = 386 sparisce nel tondo
const CORSA = 9                                          // px di foto: quanto scende l'elsa quando si preme
const UGELLO = { x: 456, y: 310 }                        // il foro al centro della guardia, che guarda verso chi osserva
const CAV = { x: 350, y: 462, w: 292, h: 402, r: 38 }    // flacone interno, dove sta il liquido
const SEGNI = '.:·*+°\'`^~"x/\\|<>=-RE01'
const liscia = (t: number) => t * t * (3 - 2 * t)
const stringi = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b)

type Segno = { x: number; y: number; vx: number; vy: number; c: string; d: number; vita: number; dur: number; nube?: boolean }

export default function Strati({ scroll, coda, colpo, fermo, pronto, fragranza }: { scroll: { current: number }; coda: { current: boolean }; colpo: { current: number }; fermo: boolean; pronto: () => void; fragranza: Fragranza }) {
  const palco = useRef<HTMLDivElement>(null), quadro = useRef<HTMLDivElement>(null)
  const elsa = useRef<HTMLImageElement>(null), tela = useRef<HTMLCanvasElement>(null)
  const rgb = useRef(fragranza.rgb); rgb.current = fragranza.rgb

  useEffect(() => {
    let id = 0, prima = performance.now()
    const segni: Segno[] = []
    const c = tela.current!, cx = c.getContext('2d')!
    const giro = (ora: number) => {
      id = requestAnimationFrame(giro)
      const dt = Math.min((ora - prima) / 1000, 0.05); prima = ora
      const t = ora / 1000, p = scroll.current
      const inCoda = coda.current                               // in fondo alla pagina la bottiglia torna, intera
      const visibile = p < 2.3 || inCoda
      palco.current!.style.visibility = visibile ? 'visible' : 'hidden'
      if (!visibile) { segni.length = 0; return }
      const k = inCoda ? 0 : liscia(stringi(p, 0, 1))
      const stretto = innerWidth / innerHeight < 0.9
      // --- posizione e zoom del quadro
      const q = quadro.current!
      const lato = stretto ? 0 : (1 - 0.2 * k) * innerWidth * 0.21
      const su = fermo ? 0 : Math.sin(t * 0.7) * 3 * (1 - k)
      q.style.transform = `translate(${lato.toFixed(1)}px, ${su.toFixed(1)}px) scale(${(1 + 1.05 * k).toFixed(3)})`
      // --- elsa premuta, a ciclo, quando la sezione del gesto è in vista
      const attivo = p > 0.62 && p < 1.45 && !fermo && !inCoda
      const f = (t % 2.6) / 2.6
      const m = (ora - colpo.current) / 1000, aMano = m >= 0 && m < 0.95    // spruzzo chiesto dal tasto, vale ovunque
      const giu = aMano ? liscia(m < 0.1 ? m / 0.1 : m < 0.6 ? 1 : 1 - (m - 0.6) / 0.35)
        : attivo ? liscia(f < 0.06 ? f / 0.06 : f < 0.24 ? 1 : f < 0.38 ? 1 - (f - 0.24) / 0.14 : 0) : 0
      elsa.current!.style.transform = `translateY(${(giu * CORSA / ELSA.h * 100).toFixed(2)}%)`
      // --- spruzzo: una nuvola di caratteri che esce dall'ugello verso chi guarda, quindi si allarga in tutte le direzioni
      const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr)
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
      const R = q.getBoundingClientRect(), u = R.height / FH * dpr          // pixel di tela per pixel di foto
      const ox = (R.left + R.width * UGELLO.x / FW) * dpr, oy = (R.top + R.height * (UGELLO.y + giu * CORSA) / FH) * dpr
      const fuori = aMano ? m > 0.08 && m < 0.6 : attivo && f > 0.045 && f < 0.24
      if (fuori) for (let i = 0; i < 3; i++) {                               // nebbia morbida dietro ai caratteri
        const a = Math.random() * 6.2832, v = Math.pow(Math.random(), 0.7) * 420 * u
        segni.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, c: '', d: (10 + Math.random() * 14) * u, vita: 0, dur: 1 + Math.random() * 0.9, nube: true })
      }
      if (fuori) for (let i = 0; i < 20; i++) {
        const a = Math.random() * 6.2832, v = Math.pow(Math.random(), 0.6) * 760 * u
        segni.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.72 + 30 * u, c: SEGNI[(Math.random() * SEGNI.length) | 0],
          d: (5 + Math.random() * 6) * u, vita: 0, dur: 0.9 + Math.random() * 1.5 })
      }
      cx.clearRect(0, 0, W, H)
      cx.globalCompositeOperation = 'lighter'
      cx.textAlign = 'center'; cx.textBaseline = 'middle'
      if (fuori) {                                                          // bagliore corto sul foro mentre spruzza
        const r = 150 * u, g = cx.createRadialGradient(ox, oy, 0, ox, oy, r)
        g.addColorStop(0, `rgba(${rgb.current},.34)`); g.addColorStop(1, `rgba(${rgb.current},0)`)
        cx.fillStyle = g; cx.beginPath(); cx.arc(ox, oy, r, 0, 6.2832); cx.fill()
      }
      for (let i = segni.length - 1; i >= 0; i--) {
        const s = segni[i]; s.vita += dt
        if (s.vita > s.dur) { segni.splice(i, 1); continue }
        const fr = Math.pow(0.1, dt); s.vx *= fr; s.vy = s.vy * fr + 34 * u * dt
        s.x += s.vx * dt; s.y += s.vy * dt; s.d += (s.nube ? 70 : 19) * u * dt
        const z = 1 - s.vita / s.dur
        if (s.nube) {
          const g = cx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.d)
          g.addColorStop(0, `rgba(${rgb.current},${(0.07 * z * z).toFixed(4)})`); g.addColorStop(1, `rgba(${rgb.current},0)`)
          cx.fillStyle = g; cx.beginPath(); cx.arc(s.x, s.y, s.d, 0, 6.2832); cx.fill(); continue
        }
        cx.font = `500 ${s.d.toFixed(1)}px "JetBrains Mono",ui-monospace,monospace`
        cx.fillStyle = `rgba(${rgb.current},${(0.9 * z * Math.min(s.vita * 14, 1)).toFixed(3)})`
        cx.fillText(s.c, s.x, s.y)
      }
    }
    id = requestAnimationFrame(giro)
    return () => cancelAnimationFrame(id)
  }, [scroll, coda, colpo, fermo])

  const tinta = (f: Fragranza) => `hue-rotate(${f.giro}deg) saturate(${f.sat}) brightness(${f.luce})`
  const filtro = tinta(fragranza)
  // cambio di fragranza: il colore non ruota (passerebbe da tinte di mezzo). Una copia della foto, sempre montata e già
  // caricata, prende il colore di prima e sfuma sopra quello nuovo: così non c'è nessuno scatto all'inizio.
  const velo = useRef<HTMLDivElement>(null), prima = useRef(fragranza)
  useLayoutEffect(() => {
    const v = velo.current!
    if (prima.current !== fragranza) {
      v.style.transition = 'none'; v.style.filter = tinta(prima.current); v.style.opacity = '1'
      void v.offsetWidth                                           // fa partire la dissolvenza da opacità piena
      v.style.transition = 'opacity 1.1s cubic-bezier(.4,0,.2,1)'; v.style.opacity = '0'
      prima.current = fragranza
    }
  }, [fragranza])
  const posElsa = { left: `${ELSA.x / FW * 100}%`, top: `${ELSA.y / FH * 100}%`, width: `${ELSA.w / FW * 100}%`, height: `${ELSA.h / FH * 100}%` }
  return (
    <div className="palco" ref={palco} aria-hidden="true">
      <div className="quadro" ref={quadro}>
        <div className="foto" style={{ filter: filtro }}>
          <img className="foto-base" src={S('foto-base.jpg')} alt="" width={FW} height={FH} onLoad={pronto} />
          <svg className="foto-liquido" viewBox={`0 0 ${FW} ${FH}`}>
            <defs>
              <clipPath id="cav"><rect x={CAV.x} y={CAV.y} width={CAV.w} height={CAV.h} rx={CAV.r} /></clipPath>
              <filter id="onda" x="-5%" y="-5%" width="110%" height="110%">
                <feTurbulence type="fractalNoise" baseFrequency="0.011 0.03" numOctaves="2" seed="4" result="rumore">
                  {!fermo && <animate attributeName="baseFrequency" dur="11s" values="0.010 0.028;0.017 0.04;0.010 0.028" repeatCount="indefinite" />}
                </feTurbulence>
                <feDisplacementMap in="SourceGraphic" in2="rumore" scale="9" xChannelSelector="R" yChannelSelector="G" />
              </filter>
              <radialGradient id="brace"><stop offset="0" stopColor="#ffb060" stopOpacity=".55" /><stop offset=".5" stopColor="#ff5a14" stopOpacity=".22" /><stop offset="1" stopColor="#ff3a00" stopOpacity="0" /></radialGradient>
            </defs>
            {/* il liquido della foto, ridisegnato dentro il flacone interno con un'onda lenta che lo deforma */}
            <g clipPath="url(#cav)">
              <image href={S('foto-base.jpg')} width={FW} height={FH} filter="url(#onda)" />
              <ellipse className="brace" cx="470" cy="770" rx="170" ry="130" fill="url(#brace)" />
            </g>
          </svg>
          <div className="foto-elsa" style={{ left: `${ELSA.x / FW * 100}%`, top: `${ELSA.y / FH * 100}%`, width: `${ELSA.w / FW * 100}%`, height: `${ELSA.h / FH * 100}%` }}>
            <img ref={elsa} src={S('foto-elsa.webp')} alt="" />
          </div>
        </div>
        <div className="foto foto-prima" ref={velo}>
          <img className="foto-base" src={S('foto-base.jpg')} alt="" />
          <i className="foto-prima-brace" />
          <div className="foto-elsa" style={posElsa}><img src={S('foto-elsa.webp')} alt="" /></div>
        </div>
      </div>
      <canvas className="spruzzo" ref={tela} />
    </div>
  )
}
