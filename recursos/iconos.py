"""Genera los iconos de la PWA: cambia el fondo azul marino por #0c0909 conservando el halo."""
import sys, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(src).convert('RGB')).astype(float)
bg = np.median(np.concatenate([im[:40].reshape(-1,3), im[-40:].reshape(-1,3), im[:,:40].reshape(-1,3)]), 0)
nuevo = np.array([12, 9, 9.])
# El halo es luz sumada al fondo: cuanto menos luz tiene el pixel, más fondo queda debajo.
luz = np.clip(np.maximum(im[...,0]-bg[0], im[...,1]-bg[1]), 0, 255)
peso = np.clip(1 - luz/90, 0, 1)[...,None]
res = np.clip(im + peso*(nuevo-bg), 0, 255)
azul = (im[...,2] > im[...,0]+4) & (luz < 40)          # sombras azuladas alrededor del dibujo
res[azul] = np.minimum(res[azul], nuevo+luz[azul][:,None])
full = Image.fromarray(res.astype('uint8'))
print('fondo original', bg)
s = full.size[0]
for n in (192, 512): full.resize((n,n), Image.LANCZOS).save(f'{out}/maskable-{n}.png', optimize=True)
m = int(s*.10); corte = full.crop((m, m-40, s-m, s-m-40))
for n in (192, 512): corte.resize((n,n), Image.LANCZOS).save(f'{out}/icono-{n}.png', optimize=True)
corte.resize((180,180), Image.LANCZOS).save(f'{out}/apple-touch-icon.png', optimize=True)
corte.resize((48,48), Image.LANCZOS).save(f'{out}/favicon.png', optimize=True)
