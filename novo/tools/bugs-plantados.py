"""bugs-plantados.py — prova que o verify.mjs apanha o que diz apanhar.

Copia o site novo para uma pasta de trabalho, estraga UMA coisa de cada vez
(um preco numa comissao, uma moldura a cortar a obra, um ID do Shopify
trocado, um texto diferente do site atual...) e confirma que o verify.mjs
falha, e falha no teste certo. Um teste que nunca falhou nao prova nada.

    python3 novo/tools/bugs-plantados.py . /tmp/plantado          # todos
    python3 novo/tools/bugs-plantados.py . /tmp/plantado 3 10     # so esses

A pasta de trabalho tem de se chamar "plantado" e ficar FORA do repositorio:
o script apaga-a e volta a cria-la a cada bug. O site verdadeiro nunca e
tocado. Demora uns 15 minutos (cada bug abre um browser)."""
import os, shutil, subprocess, sys, pathlib

raiz = pathlib.Path(sys.argv[1]).resolve()
trab = pathlib.Path(sys.argv[2]).resolve()
novo = raiz / 'novo'
# tudo o que vai para o ar, menos as pastas (que entram como atalhos): todas as
# paginas, o CSS, o JS, o robots e o sitemap. Lido da pasta, para uma pagina nova
# nunca ficar de fora (ficou, a 17 Nov 2026, e cada bug "escapava" por isso).
FICHEIROS = sorted(f.name for f in novo.iterdir() if f.is_file() and (f.suffix in ('.html', '.css', '.js', '.txt', '.xml') or f.name == '_headers'))


def copia():
    if trab.exists():
        shutil.rmtree(trab)
    trab.mkdir(parents=True)
    for f in FICHEIROS:
        shutil.copy(novo / f, trab / f)
    for d in ['images', 'fonts']:
        os.symlink(raiz / d, trab / d)
    os.symlink(novo / 'mini', trab / 'mini')


def troca(f, a, b, vezes=1):
    p = trab / f
    s = p.read_text(encoding='utf-8')
    assert s.count(a) >= 1, (f, a[:60])
    p.write_text(s.replace(a, b, vezes), encoding='utf-8')


