#!/usr/bin/env python3
"""mockups-printful.py — poe os mockups da Printful em merch/ (26 Dez 2026).

PARA QUE SERVE
  A Printful gera a fotografia da peca verdadeira (t-shirt Bella+Canvas,
  hoodie Gildan, folha A4) com o ficheiro de impressao do Frede. Vem em PNG
  com fundo transparente. Este script poe cada uma no mesmo fundo claro que
  a loja ja usava, com uma sombra leve de contacto (sem ela, a peca branca
  perde-se no fundo), e grava-a em merch/ com o nome de sempre. Depois
  corre-se o merch-fotos.py.

  Nao toca na arte nem na peca: so o que esta a volta. Os autocolantes ficam
  com os desenhos antigos: no mockup da Printful saem com metade do tamanho
  e perdem nitidez.

USO (da raiz do repositorio)
  python3 novo/tools/mockups-printful.py <pasta com tshirt-queen-black.png, ...>
  python3 novo/tools/merch-fotos.py
"""
import sys
from pathlib import Path
from PIL import Image, ImageFilter
import numpy as np

RAIZ = Path(__file__).resolve().parents[2]
LADO = 2000
CIMA, BAIXO = (237, 234, 227), (221, 216, 207)      # o degrade dos mockups de Setembro
OCUPA = {'tshirt': .86, 'hoodie': .86, 'print': .82}  # quanto do quadro a peca enche


def fundo():
    t = np.linspace(0, 1, LADO)[:, None, None]
    a = np.array(CIMA) * (1 - t) + np.array(BAIXO) * t
    return Image.fromarray(np.broadcast_to(a, (LADO, LADO, 3)).round().astype('uint8')).convert('RGBA')


def monta(png, ocupa):
    im = Image.open(png).convert('RGBA')
    alfa = im.getchannel('A')
    if alfa.getextrema()[0] > 0:
        raise SystemExit(f'{png.name}: fundo opaco; pede-o a Printful em PNG')
    im = im.crop(alfa.point(lambda v: 255 if v > 8 else 0).getbbox())
    e = LADO * ocupa / max(im.size)
    im = im.resize((round(im.width * e), round(im.height * e)), Image.LANCZOS)
    x, y = (LADO - im.width) // 2, (LADO - im.height) // 2
    mapa = Image.new('L', (LADO, LADO), 0)
    mapa.paste(im.getchannel('A').point(lambda v: v * 34 // 100), (x, y + 14))
    sombra = Image.new('RGBA', (LADO, LADO), (60, 52, 40, 0))
    sombra.putalpha(mapa.filter(ImageFilter.GaussianBlur(20)))
    f = fundo(); f.alpha_composite(sombra); f.alpha_composite(im, (x, y))
    return f.convert('RGB')


def main():
    pasta = Path(sys.argv[1])
    nomes = [f'{p}-{d}-{c}' for p in ('tshirt', 'hoodie') for d in ('queen', 'monk', 'sumo') for c in ('black', 'white')]
    nomes += [f'print-oc-0{n}' for n in (1, 2, 3)]
    falta = [n for n in nomes if not (pasta / f'{n}.png').exists()]
    if falta:
        raise SystemExit('faltam: ' + ', '.join(falta))
    for n in nomes:
        sai = RAIZ / 'merch' / ('oc-prints' if n.startswith('print') else 'drop-01') / f'{n}.jpg'
        monta(pasta / f'{n}.png', OCUPA[n.split('-')[0]]).save(sai, quality=90, optimize=True, progressive=True)
        print(sai.relative_to(RAIZ))
    # as capas de 800 px (campo `src` do CONFIG), com a mesma escolha de sempre
    for capa, n in (('tshirt', 'drop-01/tshirt-queen-black'), ('hoodie', 'drop-01/hoodie-monk-black'), ('print', 'oc-prints/print-oc-01')):
        Image.open(RAIZ / 'merch' / f'{n}.jpg').resize((800, 800), Image.LANCZOS).save(
            RAIZ / 'images' / 'merch' / f'{capa}.jpg', quality=84, optimize=True, progressive=True)


if __name__ == '__main__':
    main()
