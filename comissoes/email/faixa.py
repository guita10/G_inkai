"""faixa.py — a faixa do topo dos emails: o elenco de Survival of Kings sobre
ondas japonesas em azul claro (escolha do Frede, 26 Dez 2026, depois de ver o
preto, degrades, circulos e vinhetas: o cobalto cheio era forte demais).
    python3 comissoes/email/faixa.py    (na raiz; precisa do Pillow)"""
from PIL import Image, ImageDraw

L, A, N = 1200, 540, 4          # tamanho final; desenha-se 4x maior e reduz-se
CLARO, ONDA, R = (243, 244, 246), (222, 230, 245), 60

b = Image.new('RGB', (L * N, A * N), CLARO)
d = ImageDraw.Draw(b)
for j in range(20):
    for i in range(-1, 12):
        x, y = i * 2 * R + (R if j % 2 else 0), 70 + j * R / 2
        for n, q in enumerate((1, .76, .52, .28)):
            d.ellipse([v * N for v in (x - R * q, y - R * q, x + R * q, y + R * q)], fill=CLARO if n % 2 else ONDA)
b = b.resize((L, A), Image.LANCZOS).convert('RGBA')

c = Image.open('images/bg/cast-cut-1920.webp').convert('RGBA')
c = c.crop(c.getbbox())
c = c.resize((round(c.width * 500 / c.height), 500), Image.LANCZOS)
b.alpha_composite(c, ((L - c.width) // 2, A - 500 - 12))
b.convert('RGB').save('comissoes/email/faixa.jpg', quality=88, optimize=True)
