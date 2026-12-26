"""faz.py — os dois emails desenhados: o aviso (para o Frede) e a aceitacao (para o cliente).

O de aceitacao e o que a tarefa diaria das comissoes envia desde 26 Dez 2026: ela
descarrega este ficheiro e as duas imagens de um commit fixo (com o sha256), por
isso mudar aqui NAO muda o email; e preciso atualizar o prompt da tarefa.
O aviso (para o Frede) ainda e so proposta.

    python3 comissoes/email/faz.py <pasta-de-saida>      # aviso.html e aceite.html, com dados de exemplo

Tabelas e estilos em cada elemento porque o Gmail deita fora o resto. As duas
imagens vao dentro do email (cid:att0 = logo.png, cid:att1 = faixa.jpg): o
conector do Gmail apaga imagens com endereco. A faixa e o elenco de Survival of Kings sobre
o 墨 (escolha do Frede, 26 Dez 2026); faixa.py redesenha-a. Sem morada nem cidade no rodape
(CLAUDE.md, §9.2); precos nunca aqui, so {preco}.
A app Gmail do iPad do Frede mostrou o icone partido no lugar das imagens; no
telemovel e no browser aparecem (26 Dez 2026). Versao sem imagens: commit 7113088.
Sem links no email do cliente: o conector do Gmail troca-os por google.com/url e
quem toca ve um aviso de redirecionamento (Frede, telemovel, 26 Dez 2026). O guia
vai em PDF anexado, e o rodape diz o site e o Instagram em texto."""
import html, json, pathlib, sys

SANS = "font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;"
SERIF = "font-family:Georgia,'Times New Roman',serif;"


def linha(k, v):
    return f'<tr><td width="34%" style="font-size:14px;line-height:22px;color:#565B64;padding:8px 12px 8px 0;vertical-align:top">{k}</td><td style="font-size:16px;line-height:24px;padding:8px 0;vertical-align:top">{html.escape(v)}</td></tr>'


def p(t):
    return f'<p style="font-size:16px;line-height:26px;margin:0 0 18px">{t}</p>'


def botao(t, url):
    return f'<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 28px"><tr><td bgcolor="#1558C9" style="border-radius:2px"><a href="{url}" style="display:inline-block;padding:14px 26px;font-size:16px;line-height:20px;font-weight:bold;color:#FFFFFF;text-decoration:none">{t}</a></td></tr></table>'


def quadro(linhas):
    return f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#F3F4F6" style="margin:0 0 28px"><tr><td style="padding:14px 20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">{"".join(linhas)}</table></td></tr></table>'


def email(lingua, titulo, corpo, rodape):
    return f'''<!DOCTYPE html><html lang="{lingua}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:0;background:#E6E8EC">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#E6E8EC"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#FFFFFF" style="max-width:600px">
<tr><td bgcolor="#F3F4F6"><img src="cid:att1" width="600" height="270" alt="Guita_Ink" style="display:block;width:100%;height:auto;border:0"></td></tr>
<tr><td style="{SANS}color:#030407;padding:36px 32px 12px"><h1 style="{SERIF}font-size:30px;line-height:36px;font-weight:bold;margin:0 0 20px">{titulo}</h1>{corpo}</td></tr>
<tr><td align="center" style="{SANS}color:#030407;padding:24px 32px 36px"><img src="cid:att0" width="48" height="48" alt="Guita_Ink" style="display:block;border:0;margin:0 auto 12px">
<p style="{SERIF}font-size:18px;line-height:24px;font-weight:bold;margin:0 0 8px">Guita_Ink</p>
<p style="font-size:14px;line-height:22px;color:#565B64;margin:0">{rodape}</p></td></tr>
</table></td></tr></table></body></html>'''


LINKS = '<a href="https://guitaink.com" style="color:#1558C9">guitaink.com</a> &nbsp;·&nbsp; <a href="https://instagram.com/guita_ink" style="color:#1558C9">@guita_ink</a>'


def aviso(d):
    campos = [('Formato', d['formato']), ('Personagem', d['personagem']), ('Referências', d['refs']), ('Pose', d['pose']), ('Cores', d['cores']), ('Data', d['data']), ('Uso comercial', d['uso']), ('Língua', d['lingua']), ('Email', d['email'])]
    return email('pt', f'Novo pedido de {html.escape(d["nome"])}', quadro([linha(k, v or 'Não indicou') for k, v in campos]) + botao('Abrir no Notion', d['notion']), LINKS)


# sem o endereco do site: o Gmail transforma-o num link que passa pelo google.com/url
RODAPE_TEXTO = '@guita_ink'

# o texto e o do comissoes/email-onboarding.md, palavra por palavra; se mudar la, muda aqui
T = {
    'pt': dict(titulo='A tua comissão está aceite', ola='Olá', obrigado='Obrigado pela confiança. A tua comissão está aceite e já tem lugar na fila.',
               formato='Formato', valor='Valor', prazo='Prazo estimado',
               guia='Segue em anexo um guia curto com o processo todo: as quatro etapas, o que acontece em cada uma, como funcionam os pagamentos e as alterações.',
               passo='O próximo passo é meu: entro em contacto contigo para validar a comissão com a informação que me enviaste, para termos a certeza de que estamos os dois alinhados e podemos dar início à comissão.',
               refs='Se entretanto te lembrares de mais alguma referência, manda. Nunca é demais.', fim='Até já,<br>Frede'),
    'en': dict(titulo='Your commission is confirmed', ola='Hi', obrigado='Thank you for trusting me with this. Your commission is confirmed and has a place in the queue.',
               formato='Format', valor='Price', prazo='Estimated timeline',
               guia='I have attached a short guide to the whole process: the four stages, what happens at each one, and how payments and revisions work.',
               passo='The next step is mine: I will get in touch to confirm the commission against the information you sent, so we are both aligned and can get started on it.',
               refs='If you remember any more references in the meantime, send them over. There is no such thing as too many.', fim='Talk soon,<br>Frede'),
}


