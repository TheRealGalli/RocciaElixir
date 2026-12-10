/* Le tre fragranze. `giro`, `sat` e `luce` ricolorano il liquido della foto (che nasce rosso ambra) con un filtro:
   vetro, acciaio e logo sono grigi e non cambiano. Il vinile sotto resta sempre viola. */
export type Fragranza = {
  id: string; n: string; codice: string; nome: string; colore: string; rgb: string; giro: number; sat: number; luce: number
  famiglia: string; motto: string; testo: string; testa: string; cuore: string; fondo: string; scia: string; durata: string
}
export const PREZZO = '248,80 €'
export const FORMATO = '100 ml · Extrait de Parfum · 32%'
export const FRAGRANZE: Fragranza[] = [
  {
    id: 'brace', n: '01', codice: 'RE-01', nome: 'Brace', colore: '#FF6A1A', rgb: '255,214,180', giro: 0, sat: 1, luce: 1,
    famiglia: 'Ambrato minerale affumicato',
    motto: 'Qualcosa che brucia dentro la pietra.',
    testo: 'Apre secca e fredda, come una scintilla su pietra focaia: pepe di Timut e arancia sanguinella passata sulla fiamma. Poi si scalda. Mirra tostata e un caramello nero, salato, senza niente di goloso. Il fondo è ambra minerale e cedro carbonizzato, con un accordo di vinile caldo che resta sulla pelle fino al giorno dopo.',
    testa: 'Pepe di Timut, sanguinella bruciata, pietra focaia',
    cuore: 'Mirra tostata, caramello nero salato, rosa metallica',
    fondo: 'Ambra minerale, cedro carbonizzato, vinile caldo, cuoio',
    scia: 'Enorme', durata: '14 ore',
  },
  {
    id: 'tiranno', n: '02', codice: 'RE-02', nome: 'Tiranno', colore: '#46D96E', rgb: '190,255,205', giro: 98, sat: .8, luce: .92,
    famiglia: 'Fougère metallica verde',
    motto: 'Ferro freddo, mantello verde, nessuna pietà.',
    testo: 'Apre amara e tagliente: galbano, foglia di fico spezzata, una nota ozonica che sa di aria prima del temporale. Nel cuore assenzio e vetiver, tenuti rigidi da un accordo di ferro freddo. Il fondo è muschio di quercia, cuoio verde e incenso: una fougère classica rifatta in armatura.',
    testa: 'Galbano, foglia di fico, ozono',
    cuore: 'Assenzio, vetiver, ferro freddo',
    fondo: 'Muschio di quercia, cuoio verde, incenso',
    scia: 'Tagliente', durata: '12 ore',
  },
  {
    id: 'corona', n: '03', codice: 'RE-03', nome: 'Corona', colore: '#A06BEB', rgb: '226,204,255', giro: 252, sat: 1.05, luce: 1.3,
    famiglia: 'Iris scuro e oud',
    motto: 'Vola come un disco. Pesa come una roccia.',
    testo: 'Apre scura e fruttata: ribes nero, prugna gelata, pepe di Sichuan che pizzica. Il cuore è burro d’iris, cipriato e freddo, con violetta e lavanda affumicata. Sotto, oud pulito, vaniglia nera e ambra grigia: lussuosa, mai dolce.',
    testa: 'Ribes nero, prugna gelata, pepe di Sichuan',
    cuore: 'Burro d’iris, violetta, lavanda affumicata',
    fondo: 'Oud, vaniglia nera, ambra grigia',
    scia: 'Avvolgente', durata: '16 ore',
  },
]
/* I pezzi, uno per uno: [file, nome, frase, righe di scheda, proporzione del riquadro] */
export const PEZZI: [string, string, string, string[], number][] = [
  ['elsa', 'Elsa', 'Il tappo è il pulsante. Non si sfila: si preme con due dita sulla guardia.', ['acciaio satinato', 'corsa 9 mm', 'foro al centro della guardia'], .73],
  ['tondo', 'Sigillo', 'Ghiera fissa, tornita dal pieno. Tiene ferma la lama e nasconde la pompa.', ['inciso RE-01', 'non gira, non si toglie'], 1.46],
  ['flacone', 'Flacone', 'Un guscio nero fumé, stampato a forma di roccia spaccata. Dalle crepe passa la luce del liquido.', ['resina fumé', '100 ml', 'ogni roccia identica'], .74],
  ['vinile', 'Vinile', 'Cosa c’è inciso in questo vinile non lo sa nessuno. Il nuovo King l’ha fatto forgiare con la gemma del potere.', ['33 giri', 'contenuto: ignoto', 'gemma del potere'], 1.71],
]
