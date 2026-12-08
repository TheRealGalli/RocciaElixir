import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF, useTexture } from '@react-three/drei'
// Versione 3D della scena (modelli Seed3D, vetro e liquido in tempo reale). Parcheggiata: il sito ora usa Strati.tsx.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const M = (f: string) => `${import.meta.env.BASE_URL}modelli/${f}`

/* Misure del montaggio, in unità del flacone (alto 1,9: da y −1 a y 0,9). Ricavate dal render finale di riferimento. */
const TONDO_S = 0.33, TONDO_Y = 0.96
const ELSA_S = 0.48, ELSA_Y = 1.334, CORSA = 0.07
const UGELLO = new THREE.Vector3(0, ELSA_Y - 0.33 * ELSA_S, 0.075)

/* Tappe dello scroll: p = posizione (0 → 1), una per sezione della pagina. lato = dove sta la bottiglia (−1 sinistra, 1 destra). */
type Tappa = { p: number; lato: number; esploso: number; livello: number; z: number; y: number; giro: number }
const TAPPE: Tappa[] = [
  { p: 0.0, lato: 1, esploso: 0, livello: 1, z: 8.8, y: 0.38, giro: -0.4 },
  { p: 0.25, lato: -1, esploso: 1, livello: 0, z: 13.2, y: 0.95, giro: 0.35 },
  { p: 0.39, lato: 0.2, esploso: 0, livello: 0, z: 8.8, y: 0.38, giro: -0.1 },
  { p: 0.5, lato: 1, esploso: 0, livello: 1, z: 8.8, y: 0.38, giro: -0.35 },
  { p: 0.75, lato: 0.75, esploso: 0, livello: 1, z: 4.4, y: 1.22, giro: -1.0 },
  { p: 1.0, lato: -1, esploso: 0, livello: 1, z: 8.8, y: 0.38, giro: 0.4 },
]
const liscia = (t: number) => t * t * (3 - 2 * t)
function tappa(p: number): Tappa {
  let i = 0
  while (i < TAPPE.length - 2 && p > TAPPE[i + 1].p) i++
  const a = TAPPE[i], b = TAPPE[i + 1]
  const t = liscia(THREE.MathUtils.clamp((p - a.p) / (b.p - a.p), 0, 1))
  const m = (k: keyof Tappa) => a[k] + (b[k] - a[k]) * t
  return { p, lato: m('lato'), esploso: m('esploso'), livello: m('livello'), z: m('z'), y: m('y'), giro: m('giro') }
}

function Ambiente() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl)
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.45
    return () => { env.dispose(); pm.dispose() }
  }, [gl, scene])
  return null
}

/* Flacone: il modello Seed3D diventa vetro vero. Le zone lisce (maschera, canale R) lasciano passare la luce: vetro fumé,
   lucido, con spessore; il logo (dentro il pannello ma fuori dal canale R) e la roccia restano opachi. */
function useFlacone() {
  const { scene } = useGLTF(M('flacone.glb'))
  const vetro = useTexture(M('flacone-vetro.png'))
  return useMemo(() => {
    vetro.flipY = false
    vetro.colorSpace = THREE.NoColorSpace; vetro.needsUpdate = true
    const o = scene.clone(true)
    o.traverse((n: any) => {
      if (!n.isMesh) return
      const v = n.material as THREE.MeshStandardMaterial
      const mat = new THREE.MeshPhysicalMaterial({
        map: v.map, normalMap: v.normalMap, roughnessMap: v.roughnessMap, metalness: 0, roughness: 1,
        transmission: 1, transmissionMap: vetro, thickness: 0.32, ior: 1.46,
        attenuationColor: new THREE.Color('#8a7a72'), attenuationDistance: 1.6, envMapIntensity: 1.1, side: THREE.DoubleSide,
      })
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uVetro = { value: vetro }
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vPosOgg;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPosOgg = position;')
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform sampler2D uVetro; varying vec3 vPosOgg;')
          .replace('#include <map_fragment>', `#include <map_fragment>
            vec2 vt2 = texture2D(uVetro, vMapUv).rg;
            float vt = vt2.r;
            vec3 roccia = pow(diffuseColor.rgb, vec3(1.5)) * 0.2 * (1.0 - 0.96 * step(0.8985, vPosOgg.y));
            diffuseColor.rgb = mix(roccia, mix(diffuseColor.rgb, vec3(0.86, 0.84, 0.84), vt), vt2.g);`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(max(roughnessFactor, 0.62), 0.06, vt2.g);')
      }
      n.material = mat
    })
    return o
  }, [scene, vetro])
}

