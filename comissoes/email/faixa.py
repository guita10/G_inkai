"""faixa.py — a faixa do topo dos emails: o elenco de Survival of Kings com o
墨 do logotipo atras, em azul claro (escolha do Frede, 26 Dez 2026, depois de
ver preto, degrades, circulos, vinhetas e ondas; o cobalto cheio era forte
demais). As personagens tapam parte do simbolo: ele sabe e quis assim.
    python3 comissoes/email/faixa.py    (na raiz; precisa do Pillow)
sumi.png e o contorno do images/logo.svg, branco sobre preto (a mascara)."""
from PIL import Image

L, A = 1200, 540
b = Image.new('RGBA', (L, A), (243, 244, 246, 255))

m = Image.open('comissoes/email/sumi.png').convert('L')
m = m.resize((round(m.width * 500 / m.height), 500), Image.LANCZOS)
b.paste(Image.new('RGBA', m.size, (200, 214, 240, 255)), ((L - m.width) // 2, 20), m)

c = Image.open('images/bg/cast-cut-1920.webp').convert('RGBA')
c = c.crop(c.getbbox())
c = c.resize((round(c.width * 500 / c.height), 500), Image.LANCZOS)
b.alpha_composite(c, ((L - c.width) // 2, A - 500 - 12))
b.convert('RGB').save('comissoes/email/faixa.jpg', quality=88, optimize=True)
