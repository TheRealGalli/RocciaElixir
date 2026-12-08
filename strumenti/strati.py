"""Strati per la versione a immagini del sito, ricavati dalle immagini di riferimento.
- dalla foto finale: base senza elsa (foto-base.jpg) ed elsa separata (foto-elsa.webp), per farla premere;
- dai pezzi su fondo grigio: scontorni con trasparenza per la vista smontata.
Uso: /usr/bin/python3 strumenti/strati.py   (Pillow, numpy)"""
import os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
U = os.path.join(R, 'img', 'strati'); os.makedirs(U, exist_ok=True)

# ---- foto finale: l'elsa sta su fondo nero sopra il tondo (bordo alto del tondo a y = TAGLIO)
TAGLIO, GAMBO = 368, (418, 478)          # sotto TAGLIO resta mobile solo il mozzicone di lama, che entra nel tondo
RET = (320, 90, 575, 386)                # riquadro dell'elsa nella foto
f = Image.open(os.path.join(R, 'riferimenti/bottiglia-finale.jpg')).convert('RGB')
a = np.asarray(f).copy()
e = a[RET[1]:RET[3], RET[0]:RET[2]].copy()
alfa = np.zeros(e.shape[:2], np.uint8); alfa[:TAGLIO - RET[1]] = 255
alfa[TAGLIO - RET[1]:, GAMBO[0] - RET[0]:GAMBO[1] - RET[0]] = 255
Image.fromarray(np.dstack([e, alfa])).save(os.path.join(U, 'foto-elsa.webp'), quality=92)
a[RET[1]:TAGLIO, RET[0]:RET[2]] = (2, 2, 2)
Image.fromarray(a).save(os.path.join(U, 'foto-base.jpg'), quality=92)

# ---- scontorni: riempimento dal bordo sul fondo grigio uniforme
def scontorna(nome, ritaglio=None, soglia=14, uscita=None, lato=900, solo_centro=False, via_chiaro_sotto=None):
    im = Image.open(os.path.join(R, 'riferimenti/pezzi', nome + '.jpg')).convert('RGB')
    if ritaglio: im = im.crop(ritaglio)
    w, h = im.size
    m = im.copy()
    CH = (255, 0, 255)
    for p in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
        if m.getpixel(p) != CH: ImageDraw.floodfill(m, p, CH, thresh=soglia)
    x = np.asarray(m); fondo = (x[..., 0] == 255) & (x[..., 1] == 0) & (x[..., 2] == 255)
    if via_chiaro_sotto:                                   # riflesso chiaro del piano sotto l'oggetto: via
        lum = np.asarray(im.convert('L')); yy = np.arange(h)[:, None] > via_chiaro_sotto * h
        fondo |= yy & (lum > 105)
    if solo_centro:                                        # tiene solo la macchia collegata al centro (via i puntini sparsi)
        b = Image.fromarray(((~fondo) * 255).astype(np.uint8)).copy(); ImageDraw.floodfill(b, (w // 2, h // 2), 128)
        fondo = np.asarray(b) != 128
    al = Image.fromarray(((~fondo) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    o = Image.fromarray(np.dstack([np.asarray(im), np.asarray(al)]))
    bb = al.point(lambda v: 255 if v > 8 else 0).getbbox(); o = o.crop(bb)
    if max(o.size) > lato: o.thumbnail((lato, lato), Image.LANCZOS)
    o.save(os.path.join(U, (uscita or nome) + '.webp'), quality=90)
    print(nome, 'ritaglio', bb, '->', o.size, 'fondo', round(float(fondo.mean()), 3))

scontorna('elsa'); scontorna('tondo')
scontorna('flacone', soglia=48, solo_centro=True, via_chiaro_sotto=0.8); scontorna('vinile', soglia=48, lato=1200, solo_centro=True)      # oggetti neri: soglia larga, il fondo ha una sfumatura
scontorna('pompa', ritaglio=(470, 236, 690, 372), soglia=30)                    # solo il corpo: il disco in alto è il tondo; il tubicino lo disegna il sito