BUGS = [
    ('paridade EN/PT partida (uma chave so em EN)', lambda: troca('dados.js', 'heroRole: "Illustration and character design"', 'heroRole: "Illustration and character design", soEmIngles: "x"'), 'paridade EN/PT'),
    ('um travessao num texto', lambda: troca('dados.js', 'Drawn & built by hand.', 'Drawn — built by hand.'), 'travessao'),
    ('um preco numa comissao', lambda: troca('dados.js', 'Head and shoulders, fully rendered.', 'Head and shoulders, fully rendered. From 40 €.'), 'comissoes'),
    # so "cover" nao corta nada nas folhas (cada moldura tem a proporcao da sua imagem); o bug a serio e a moldura ter outra proporcao
    ('as seis molduras a cortar a obra (quadradas, cover)', lambda: (troca('site.css', '.fr img{width:100%;height:100%;object-fit:contain}', '.fr img{width:100%;height:100%;object-fit:cover}'),
                                                                     troca('site.css', '.sheet.six .fr{aspect-ratio:4/5}', '.sheet.six .fr{aspect-ratio:1}')), 'cortada'),
    ('o palco a cortar a obra (cover)', lambda: troca('site.css', 'width:100%;height:100%;object-fit:contain;opacity:0', 'width:100%;height:100%;object-fit:cover;opacity:0'), 'inteira no primeiro ecra'),
    ('um numero errado no dims.js', lambda: troca('dims.js', '"aki": {"w":1280', '"aki": {"w":1281'), 'dims.js bate'),
    ('uma coisa mais larga que o ecra', lambda: troca('site.css', '.chips{display:flex;flex-wrap:wrap;gap:8px}', '.chips{display:flex;flex-wrap:nowrap;gap:8px}'), 'transborda'),
    ('a folga da barra de volta a pagina (scroll-padding)', lambda: troca('site.css', 'html{scroll-behavior:smooth;', 'html{scroll-padding-top:88px;scroll-behavior:smooth;'), 'focar um botao da barra'),
    ('apontar sem a pausa de 140 ms', lambda: troca('site.js', 'if (a) t = setTimeout(() => faz(a), 140);', 'if (a) faz(a);'), 'o caminho ate ela'),
    ('apontar com pointerover (a pagina a rolar troca a peca)', lambda: troca('site.js', "el.addEventListener('pointermove', e => {", "el.addEventListener('pointerover', e => {"), 'rolar a pagina'),
    ('um ID de variante trocado', lambda: troca('dados.js', '60968526905678', '60968526905679'), 'checkout do Shopify'),
    ('o tamanho ja escolhido', lambda: troca('site.js', "checked: !o.pick && i === 0", "checked: i === 0"), 'tamanho nao vem escolhido'),
    ('um texto do site atual mudado', lambda: troca('dados.js', 'Tell me what you have in mind', 'Tell me what you want'), 'esta igual no dados.js'),
    ('uma obra a menos', lambda: troca('dados.js', 'label: "Angela"', 'label: "Angel"'), 'esta igual no dados.js'),
    ('uma transicao que nao desliga com movimento reduzido', lambda: troca('site.css', '  *,*::before,*::after{transition:none!important;animation:none!important}', '  *,*::before,*::after{animation:none!important}'), 'movimento reduzido'),
    ('o site a abrir claro', lambda: troca('index.html', '<html lang="en" data-theme="dark" data-page="home">', '<html lang="en" data-theme="light" data-page="home">'), 'abre no escuro'),
    ('uma etiqueta de leitor de ecra so em ingles', lambda: troca('site.js', "'data-ta': 'a11yTheme' }", "'aria-label': 'Switch theme', text: '◐' }"), 'leitores de ecra'),
    ('fan art com oferta no JSON-LD', lambda: troca('site.js', "const o = { '@type': 'ImageObject', name: a.label,", "const o = { '@type': 'ImageObject', offers: { price: 10 }, name: a.label,"), 'sem nenhuma oferta'),
    ('um pedido a outro servidor', lambda: troca('index.html', '<link rel="stylesheet" href="site.css">', '<link rel="stylesheet" href="site.css">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">'), 'outro servidor'),
    ('texto cinzento a mais (contraste)', lambda: troca('site.css', '--bone-dim:#9BA0AA;', '--bone-dim:#4A4E57;'), 'contraste'),
    ('um botao pequeno demais para o dedo', lambda: troca('site.css', '.tool{font-family:var(--f-body);font-size:.875rem;font-weight:500;min-width:44px;height:44px;', '.tool{font-family:var(--f-body);font-size:.875rem;font-weight:500;min-width:30px;height:30px;'), '44px'),
    ('o botao direito volta a guardar imagens', lambda: troca('site.js', "document.addEventListener('contextmenu', e => { if (eImagem(e)) e.preventDefault(); });", ''), 'nao se guardam'),
    ('o toque longo volta a oferecer "Guardar"', lambda: troca('site.css', 'img{-webkit-touch-callout:none;', 'img{'), 'Guardar'),
    ('um robo de IA esquecido no robots.txt', lambda: troca('robots.txt', 'User-agent: GPTBot\nDisallow: /\n\n', ''), 'robots.txt'),
    # o telemovel (19 Nov 2026)
    ('um :hover fora do bloco do rato (fica preso no toque)', lambda: troca('site.css', '.back{display:inline-block;', '.back:hover{color:var(--bone)}\n.back{display:inline-block;'), 'com um rato'),
    ('o zoom desligado', lambda: troca('index.html', 'viewport-fit=cover">', 'viewport-fit=cover, maximum-scale=1">'), 'ampliar com os dedos'),
    ('a barra de baixo tapa o fim da pagina', lambda: troca('site.css', '  body{padding-bottom:var(--tabs)}\n', ''), 'nao fica debaixo da barra'),
    ('cinco colunas iguais na barra de baixo ("Commissions" nao cabe)', lambda: troca('site.css', '.nav a{flex:1 1 auto;min-width:44px;', '.nav a{flex:1 1 0;min-width:0;'), 'cada palavra inteira'),
    ('a parede do telemovel sem os nomes', lambda: troca('site.js', 'list: () => todas.filter(cabe), titulos: true', 'list: () => todas.filter(cabe)'), 'grelha certa'),
    ('a capa de um projeto duas vezes no telemovel', lambda: troca('site.js', 'cf.hidden = !p.rows;', 'cf.hidden = false;'), 'capa aparece uma vez'),
    ('a barra de estado nao segue o tema', lambda: troca('site.js', "        if (m) m.setAttribute('content', getComputedStyle(r).getPropertyValue('--void').trim());\n", ''), 'barra de estado'),
    ('escolher o desenho e a cor nao troca a foto do merch', lambda: troca('site.js', '        if (!m.foto) return;\n        const e = esc0(m);', '        if (m.foto) return;\n        const e = esc0(m);'), 'Monk e branco'),
    ('uma combinacao de desenho e cor sem fotografia', lambda: troca('dados.js', 'foto: "tshirt-{design}-{colour}"', 'foto: "tshirt-{design}-{colour}-x"'), 'a sua miniatura'),
    ('#constructor volta a rebentar a pagina (a chave herdada de Object)', lambda: troca('site.js', 'Object.prototype.hasOwnProperty.call(antigos, h) ? antigos[h] : null', 'antigos[h]'), '#constructor'),
    ('um cesto guardado com "constructor" volta a partir a loja', lambda: troca('site.js', 'const VARIANTES = Object.create(null);', 'const VARIANTES = {};'), 'cesto guardado'),
    # as estatisticas (Google Analytics, 14 Dez 2026): cada bug e uma promessa quebrada ao visitante, ou um numero que deixaria de se medir
    ('o Google carrega antes de o visitante escolher', lambda: troca('site.js', "        if (v === 'sim') liga();\n        else if (v === null && !sinal()) mostra(false);", "        liga();\n        if (v === null && !sinal()) mostra(false);"), 'nada vai para o Google antes de escolher'),
    ('recusar carrega o Google na mesma', lambda: troca('site.js', "      if (v === 'sim') liga(); else desliga();", "      liga();"), 'recusar: o aviso sai'),
    ('o Global Privacy Control do browser ignorado', lambda: troca('site.js', "const sinal = () => navigator.globalPrivacyControl === true ||", "const sinal = () => false && navigator.globalPrivacyControl === true ||"), 'Global Privacy Control: sem aviso'),
    ('sem link no rodape para retirar o consentimento', lambda: troca('site.js', "      if (EST.ativo) nota.append(", "      if (false) nota.append("), 'link do rodape'),
    ('anuncios e perfis aceites por defeito (ad_storage granted)', lambda: troca('site.js', "ad_storage: 'denied', ad_user_data", "ad_storage: 'granted', ad_user_data"), 'o consentimento vai antes da configuracao'),
    ('o cesto deixa de medir add_to_cart', lambda: troca('site.js', "guardaCesto(); R.cesto(); EST.cesto(id);", "guardaCesto(); R.cesto();"), 'add_to_cart'),
    ('o snippet do Google escrito na pagina (carrega sem pedir)', lambda: troca('index.html', '<link rel="stylesheet" href="site.css">', '<link rel="stylesheet" href="site.css">\n<script async src="https://www.googletagmanager.com/gtag/js?id=G-TEST123456"></script>'), 'o Google Analytics nao esta escrito'),
    ('retirar o consentimento deixa os cookies _ga', lambda: troca('site.js', "filter(n => /^_ga(_|$)|^_gid$|^_gat/.test(n))", "filter(n => /^nunca$/.test(n))"), 'retirar o consentimento: o Google desliga-se'),
    ('o aviso tapa a barra de baixo no telemovel', lambda: troca('site.css', "  .consent{left:0;right:0;bottom:var(--tabs);", "  .consent{left:0;right:0;bottom:0;"), 'nao tapa a barra de baixo'),
    ('aceitar mais vistoso que recusar (botao cheio so num)', lambda: troca('site.js', "h('button', { class: 'btn line', type: 'button', id, 'data-t': id,", "h('button', { class: 'btn ' + (v === 'sim' ? 'fill' : 'line'), type: 'button', id, 'data-t': id,"), 'dois botoes iguais'),
    # a loja fechada e o telemovel (26 Dez 2026)
    ('a loja fechada ainda deixa comprar', lambda: troca('site.js', "C.shopOpen ? [h('div', { class: 'buy' }, [bt, msg])] : []", "[h('div', { class: 'buy' }, [bt, msg])]"), 'nem caminho para o Shopify'),
    ('a loja fechada aceita um cesto guardado de antes', lambda: troca('site.js', "    if (!C.shopOpen) return [];", "    "), 'nem caminho para o Shopify'),
    ('a peca da abertura encostada a esquerda no telemovel', lambda: troca('site.css', '  .hero-m,.hero-cap{margin-inline:auto}\n', ''), 'estao ao centro'),
    ('o distintivo das comissoes cai para a linha de baixo', lambda: troca('site.css', '  .page-title{font-size:clamp(2rem,10vw,2.75rem);column-gap:10px}\n', ''), 'na mesma linha'),
    ('o _headers perde um cabecalho de seguranca', lambda: troca('_headers', '  X-Frame-Options: DENY\n', ''), 'o _headers vai no site'),
    # o formulario do pedido (26 Dez 2026)
    ('o Netlify deixa de reconhecer o formulario', lambda: troca('pedido.html', ' data-netlify="true"', ''), 'que o Netlify regista'),
    ('um pedido que falhou diz que foi enviado', lambda: troca('site.js', "      if (!ok) {\n        msg", "      if (false) {\n        msg"), 'se o envio falhar diz-se'),
    ('o email mal escrito passa', lambda: troca('site.js', "|| x.validity.valid)) return false;", "|| true)) return false;"), 'email mal escrito'),
    ('mudar de lingua apaga o que foi escrito', lambda: troca('site.js', "    if (f._liga) { limpa();", "    if (f._liga) { f.reset(); limpa();"), 'mudar de lingua a meio'),
    ('uma etiqueta do formulario vazia no html (a resposta perde-se no email do Netlify)', lambda: troca('pedido.html', '>Personagem</span>', '></span>'), 'etiqueta ja vem escrita'),
    ('o assunto do aviso sem o nome do cliente', lambda: troca('site.js', "[tx('mailSubject'), $('#f-Nome').value.trim(), ", "[tx('mailSubject'), "), 'a lingua e o assunto'),
    # a critica do Impeccable (27 Dez 2026)
    ('recarregar apaga o que foi escrito no pedido', lambda: troca('site.js', "if (c) certo(c); guarda(); });", "if (c) certo(c); });"), 'recarregar ou sair e voltar'),
    ('o rascunho fica guardado depois de enviado', lambda: troca('site.js', "sessionStorage.removeItem(RASC)", "0"), 'o rascunho apaga-se'),
    ('a peca da abertura encolhe com as barras do Safari', lambda: troca('site.css', 'max(400px,calc((100svh', 'max(200px,calc((100svh'), 'ocupa a largura da coluna'),
    ('tocar num formato nao o escolhe no pedido', lambda: troca('site.js', "$('input', s.closest('label')).checked = true;", ''), 'com esse formato escolhido'),
    ('o formato do endereco desfaz a escolha feita depois', lambda: troca('site.js', "u.searchParams.delete('formato');", ''), 'com esse formato escolhido'),
    # a revisao com a UI UX Pro Max (30 Dez 2026)
    ('a mensagem de falha fica atras da barra de baixo', lambda: troca('site.js', " mostra('#pedPorEmail');", ''), 'acima da barra de baixo'),
    ('a dica das referencias desliga-se ao escrever', lambda: troca('site.js', "      if (!e) return; ", "      if (!e) { dentro(c).forEach(x => x.removeAttribute('aria-describedby')); return; } "), 'o que fazer com imagens'),
    ('a loja fechada sem o caminho para o Instagram', lambda: troca('site.js', "$('#shopFollow').hidden = C.shopOpen;", ''), 'onde sai o aviso'),
    ('o distintivo da loja na letra dos titulos', lambda: troca('site.css', '.badge{display:inline-block;font-family:var(--f-body);', '.badge{display:inline-block;'), 'na letra dos outros'),
    # a privacidade (1 Jan 2027)
    ('a privacidade fala do Google sem ele estar ligado', lambda: troca('site.js', "(s.so === 'ga' && !EST.ativo) || ", ''), 'a do Google so com o Google ligado'),
    ('o rodape sem o caminho para a privacidade', lambda: troca('site.js', "h('a', { id: 'footPriv',", "h('i', { id: 'footPriv', hidden: true,"), 'todas as paginas levam a privacidade'),
    ('o site guarda uma coisa nova sem a privacidade o dizer', lambda: troca('site.js', "const PAG = ", "const NOVA = 'gi-visitas', PAG = "), 'o que fica no browser'),
    ('o aviso do Google sem link para a privacidade', lambda: troca('site.js', "h('p', { class: 'consent-mais' }, [h('a',", "h('p', { class: 'consent-mais' }, [h('i',"), 'o aviso leva a privacidade'),
]

