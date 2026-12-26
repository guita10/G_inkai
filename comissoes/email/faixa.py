"""faixa.py — a faixa do topo dos emails: tres originais 4:5, inteiros, no preto do site.
    python3 comissoes/email/faixa.py    (na raiz; precisa do Pillow)"""
from PIL import Image

OBRAS, G = ['the-witch', 'angela', 'oc'], 24
w = (1200 - G * 4) // 3
h = w * 5 // 4
b = Image.new('RGB', (1200, h + 2 * G), (3, 4, 7))
for i, n in enumerate(OBRAS):
    im = Image.open(f'images/{n}.jpg').convert('RGB')
    assert abs(im.width / im.height - .8) < .005, f'{n} nao e 4:5: ficava deformada'
    b.paste(im.resize((w, h), Image.LANCZOS), (G + i * (w + G), G))
b.save('comissoes/email/faixa.jpg', quality=86, optimize=True)
