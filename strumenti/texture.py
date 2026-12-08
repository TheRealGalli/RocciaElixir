"""Texture costruite dalle immagini di Carlo: maschera del vetro del flacone (dalle zone lisce nere dell'albedo Seed3D) e vinile (solchi + etichetta col logo Roccia).
Uso: /usr/bin/python3 strumenti/texture.py"""
import os, numpy as np
from PIL import Image, ImageFilter, ImageDraw
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# --- vetro: 1 dove l'albedo è nero uniforme (pannelli lisci), 0 sulla roccia venata
a = Image.open(os.path.join(R, 'modelli/controllo/flacone-Image_0.png')).convert('L').resize((1024, 1024), Image.LANCZOS)
x = np.asarray(a).astype(np.float32) / 255
logo = x > 0.55
grande = np.asarray(Image.fromarray((x * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(40))).astype(np.float32) / 255
x2 = np.where(logo, 0.04, x)                                                           # il logo sta dentro un pannello: lo riempio di nero
liscio = np.asarray(Image.fromarray((x2 * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(np.float32) / 255
m = ((liscio < 0.105) & (grande < 0.30)).astype(np.uint8) * 255                        # nero uniforme, e non le zone bianche del collo
m = Image.fromarray(m).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(5))
# R = vetro trasparente (senza il logo, che resta opaco e bianco), G = tutto il pannello di vetro (logo compreso)
lg0 = Image.fromarray((logo * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1))
g_ = np.asarray(m).astype(np.float32) / 255; l_ = np.asarray(lg0).astype(np.float32) / 255 * g_
rgb = np.stack([g_ * (1 - l_), g_, np.zeros_like(g_)], -1)
Image.fromarray((rgb * 255).astype(np.uint8)).save(os.path.join(R, 'modelli/flacone-vetro.png'))
print('vetro: quota', round(float(np.asarray(m).mean() / 255), 3))
# --- vinile
N = 1024; c = N / 2
yy, xx = np.mgrid[0:N, 0:N]; r = np.hypot(xx - c, yy - c) / c
g = 0.045 + 0.02 * np.sin(r * 620) + 0.012 * np.sin(r * 173 + 1.3)
ang = np.arctan2(yy - c, xx - c)
g += 0.05 * np.clip(np.cos(ang * 2 + 0.6), 0, 1) ** 6 * (r > 0.36)                     # riflesso a ventaglio
g = np.where((r > 0.36) & (r < 0.40), 0.03, g); g = np.where(r > 0.97, 0.03, g)
img = np.stack([g, g, g], -1)
lab = r < 0.34
viola = np.array([0x5A, 0x2A, 0x98]) / 255
img[lab] = viola
im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
lg = Image.open(os.path.join(R, 'riferimenti/logo-roccia.jpeg')).convert('RGB')
la = np.asarray(lg).astype(np.float32) / 255
bianco = (la.min(-1) > 0.82).astype(np.uint8) * 255                                    # R e spada bianche sul quadrato azzurro
S = int(N * 0.36)
ms = Image.fromarray(bianco).resize((S, S), Image.LANCZOS)
im.paste(Image.new('RGB', (S, S), (255, 255, 255)), (int(c - S / 2), int(c - S / 2)), ms)
d = ImageDraw.Draw(im); d.ellipse([c - 9, c - 9, c + 9, c + 9], fill=(8, 8, 8))
im.save(os.path.join(R, 'modelli/vinile.jpg'), quality=90)
print('vinile ok')