/* Cavità interna: il liquido sta in un flacone a spigoli arrotondati dentro la roccia di vetro. La maglia è piena;
   il frammento scarta ciò che sta sopra il pelo, e le facce interne viste da sopra fanno da superficie del liquido. */
const CAV = { l: 1.02, h: 1.5, p: 0.36, y: -0.1 }
function Liquido({ livello, tempo, cam, onda }: { livello: { value: number }; tempo: { value: number }; cam: { value: THREE.Vector3 }; onda: { value: THREE.Vector2 } }) {
  const geo = useMemo(() => { const g = new RoundedBoxGeometry(CAV.l, CAV.h, CAV.p, 6, 0.13); g.translate(0, CAV.y, 0); return g }, [])
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uLivello: livello, uTempo: tempo, uCam: cam, uOnda: onda, uBase: { value: CAV.y - CAV.h / 2 }, uAlt: { value: CAV.h } },
    vertexShader: `varying vec3 vP; varying vec3 vN;
      void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uLivello, uTempo, uBase, uAlt; uniform vec3 uCam; uniform vec2 uOnda; varying vec3 vP; varying vec3 vN;
      void main(){
        float lv = uLivello * 0.84;
        float quota = (vP.y - uBase) / uAlt + dot(vP.xz, uOnda) + 0.004 * sin(vP.x * 11.0 + uTempo * 1.7) + 0.003 * sin(vP.z * 19.0 - uTempo * 2.3);
        if (quota > lv || uLivello < 0.002) discard;
        vec3 sg = normalize(vP - uCam);
        vec3 col;
        if (gl_FrontFacing) {
          vec3 pd = vP + sg * 0.16;                                            // dentro il volume, lungo lo sguardo
          float cuore = 1.0 - clamp(length(vec2(pd.x * 1.25, (pd.y + 0.5) * 0.95)), 0.0, 1.0);
          col = mix(vec3(0.05, 0.0015, 0.0), vec3(0.42, 0.03, 0.002), smoothstep(0.0, 0.55, cuore));
          col = mix(col, vec3(1.0, 0.42, 0.07), pow(cuore, 2.6));
          col += vec3(1.0, 0.75, 0.3) * pow(cuore, 9.0) * 0.5;
          col *= 0.5 + 0.5 * smoothstep(lv, lv - 0.5, quota);                  // più scuro verso il pelo
          float bordo = pow(1.0 - abs(dot(normalize(vN), -sg)), 2.2);
          col *= 1.0 - 0.7 * bordo;
          col += vec3(0.7, 0.2, 0.04) * smoothstep(0.014, 0.0, lv - quota) * 0.5;   // menisco
        } else {
          float r = length(vP.xz * vec2(1.0, 2.6));
          col = mix(vec3(0.5, 0.09, 0.012), vec3(0.16, 0.012, 0.0), smoothstep(0.0, 0.6, r));   // superficie vista da sopra
        }
        gl_FragColor = vec4(col * 2.3 * (1.0 + 0.06 * sin(uTempo * 1.3)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), [livello, tempo, cam, onda])
  return <mesh geometry={geo} material={mat} renderOrder={-1} />
}

function useModello(file: string) {
  const { scene } = useGLTF(M(file))
  return useMemo(() => {
    const o = scene.clone(true)
    o.traverse((n: any) => { if (n.isMesh) { n.material = n.material.clone(); n.material.envMapIntensity = 1.5 } })
    return o
  }, [scene])
}

/* Nebbia dello spruzzo: particelle additive che escono dall'ugello nella guardia. */
const N = 1100
function Nebbia({ attiva }: { attiva: { current: number } }) {
  const punti = useRef<THREE.Points>(null!)
  const dati = useMemo(() => ({
    pos: new Float32Array(N * 3), col: new Float32Array(N * 3), vel: new Float32Array(N * 3),
    vita: new Float32Array(N).fill(0), dur: new Float32Array(N).fill(1), prossima: 0,
  }), [])
  const sprite = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 64
    const g = c.getContext('2d')!; const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(c)
  }, [])
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05)
    const { pos, col, vel, vita, dur } = dati
    let daFare = Math.round(attiva.current * 2400 * dt)
    for (let i = 0; i < N; i++) {
      if (vita[i] <= 0) {
        if (daFare > 0) {
          daFare--
          const k = (dati.prossima++) % N; void k
          const a = Math.random() * Math.PI * 2, r = Math.pow(Math.random(), 0.6) * 0.55
          pos[i * 3] = UGELLO.x; pos[i * 3 + 1] = UGELLO.y; pos[i * 3 + 2] = UGELLO.z
          const v = 2.6 + Math.random() * 1.6
          vel[i * 3] = Math.cos(a) * r * v; vel[i * 3 + 1] = Math.sin(a) * r * v * 0.8; vel[i * 3 + 2] = v
          dur[i] = 0.7 + Math.random() * 0.9; vita[i] = dur[i]
        } else { col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0; continue }
      }
      vita[i] -= dt
      const f = Math.pow(0.08, dt)
      vel[i * 3] *= f; vel[i * 3 + 1] = vel[i * 3 + 1] * f - 0.18 * dt; vel[i * 3 + 2] *= f
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt
      const t = Math.max(vita[i] / dur[i], 0), l = t * t * 0.075
      col[i * 3] = l; col[i * 3 + 1] = l * 0.62; col[i * 3 + 2] = l * 0.34
    }
    const g = punti.current.geometry
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true
  })
  return (
    <points ref={punti} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[dati.pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[dati.col, 3]} />
      </bufferGeometry>
      <pointsMaterial map={sprite} size={0.42} sizeAttenuation vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}

function Bottiglia({ scroll, fermo }: { scroll: { current: number }; fermo: boolean }) {
  const livello = useMemo(() => ({ value: 1 }), [])
  const tempo = useMemo(() => ({ value: 0 }), [])
  const cam = useMemo(() => ({ value: new THREE.Vector3(0, 0, 8) }), [])
  const onda = useMemo(() => ({ value: new THREE.Vector2() }), [])
  const molla = useRef({ x: 0, vx: 0, z: 0, vz: 0, px: 0, pg: 0 })
  const flacone = useFlacone()
  const elsa = useModello('elsa.glb')
  const tondo = useModello('tondo.glb')
  const vinileTex = useTexture(M('vinile.jpg'))
  useMemo(() => { vinileTex.colorSpace = THREE.SRGBColorSpace; vinileTex.anisotropy = 8; vinileTex.needsUpdate = true }, [vinileTex])
  const gruppo = useRef<THREE.Group>(null!), gElsa = useRef<THREE.Group>(null!), gTondo = useRef<THREE.Group>(null!)
  const gPompa = useRef<THREE.Group>(null!), gVinile = useRef<THREE.Group>(null!), luce = useRef<THREE.PointLight>(null!)
  const spruzzo = useRef(0)
  const { camera, size } = useThree()

  useFrame((st, dt) => {
    const t = st.clock.elapsedTime
    tempo.value = t
    const k = tappa(scroll.current)
    const stretto = size.width / size.height < 0.9
    livello.value = k.livello
    // pressione dell'elsa: ciclo automatico nella sezione dello spruzzo
    const inSpruzzo = scroll.current > 0.66 && scroll.current < 0.86
    const c = (t % 2.4) / 2.4
    const giu = inSpruzzo ? (c < 0.07 ? c / 0.07 : c < 0.2 ? 1 : c < 0.34 ? 1 - (c - 0.2) / 0.14 : 0) : 0
    spruzzo.current = inSpruzzo && c > 0.05 && c < 0.2 ? 1 : 0
    const e = k.esploso
    gElsa.current.position.y = ELSA_Y + e * 1.3 - liscia(giu) * CORSA
    gTondo.current.position.y = TONDO_Y + e * 0.82
    gPompa.current.position.y = 0.9 + e * 0.42
    gVinile.current.position.y = -1.012 - e * 0.42
    gVinile.current.rotation.y = t * 0.35
    luce.current.intensity = 1.1 * k.livello
    const g = gruppo.current
    g.rotation.y = k.giro * (stretto ? 0.6 : 1) + (fermo ? 0 : Math.sin(t * 0.45) * 0.07)
    const larghezza = 2 * Math.tan((camera as THREE.PerspectiveCamera).fov * Math.PI / 360) * k.z * (size.width / size.height)
    g.position.x = stretto ? 0 : k.lato * larghezza * 0.21
    const z = stretto ? k.z * (k.esploso > 0.5 ? 1.25 : 1.32) : k.z
    camera.position.set(0, k.y + (stretto ? -0.55 * (z / 8.8) : 0.25), z)
    camera.lookAt(0, k.y + (stretto ? -0.55 * (z / 8.8) : 0), 0)
    // onda del liquido: una molla smorzata spinta dagli spostamenti e dalle rotazioni della bottiglia
    const m = molla.current, h = Math.min(dt, 0.05)
    const spintaX = (g.position.x - m.px) / Math.max(h, 0.001) * 0.05 + (g.rotation.y - m.pg) / Math.max(h, 0.001) * 0.045
    m.px = g.position.x; m.pg = g.rotation.y
    m.vx += (-m.x * 60 - m.vx * 3.2 + THREE.MathUtils.clamp(spintaX, -1.2, 1.2) * 9) * h; m.x += m.vx * h
    m.vz += (-m.z * 48 - m.vz * 3.0 + THREE.MathUtils.clamp(spintaX, -1.2, 1.2) * 4) * h; m.z += m.vz * h
    onda.value.set(THREE.MathUtils.clamp(m.x, -0.16, 0.16), THREE.MathUtils.clamp(m.z, -0.1, 0.1))
    g.updateWorldMatrix(true, false)
    cam.value.copy(camera.position); g.worldToLocal(cam.value)
  })

  return (
    <group ref={gruppo}>
      <Liquido livello={livello} tempo={tempo} cam={cam} onda={onda} />
      <primitive object={flacone} />
      <pointLight ref={luce} position={[0, -0.3, 0.9]} color="#ff5a14" distance={4.5} decay={1.6} />
      <group ref={gTondo} position={[0, TONDO_Y, 0]} scale={TONDO_S}><primitive object={tondo} /></group>
      <group ref={gElsa} position={[0, ELSA_Y, 0]} scale={ELSA_S}><primitive object={elsa} /></group>
      {/* pompa e tubicino: provvisori, in attesa del modello definitivo. A riposo stanno dentro il flacone e si vedono attraverso il vetro */}
      <group ref={gPompa} position={[0, 0.9, 0]}>
        <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.022, 0.022, 0.16, 20]} /><meshStandardMaterial color="#5a5d60" metalness={1} roughness={0.35} /></mesh>
        <mesh position={[0, 0.012, 0]}><cylinderGeometry args={[0.16, 0.16, 0.024, 40]} /><meshStandardMaterial color="#3c3f42" metalness={1} roughness={0.4} /></mesh>
        <mesh position={[0, -0.1, 0]}><cylinderGeometry args={[0.075, 0.075, 0.2, 32]} /><meshStandardMaterial color="#44474a" metalness={1} roughness={0.38} /></mesh>
        <mesh position={[0, -0.25, 0]}><cylinderGeometry args={[0.06, 0.05, 0.12, 32]} /><meshStandardMaterial color="#8d949a" roughness={0.25} metalness={0.2} /></mesh>
        <mesh position={[0.05, -1.02, 0]} rotation={[0, 0, 0.07]}><cylinderGeometry args={[0.012, 0.012, 1.4, 12]} /><meshStandardMaterial color="#b9a79b" roughness={0.3} /></mesh>
      </group>
      <group ref={gVinile} position={[0, -1.012, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.2, 96]} /><meshPhysicalMaterial map={vinileTex} roughness={0.6} metalness={0} envMapIntensity={0.25} specularIntensity={0.22} /></mesh>
        <mesh position={[0, -0.012, 0]}><cylinderGeometry args={[1.2, 1.2, 0.022, 96, 1, true]} /><meshStandardMaterial color="#0a0a0a" roughness={0.4} /></mesh>
        <mesh position={[0, -0.024, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[1.2, 96]} /><meshStandardMaterial color="#090909" roughness={0.45} /></mesh>
      </group>
      <Nebbia attiva={spruzzo} />
    </group>
  )
}

export default function Scena({ scroll, fermo, pronto }: { scroll: { current: number }; fermo: boolean; pronto: () => void }) {
  return (
    <Canvas className="scena" dpr={[1, 1.75]} camera={{ fov: 30, near: 0.1, far: 60, position: [0, 0.6, 8.8] }} gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.setClearColor('#060505'); gl.toneMappingExposure = 1.05 }}>
      <Ambiente />
      <directionalLight position={[-4, 3.5, -5]} intensity={2.2} color="#9fc4ff" />
      <directionalLight position={[3.5, 4, 5]} intensity={1.1} color="#fff1e2" />
      <Suspense fallback={null}>
        <Bottiglia scroll={scroll} fermo={fermo} />
        <Pronto fatto={pronto} />
      </Suspense>
    </Canvas>
  )
}
function Pronto({ fatto }: { fatto: () => void }) { useEffect(() => { fatto() }, [fatto]); return null }

useGLTF.preload(M('flacone.glb')); useGLTF.preload(M('elsa.glb')); useGLTF.preload(M('tondo.glb'))
