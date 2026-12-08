import { useEffect, useRef, type RefObject } from 'react'
import './disco.css'

/* Passaggio di scena: il disco in vinile rotola da un lato all'altro della fascia seguendo lo scroll e a metà strada
   si ribalta, così si vedono le due facce (quella dietro è la stessa immagine specchiata). Solo CSS 3D. */
const TEXTURE = `${import.meta.env.BASE_URL}img/disco.webp`
const STRATI = [-2.4, -0.8, 0.8, 2.4]                    // translateZ in px delle fette scure che fanno lo spessore
const liscia = (t: number) => t * t * (3 - 2 * t)
const stringi = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b)

/* guida: se c'è, l'avanzamento segue lo scroll di quell'elemento (scena fissata in schermo) invece che della fascia */
/* arrivo: dove si ferma la corsa (1 = esce dall'altro lato, 0.5 = si ferma al centro, girato sulla faccia B) */
export default function Disco({ verso = 1, className, guida, arrivo = 1 }: { verso?: 1 | -1; className?: string; guida?: RefObject<HTMLElement | null>; arrivo?: number }) {
  const fascia = useRef<HTMLDivElement>(null), corpo = useRef<HTMLDivElement>(null), ombra = useRef<HTMLDivElement>(null)
  const davanti = useRef<HTMLImageElement>(null), dietro = useRef<HTMLImageElement>(null)
  const lumeA = useRef<HTMLDivElement>(null), lumeB = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const f = fascia.current!, pezzi = [corpo, ombra, davanti, dietro, lumeA, lumeB].map(r => r.current!)
    const [c, o, a, b, la, lb] = pezzi
    const quieto = matchMedia('(prefers-reduced-motion: reduce)')
    let id = 0, vicino = false, p = -1, scritto = -1, prima = 0, L = 0, D = 0
    const misura = () => { L = f.clientWidth; D = c.offsetWidth; scritto = -1 }
    const disegna = (t: number) => {
      const corsa = L + D * 1.15                                           // da fuori schermo a fuori schermo
      const x = verso * corsa * (0.6 * t + 0.4 * liscia(t) - 0.5)          // un po' più lento al centro
      const rz = x / (D / 2) * 57.2958                                     // rotola senza slittare: angolo = strada / raggio
      const k = liscia(stringi((t / arrivo - 0.3) / 0.4, 0, 1))                     // il ribaltamento occupa il tratto centrale
      const ry = verso * 360 * k, rx = 16 * Math.sin(Math.PI * k)
      c.style.transform = `translate3d(${x.toFixed(1)}px,0,0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`
      a.style.transform = `rotate(${rz.toFixed(2)}deg)`
      b.style.transform = `rotate(${(-rz).toFixed(2)}deg) scaleX(-1)`      // dietro gira al contrario, come un corpo solo
      const lume = `rotate(${(ry * 0.5 + rz * 0.12).toFixed(2)}deg)`
      la.style.transform = lume; lb.style.transform = lume
      o.style.transform = `translate3d(${x.toFixed(1)}px,0,0) scaleX(${(0.3 + 0.7 * Math.abs(Math.cos(ry * 0.0174533))).toFixed(3)})`
    }
    const giro = (ora: number) => {
      id = requestAnimationFrame(giro)
      const dt = Math.min((ora - prima) / 1000, 0.05); prima = ora
      const g = guida?.current, R = (g ?? f).getBoundingClientRect()
      const meta = g ? stringi((innerHeight * 0.4 - R.top) / (R.height - innerHeight * 0.6), 0, 1) * arrivo
        : stringi((innerHeight - R.top) / (innerHeight + R.height), 0, 1)
      p = p < 0 ? meta : p + (meta - p) * (1 - Math.exp(-dt * 7))          // insegue lo scroll, senza scatti
      if (Math.abs(meta - p) < 0.0002) p = meta
      if (p === scritto) return                                            // fermo: niente da riscrivere
      scritto = p; disegna(p)
    }
    const parti = () => { if (!id && vicino && !quieto.matches) { prima = performance.now(); id = requestAnimationFrame(giro) } }
    const ferma = () => { cancelAnimationFrame(id); id = 0 }
    // con "riduci movimento" restano le pose fisse del CSS: disco al centro, appena inclinato
    const cambia = () => { if (quieto.matches) { ferma(); p = -1; pezzi.forEach(e => { e.style.transform = '' }) } else parti() }
    const occhio = new IntersectionObserver(([e]) => { vicino = e.isIntersecting; if (vicino) parti(); else { ferma(); p = -1 } }, { rootMargin: '30% 0px' })
    const metro = new ResizeObserver(misura)
    misura(); occhio.observe(f); metro.observe(f); quieto.addEventListener('change', cambia)
    return () => { ferma(); occhio.disconnect(); metro.disconnect(); quieto.removeEventListener('change', cambia) }
  }, [verso, guida, arrivo])

  return (
    <div className={className ? `disco-fascia ${className}` : 'disco-fascia'} ref={fascia} aria-hidden="true">
      <div className="disco-ombra" ref={ombra} />
      <div className="disco-scena">
        <div className="disco-corpo" ref={corpo}>
          {STRATI.map(z => <i key={z} className="disco-fetta" style={{ transform: `translateZ(${z}px)` }} />)}
          <div className="disco-faccia disco-davanti">
            <img ref={davanti} src={TEXTURE} alt="" width={720} height={720} decoding="async" draggable={false} />
            <div className="disco-lume" ref={lumeA} />
          </div>
          <div className="disco-faccia disco-dietro">
            <img ref={dietro} src={TEXTURE} alt="" width={720} height={720} decoding="async" draggable={false} />
            <div className="disco-lume" ref={lumeB} />
          </div>
        </div>
      </div>
    </div>
  )
}
