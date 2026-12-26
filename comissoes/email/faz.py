"""faz.py — os dois emails desenhados: o aviso (para o Frede) e a aceitacao (para o cliente).

PROPOSTA de 26 Dez 2026: a tarefa das comissoes ainda NAO os usa.

    python3 comissoes/email/faz.py <pasta-de-saida>      # aviso.html e aceite.html, com dados de exemplo

Tabelas e estilos em cada elemento porque o Gmail deita fora o resto.
SEM IMAGENS desde 26 Dez 2026: iam dentro do email (cid:), chegavam inteiras,
mas a app Gmail do iPad do Frede mostrava o icone partido; e o conector do
Gmail apaga as imagens com endereco. O selo e o caracter 墨 escrito, em cima
de azul. A faixa que ele escolheu fica guardada (faixa.py, faixa.jpg).
Sem morada nem cidade no rodape (CLAUDE.md, 9.2); precos nunca aqui."""
import html, pathlib, sys

SANS = "font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;"
SERIF = "font-family:Georgia,'Times New Roman',serif;"
SELO = "font-family:'Hiragino Mincho ProN','Yu Mincho','Noto Serif CJK JP',serif;background:#1558C9;color:#FFFFFF;text-align:center;font-weight:bold;"


def linha(k, v):
    return f'<tr><td width="34%" style="font-size:14px;line-height:22px;color:#565B64;padding:8px 12px 8px 0;vertical-align:top">{k}</td><td style="font-size:16px;line-height:24px;padding:8px 0;vertical-align:top">{html.escape(v)}</td></tr>'


def p(t):
    return f'<p style="font-size:16px;line-height:26px;margin:0 0 18px">{t}</p>'


def botao(t, url):
    return f'<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 28px"><tr><td bgcolor="#1558C9" style="border-radius:2px"><a href="{url}" style="display:inline-block;padding:14px 26px;font-size:16px;line-height:20px;font-weight:bold;color:#FFFFFF;text-decoration:none">{t}</a></td></tr></table>'


def quadro(linhas):
    return f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#F3F4F6" style="margin:0 0 28px"><tr><td style="padding:14px 20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">{"".join(linhas)}</table></td></tr></table>'


def email(lingua, titulo, corpo, rodape):
    lema = {'pt': 'Ilustração e design de personagens', 'en': 'Illustration and character design'}[lingua]
    return f'''<!DOCTYPE html><html lang="{lingua}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:0;background:#E6E8EC">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#E6E8EC"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#FFFFFF" style="max-width:600px">
<tr><td align="center" bgcolor="#C8D6F0" style="padding:36px 32px 32px;color:#030407"><div style="{SELO}width:72px;height:72px;line-height:72px;font-size:46px;border-radius:19px;margin:0 auto 14px">墨</div>
<div style="{SERIF}font-size:26px;line-height:32px;font-weight:bold">Guita_Ink</div>
<div style="{SANS}font-size:14px;line-height:22px">{lema}</div></td></tr>
<tr><td style="{SANS}color:#030407;padding:36px 32px 12px"><h1 style="{SERIF}font-size:30px;line-height:36px;font-weight:bold;margin:0 0 20px">{titulo}</h1>{corpo}</td></tr>
<tr><td align="center" style="{SANS}color:#030407;padding:24px 32px 36px"><p style="{SERIF}font-size:18px;line-height:24px;font-weight:bold;margin:0 0 8px">Guita_Ink</p>
<p style="font-size:14px;line-height:22px;color:#565B64;margin:0">{rodape}</p></td></tr>
</table></td></tr></table></body></html>'''


LINKS = '<a href="https://guitaink.com" style="color:#1558C9">guitaink.com</a> &nbsp;·&nbsp; <a href="https://instagram.com/guita_ink" style="color:#1558C9">@guita_ink</a>'


def aviso(d):
    campos = [('Formato', d['formato']), ('Personagem', d['personagem']), ('Referências', d['refs']), ('Pose', d['pose']), ('Cores', d['cores']), ('Data', d['data']), ('Uso comercial', d['uso']), ('Língua', d['lingua']), ('Email', d['email'])]
    return email('pt', f'Novo pedido de {html.escape(d["nome"])}', quadro([linha(k, v or 'Não indicou') for k, v in campos]) + botao('Abrir no Notion', d['notion']), LINKS)


def aceite(d):
    return email('pt', 'A tua comissão está aceite', p(f'Olá {html.escape(d["nome"])},') + p('Obrigado pela confiança. A tua comissão está aceite e já tem lugar na fila.')
        + quadro([linha('Formato', d['formato']), linha('Valor', d['preco'] + ' €'), linha('Prazo estimado', d['prazo'])])
        + p('Deixo-te aqui um guia curto com o processo todo: as quatro etapas, o que acontece em cada uma, como funcionam os pagamentos e as alterações.')
        + botao('Abrir o guia', d['guia']) + p('Partilhei-o com este endereço, por isso abre com a conta que estás a usar.')
        + p('O próximo passo é meu: entro em contacto contigo para validar a comissão com a informação que me enviaste, para termos a certeza de que estamos os dois alinhados e podemos dar início à comissão.')
        + p(d['pagamento']) + p('Se entretanto te lembrares de mais alguma referência, manda. Nunca é demais.') + p('Até já,<br>Frede'), LINKS)


if __name__ == '__main__':
    s = pathlib.Path(sys.argv[1])
    ex = dict(nome='Ana Exemplo', formato='Half Body', personagem='Uma cavaleira de capa vermelha e espada de prata', refs='', pose='De frente, a olhar por cima do ombro', cores='Azul-escuro e vermelho', data='', uso='Não', lingua='PT', email='ana@exemplo.pt', notion='https://www.notion.so')
    (s / 'aviso.html').write_text(aviso(ex), encoding='utf-8')
    (s / 'aceite.html').write_text(aceite(dict(nome='Ana', formato='Half Body', preco='00', prazo='15 de fevereiro de 2027', guia='https://drive.google.com', pagamento='Depois dessa validação, começo pelo esboço e envio-to para aprovares. Quando o aprovares, envio-te um link para pagares metade do valor; a outra metade fica para antes de te enviar o ficheiro final. Daí em diante só avanço depois do teu OK em cada etapa, para podermos corrigir cedo se algo não for como imaginavas.')), encoding='utf-8')