PARTES = [1, 1, 1, 3, 3, 1, 4, 3, 3, 3, 6, 6, 2, 2, 7, 7, 7, 3, 1, 4, 4, 3, 1, 1, 1, 1, 4, 4, 4, 5, 7, 6, 6, 3, 6,
          8, 8, 8, 8, 8, 8, 1, 8, 8, 8, 6, 6, 4, 6, 1, 6, 6, 6, 6, 6, 6, 6, 6, 4, 6, 6, 6, 6, 6, 6, 6, 6, 6, 8]      # em que parte do verify.mjs cada bug e apanhado
assert len(PARTES) == len(BUGS)
assert trab.name == 'plantado' and raiz not in trab.parents and trab != raiz, 'a pasta de trabalho tem de se chamar "plantado" e ficar fora do repositorio'
so = sys.argv[3:]
apanhados = 0
for i, (nome, estraga, esperado) in enumerate(BUGS):
    if so and str(i) not in so:
        continue
    copia()
    estraga()
    r = subprocess.run(['node', str(novo / 'tools' / 'verify.mjs'), '--rapido', '--so', str(PARTES[i]), '--pasta', str(trab), '--atual', str(raiz)], capture_output=True, text=True)
    falhas = [l.strip() for l in r.stdout.splitlines() if '✗' in l]
    bate = [l for l in falhas if esperado in l]
    ok = r.returncode == 1 and bool(bate)
    apanhados += ok
    print(('APANHADO ' if ok else 'ESCAPOU  ') + f'[{i}] {nome}')
    print('          ' + (bate[0][:150] if bate else f'(saiu com {r.returncode}; falhas: ' + ' | '.join(f[:70] for f in falhas[:3]) + ')'))
    sys.stdout.flush()
print(f'\n{apanhados} de {len(BUGS) if not so else len(so)} bugs plantados foram apanhados')
if trab.exists():
    shutil.rmtree(trab)
