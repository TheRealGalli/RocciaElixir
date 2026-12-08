// Scontorna il soggetto di una foto con Vision di macOS (lo stesso motore di "Copia soggetto").
// Uso: osascript -l JavaScript strumenti/scontorna.js ingresso.jpg uscita.png [intera]   ("intera": non ritaglia attorno al soggetto)
ObjC.import('Vision'); ObjC.import('CoreImage'); ObjC.import('AppKit')
function run(a) {
  const ci = $.CIImage.imageWithContentsOfURL($.NSURL.fileURLWithPath(a[0]))
  const h = $.VNImageRequestHandler.alloc.initWithCIImageOptions(ci, $.NSDictionary.dictionary)
  const r = $.VNGenerateForegroundInstanceMaskRequest.alloc.init
  if (!h.performRequestsError($.NSArray.arrayWithObject(r), null)) return 'richiesta fallita'
  if (!r.results.count) return 'nessun soggetto'
  const o = r.results.objectAtIndex(0)
  const buf = o.generateMaskedImageOfInstancesFromRequestHandlerCroppedToInstancesExtentError(o.allInstances, h, a[2] !== "intera", null)
  const rep = $.NSBitmapImageRep.alloc.initWithCIImage($.CIImage.imageWithCVPixelBuffer(buf))
  rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $.NSDictionary.dictionary).writeToFileAtomically(a[1], true)
  return 'ok ' + rep.pixelsWide + 'x' + rep.pixelsHigh
}