TUDO = 'Headshot / Bust'
METADE = ('Half Body', 'Full Body', 'Character Sheet')
PAGAMENTO = {
    'pt': dict(tudo='Depois dessa validação, envio-te um link para pagares a peça de uma vez só, antes de começar. É com esse pagamento que a peça entra em produção: começo pelo esboço e envio-to para aprovares. Daí em diante só avanço depois do teu OK em cada etapa, para podermos corrigir cedo se algo não for como imaginavas.',
               metade='Depois dessa validação, começo pelo esboço e envio-to para aprovares. Quando o aprovares, envio-te um link para pagares metade do valor; a outra metade fica para antes de te enviar o ficheiro final. Daí em diante só avanço depois do teu OK em cada etapa, para podermos corrigir cedo se algo não for como imaginavas.',
               outro='Depois dessa validação, combinamos o pagamento como o guia explica para o teu formato, e começo pelo esboço, que te envio para aprovares. Daí em diante só avanço depois do teu OK em cada etapa, para podermos corrigir cedo se algo não for como imaginavas.'),
    'en': dict(tudo='Once that is settled, I will send you a link to pay for the piece in one go, before I start. That payment is what puts the piece into production: I start with the sketch and send it over for your approval. From there I only move on once you have said yes to each stage, so we can fix things early if anything is off.',
               metade='Once that is settled, I start with the sketch and send it over for your approval. When you approve it, I will send you a link to pay half of the price; the other half comes before I send you the final file. From there I only move on once you have said yes to each stage, so we can fix things early if anything is off.',
               outro='Once that is settled, we will sort out payment as the guide explains for your format, and I start with the sketch, which I send over for your approval. From there I only move on once you have said yes to each stage, so we can fix things early if anything is off.'),
}
MESES = {'pt': 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(),
         'en': 'January February March April May June July August September October November December'.split()}


def preco_txt(v, lingua):
    if v in (None, ''):
        return ''
    v = float(v)
    t = str(int(v)) if v == int(v) else f'{v:.2f}'
    return t.replace('.', ',') if lingua == 'pt' else t


def prazo_txt(v, lingua):
    if not v:
        return ''
    a, m, d = (int(x) for x in v[:10].split('-'))
    return f'{d} de {MESES["pt"][m - 1]} de {a}' if lingua == 'pt' else f'{d} {MESES["en"][m - 1]} {a}'


def aceite(c):
    """c = os campos do cartao: nome, idioma (PT/EN), produto, preco (numero), prazo (AAAA-MM-DD);
    qualquer um pode vir vazio. Devolve (assunto, html, texto simples)."""
    lingua = 'en' if (c.get('idioma') or '').upper() == 'EN' else 'pt'
    t, nome, produto = T[lingua], (c.get('nome') or '').strip(), (c.get('produto') or '').strip()
    preco, prazo = preco_txt(c.get('preco'), lingua), prazo_txt(c.get('prazo'), lingua)
    # campo vazio no cartao, a linha sai; as tres vazias, sai o quadro inteiro
    campos = [(k, v) for k, v in ((t['formato'], produto), (t['valor'], preco and preco + ' €'), (t['prazo'], prazo)) if v]
    pag = PAGAMENTO[lingua]['tudo' if produto == TUDO else 'metade' if produto in METADE else 'outro']
    ola = f'{t["ola"]} {nome},' if nome else t['ola'] + ','
    corpo = (p(html.escape(ola)) + p(t['obrigado']) + (quadro([linha(k, v) for k, v in campos]) if campos else '')
             + p(t['guia']) + p(t['passo']) + p(pag) + p(t['refs']) + p(t['fim']))
    blocos = [ola, t['obrigado']] + (['\n'.join(f'{k}: {v}' for k, v in campos)] if campos else []) + [
        t['guia'], t['passo'], pag, t['refs'], t['fim'].replace('<br>', '\n'), 'Guita_Ink · frederico@guitaink.com · @guita_ink']
    return t['titulo'] + ' · Guita_Ink', email(lingua, t['titulo'], corpo, RODAPE_TEXTO), '\n\n'.join(blocos) + '\n'


if __name__ == '__main__':
    if sys.argv[1] == '--cliente':      # faz.py --cliente dados.json <pasta>: o que a tarefa diaria corre
        s = pathlib.Path(sys.argv[3])
        assunto, h, txt = aceite(json.loads(pathlib.Path(sys.argv[2]).read_text(encoding='utf-8')))
        (s / 'email.html').write_text(h, encoding='utf-8')
        (s / 'email.txt').write_text(txt, encoding='utf-8')
        print(assunto)
        sys.exit()
    s = pathlib.Path(sys.argv[1])
    ex = dict(nome='Ana Exemplo', formato='Half Body', personagem='Uma cavaleira de capa vermelha e espada de prata', refs='', pose='De frente, a olhar por cima do ombro', cores='Azul-escuro e vermelho', data='', uso='Não', lingua='PT', email='ana@exemplo.pt', notion='https://www.notion.so')
    (s / 'aviso.html').write_text(aviso(ex), encoding='utf-8')
    for f, c in (('aceite', dict(nome='Ana', idioma='PT')), ('aceite-en', dict(nome='Anna', idioma='EN'))):
        (s / (f + '.html')).write_text(aceite(dict(c, produto='Half Body', preco=0, prazo='2027-02-15'))[1].replace('>0 €<', '>00 €<'), encoding='utf-8')
