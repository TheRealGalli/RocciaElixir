import { lazy, Suspense, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import Strati from './Strati'
import Ascii from './Ascii'
import Disco from './Disco'

import ShinyText from './reactbits/ShinyText'
import StarBorder from './reactbits/StarBorder'
import ClickSpark from './reactbits/ClickSpark/ClickSpark'
import AnimatedContent from './reactbits/AnimatedContent/AnimatedContent'

const GradientASCII = lazy(() => import('./reactbits/GradientASCII'))   // sfondo WebGL: si carica dopo, non pesa sull'apertura
import { FORMATO, FRAGRANZE, PEZZI, PREZZO, type Fragranza } from './dati'

const B = import.meta.env.BASE_URL
const STRETTO = '(max-aspect-ratio: 9/10)'
const LOGO = `${B}img/logo-roccia-elixir.png?v=2`

/* Quarto pezzo: niente foto. Il testo resta fermo in schermo mentre il disco 3D gli rotola sotto; lo scroll lo muove appena. */
function Vinile() {
  const scena = useRef<HTMLElement>(null)
  const [, nome, frase, righe] = PEZZI[3]
  useEffect(() => {
    const s = scena.current!
    let id = 0
    const scrivi = () => {
      id = 0
      const R = s.getBoundingClientRect()
      const t = Math.min(Math.max((innerHeight * 0.4 - R.top) / (R.height - innerHeight * 0.6), 0), 1)
      s.style.setProperty('--t', t.toFixed(4))
      s.classList.toggle('lontano', R.bottom < 0 || R.top > innerHeight)   // fuori schermo il testo non respira
    }
    const chiedi = () => { if (!id) id = requestAnimationFrame(scrivi) }
    scrivi(); addEventListener('scroll', chiedi, { passive: true }); addEventListener('resize', chiedi)
    return () => { cancelAnimationFrame(id); removeEventListener('scroll', chiedi); removeEventListener('resize', chiedi) }
  }, [])
  return (
    <section className="vinile" ref={scena}>
      <div className="vinile-fermo">
        <div className="vinile-testo pezzo-testo">
          <b>&gt; 04/04</b>
          <h3>{nome}</h3>
          <p>{frase}</p>
          <ul>{righe.map(r => <li key={r}>{r}</li>)}</ul>
        </div>
        <Disco verso={-1} guida={scena} />
      </div>
    </section>
  )
}

/* Testo che cambia con la fragranza: le tre versioni stanno una sull'altra nella stessa cella, se ne vede una sola.
   Lo spazio è sempre quello della più lunga, così al cambio di fragranza la pagina non si sposta di un pixel. */
function Pila({ scelta, di }: { scelta: Fragranza; di: (f: Fragranza) => string }) {
  return (
    <span className="pila">
      {FRAGRANZE.map(f => <span key={f.id} className={f === scelta ? undefined : 'via'} aria-hidden={f !== scelta}>{di(f)}</span>)}
    </span>
  )
}

function Scelta({ scelta, scegli }: { scelta: Fragranza; scegli: (f: Fragranza) => void }) {
  return (
    <div className="scelta" role="group" aria-label="Scegli la fragranza">
      {FRAGRANZE.map(f => f === scelta ? (
        <StarBorder key={f.id} as="button" type="button" aria-pressed className="attivo" color={f.colore} trailColor="#ffffff" radius={999} thickness={1.5} duration={3.2}
          backgroundColor="#151010" textColor="#F5F1EC" borderColor={f.colore} style={{ '--c': f.colore } as CSSProperties}>
          <i />{f.nome}
        </StarBorder>
      ) : (
        <button key={f.id} type="button" aria-pressed={false} onClick={() => scegli(f)} style={{ '--c': f.colore } as CSSProperties}>
          <i />{f.nome}
        </button>
      ))}
    </div>
  )
}

export default function App() {
  const scroll = useRef(0)
  const gesto = useRef<HTMLElement>(null), fine = useRef<HTMLElement>(null), coda = useRef(false)
  const [sceso, setSceso] = useState(false)
  const [pronto, setPronto] = useState(false)
  const [scelta, setScelta] = useState(FRAGRANZE[0])
  const [fermo] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  // telefono in verticale: tre sezioni sole (apertura, racconto, disco) e niente che pesi
  const [stretto, setStretto] = useState(() => matchMedia(STRETTO).matches)
  useEffect(() => {
    const m = matchMedia(STRETTO), cambia = () => setStretto(m.matches)
    m.addEventListener('change', cambia); return () => m.removeEventListener('change', cambia)
  }, [])
  const fatto = useCallback(() => setPronto(true), [])
  useEffect(() => {
    const leggi = () => {
      const h = gesto.current?.offsetTop ?? innerHeight           // 0 in cima, 1 quando la sezione del gesto riempie lo schermo
      scroll.current = h > 0 ? Math.max(scrollY / h, 0) : 0
      coda.current = (fine.current?.getBoundingClientRect().top ?? 1e9) < innerHeight * 1.15
      setSceso(scrollY > 24)
    }
    leggi()
    const dopo = requestAnimationFrame(leggi)                       // dopo un cambio di impaginazione le misure sono nuove
    addEventListener('scroll', leggi, { passive: true }); addEventListener('resize', leggi)
    return () => { cancelAnimationFrame(dopo); removeEventListener('scroll', leggi); removeEventListener('resize', leggi) }
  }, [stretto])
  useEffect(() => { document.documentElement.style.setProperty('--brace', scelta.colore) }, [scelta])
  const apri = (f: Fragranza) => { setScelta(f); document.getElementById('odore')?.scrollIntoView({ behavior: fermo ? 'auto' : 'smooth' }) }

  return (
    <>
      <Strati scroll={scroll} coda={coda} fermo={fermo} pronto={fatto} fragranza={scelta} />
      <div className={`carica${pronto ? ' via' : ''}`} aria-hidden={pronto}>Forgiatura in corso</div>

      <ClickSpark sparkColor={[scelta.colore, '#ffffff']} sparkCount={10} sparkRadius={26} sparkSize={11} glow={0.6}>
      <header className={`nav${sceso ? ' is-scrolled' : ''}`}>
        <div className="nav-bar">
          <a className="nav-brand" href="#top" aria-label="RocciaElixir, torna all'inizio">
            <img src={LOGO} alt="" width={32} height={32} />
            <span>RocciaElixir.com</span>
          </a>
          <a className="nav-ig" href="https://www.instagram.com/therealgallo.recs/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" /></svg></a>
        </div>
      </header>

      <main>
        <section className="sez" id="top">
          <div className="testo">
            <span className="eyebrow">Elixir {scelta.n} · {scelta.codice}</span>
            <h1 className="h-display">La spada<br />nella roccia</h1>
            <p className="lead">{stretto
              ? 'La spada non si estrae: si affonda. Due dita sulla guardia e il foro al centro dell’elsa spruzza. Tre elisir, una sola bottiglia.'
              : 'Roccia nera spaccata, un’elsa d’acciaio al posto del tappo, un vinile sotto i piedi. Tre elisir, una sola bottiglia.'}</p>
            <Scelta scelta={scelta} scegli={setScelta} />
          </div>
        </section>

        {!stretto && <section className="sez" id="gesto" ref={gesto}>
          <div className="testo">
            <span className="eyebrow">Il gesto</span>
            <h2 className="h2">Non si estrae.<br />Si affonda.</h2>
            <p className="lead">La spada non esce dalla roccia. Due dita sulla guardia, la lama scende, il foro al centro dell’elsa spruzza.</p>
          </div>
        </section>}

        <div className="pieno">
          <section className="fascia" id="odore">
            <div className="fascia-sfondo" aria-hidden="true">
              {!fermo && <Suspense fallback={null}>
                <GradientASCII colors={[scelta.colore, '#120c0a', scelta.colore]} shape="rise" characters=" .:+*RE01" cellSize={stretto ? 15 : 13} mouseInteraction={false} clickEffect="none" intro={false} dpr={1}
                  fontFamily={'"JetBrains Mono", ui-monospace, monospace'} />
              </Suspense>}
            </div>
            <div className="blocco">
            <span className="eyebrow"><Pila scelta={scelta} di={f => `L’odore · ${f.famiglia}`} /></span>
            <h2 className="h-display nome" key={scelta.id}><ShinyText color={scelta.colore} shineColor="#ffffff" speed={2.6} delay={1.2}>{scelta.nome}</ShinyText></h2>
            <p className="motto"><Pila scelta={scelta} di={f => f.motto} /></p>
            <Scelta scelta={scelta} scegli={setScelta} />
            <p className="lead"><Pila scelta={scelta} di={f => f.testo} /></p>
            <dl className="note">
              <div><dt>Testa</dt><dd><Pila scelta={scelta} di={f => f.testa} /></dd></div>
              <div><dt>Cuore</dt><dd><Pila scelta={scelta} di={f => f.cuore} /></dd></div>
              <div><dt>Fondo</dt><dd><Pila scelta={scelta} di={f => f.fondo} /></dd></div>
            </dl>
            <dl className="scheda">
              <div><dt>Scia</dt><dd><Pila scelta={scelta} di={f => f.scia} /></dd></div>
              <div><dt>Durata</dt><dd><Pila scelta={scelta} di={f => f.durata} /></dd></div>
              <div><dt>Prezzo</dt><dd><ShinyText color="#F5F1EC" shineColor={scelta.colore} speed={2.4} delay={1.6}>{PREZZO}</ShinyText></dd></div>
            </dl>
            <p className="piccolo">{FORMATO}</p>
            </div>
          </section>

          {!stretto && <>
          <Disco verso={1} />

          <section className="blocco largo" id="oggetto">
            <span className="eyebrow">L’oggetto</span>
            <h2 className="h2">Quattro pezzi</h2>
            {PEZZI.slice(0, 3).map(([f, t, d, righe, prop], i) => (
              <article className="pezzo" key={f}>
                <div className="pezzo-foto"><Ascii src={`${B}img/strati/${f}.webp`} proporzione={prop} /></div>
                <AnimatedContent className="pezzo-testo" distance={46} blur={10} duration={0.9} threshold={0.25}>
                  <b>&gt; 0{i + 1}/04</b>
                  <h3>{t}</h3>
                  <p>{d}</p>
                  <ul>{righe.map(r => <li key={r}>{r}</li>)}</ul>
                </AnimatedContent>
              </article>
            ))}
          </section>
          </>}

          {stretto ? (
            <section className="scatola" id="scatola">
              <span className="eyebrow"><Pila scelta={scelta} di={f => `La scatola · ${f.codice}`} /></span>
              <div className="scatola-foto">
                <Ascii key={scelta.id} src={`${B}img/scatole/${scelta.id}.webp`} alt={`La scatola di ${scelta.nome}`} proporzione={566 / 1010} />
              </div>
              <h2 className="scatola-nome" key={scelta.id}>{scelta.nome}</h2>
              <ul className="scatola-righe">
                <li>100 ml</li>
                <li>Extrait 32%</li>
                <li><Pila scelta={scelta} di={f => `dura ${f.durata}`} /></li>
              </ul>
              <p className="prezzo"><ShinyText color={scelta.colore} shineColor="#ffffff" speed={2.4} delay={1.4}>{PREZZO}</ShinyText></p>
              <Scelta scelta={scelta} scegli={setScelta} />
            </section>
          ) : <Vinile />}

          {!stretto && <section className="blocco largo" id="elisir">
            <span className="eyebrow">La collezione</span>
            <h2 className="h2">Tre elisir</h2>
            <ul className="elisir">
              {FRAGRANZE.map(f => (
                <li key={f.id}>
                  <button type="button" onClick={() => apri(f)} style={{ '--c': f.colore } as CSSProperties} aria-label={`${f.nome}: leggi i sentori`}>
                    <span className="el-foto">
                      {!fermo && <Suspense fallback={null}>
                        <GradientASCII className="el-sfondo" colors={[f.colore, '#0b0909', f.colore]} shape="rise" characters=" .:+*RE01" cellSize={11} mouseInteraction scrambleRadius={0.22} clickEffect="wave" intro={false} dpr={1}
                          fontFamily={'"JetBrains Mono", ui-monospace, monospace'} />
                      </Suspense>}
                      <img src={`${B}img/scatole/${f.id}.webp`} alt={`La scatola di ${f.nome}`} width={566} height={1010} loading="lazy" />
                    </span>
                    <span className="el-testo">
                      <b>{f.n} · {f.codice}</b>
                      <strong>{f.nome}</strong>
                      <em>{f.famiglia}</em>
                      <span>{f.motto}</span>
                      <i>{PREZZO}</i>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>}

        </div>

        {!stretto && <section className="sez" id="fine" ref={fine}>
          <div className="testo">
            <span className="eyebrow"><Pila scelta={scelta} di={f => `${f.nome} · ${f.codice}`} /></span>
            <h2 className="h2">Scegli<br />il tuo elisir.</h2>
            <p className="lead"><Pila scelta={scelta} di={f => f.motto} /></p>
            <p className="prezzo"><ShinyText color={scelta.colore} shineColor="#ffffff" speed={2.4} delay={1.4}>{PREZZO}</ShinyText><span>{FORMATO}</span></p>
            <Scelta scelta={scelta} scegli={setScelta} />
          </div>
        </section>}
      </main>

      <footer className="foot">
        <p className="foot-motto">Il potere del nuovo King non ha bisogno di muscoli.</p>
        <div className="foot-bands"><i /><i /><i /><i /><div className="ri"><div className="ri-riga"><p className="ri-nome"><b>©</b>Roccia Industries<span> · proprietà del nuovo King del Rap</span></p><nav className="ri-legali" aria-label="Note legali"><a href="termini.html">Termini</a><a href="privacy.html">Privacy</a></nav></div><ul className="ri-gemme">
            <li><a href="https://www.rocciamusic.com" style={{ '--g': '#28A833' } as CSSProperties} title="RocciaMusic.com · gemma del Tempo"><i />Music</a></li>
            <li><a href="https://rocciagames.com" style={{ '--g': '#E3000F' } as CSSProperties} title="RocciaGames.com · gemma della Realtà"><i />Games</a></li>
            <li><a href="https://rocciacards.com" style={{ '--g': '#47BCF6' } as CSSProperties} title="RocciaCards.com · gemma dello Spazio"><i />Cards</a></li>
            <li><a href="./" aria-current="page" style={{ '--g': '#A06BEB' } as CSSProperties} title="RocciaElixir.com · gemma del Potere"><i />Elixir</a></li>
            <li><a href="https://rocciakarats.com" style={{ '--g': '#FFD23F' } as CSSProperties} title="RocciaKarats.com · gemma della Mente"><i />Karats</a></li>
            <li><a href="https://rocciatech.com" style={{ '--g': '#F28C28' } as CSSProperties} title="RocciaTech.com · gemma dell'Anima"><i />Tech</a></li>
          </ul></div></div>
      </footer>
      </ClickSpark>
    </>
  )
}
