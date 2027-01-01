#!/usr/bin/env node
/* copia-dados.cjs — volta a escrever o novo/dados.js a partir do site atual.

   PARA QUE SERVE
     Enquanto os dois sites existirem lado a lado, o site ATUAL e quem manda no
     conteudo (index.html e loja.html, o CONFIG de cada um). Este script le os
     dois, junta-os num so ficheiro e escreve o novo/dados.js, sem tocar numa
     palavra. Corre-o sempre que o conteudo do site atual mudar (arte nova,
     um texto, um preco do merch), e a seguir o novo/tools/imagens.py:

         node novo/tools/copia-dados.cjs
         python3 novo/tools/imagens.py

     O que o site novo tem A MAIS (sete textos e as filas do baralho) vive aqui
     em baixo, em `novo` e em `rows`. No fim o script prova que o ficheiro
     escrito diz o mesmo que as paginas atuais; se nao disser, para com erro.

     Se um dia o site novo substituir o atual, este script deixa de fazer
     sentido: apaga-se, e o dados.js passa a ser o unico sitio do conteudo. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const NOVO = path.dirname(__dirname), RAIZ = path.dirname(NOVO);
/* le o objeto `const CONFIG = {...}` de dentro de uma pagina do site atual */
function tira(file, name) {
  const s = fs.readFileSync(file, 'utf8');
  const i = s.indexOf('const ' + name + ' =') >= 0 ? s.indexOf('const ' + name + ' =') : s.indexOf('const ' + name + '=');
  if (i < 0) throw new Error('nao encontrei ' + name + ' em ' + file);
  let j = s.indexOf('{', i), d = 0, k = j, str = null;
  for (; k < s.length; k++) {
    const c = s[k];
    if (str) { if (c === '\\') { k++; continue; } if (c === str) str = null; continue; }
    if (c === '"' || c === "'" || c === '`') { str = c; continue; }
    if (c === '/' && s[k + 1] === '/') { k = s.indexOf('\n', k); continue; }
    if (c === '/' && s[k + 1] === '*') { k = s.indexOf('*/', k) + 1; continue; }
    if (c === '{') d++;
    if (c === '}') { d--; if (d === 0) break; }
  }
  return vm.runInNewContext('(' + s.slice(j, k + 1) + ')');
}
const I = tira(path.join(RAIZ, 'index.html'), 'CONFIG'), L = tira(path.join(RAIZ, 'loja.html'), 'CONFIG');
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// os campos que as duas paginas partilham tem de ser iguais antes de os juntar
for (const k of ['artistName', 'realName', 'email', 'instagram', 'commissionsOpen', 'tiers', 'shopOpen']) if (!eq(I[k], L[k])) throw new Error('difere: ' + k);
/* o ID do Google Analytics (G-XXXXXXXXXX) e so do site novo: o site atual nao o tem.
   Volta a escrever-se o que ja esta no dados.js, para o script nao o apagar. */
let analyticsId = '';
try {
  const w0 = {}; vm.runInNewContext(fs.readFileSync(path.join(NOVO, 'dados.js'), 'utf8'), { window: w0 });
  analyticsId = ((w0.CONFIG || {}).analytics || {}).id || '';
} catch (e) { /* primeira vez: sem ID */ }
if (analyticsId && !/^G-[A-Z0-9]{6,12}$/.test(analyticsId)) throw new Error('o ID do Google Analytics tem de ser como G-XXXXXXXXXX: ' + analyticsId);
/* as pecas de cada formato na pagina das comissoes (29 Dez 2026). So originais (CLAUDE.md 9.1).
   As fichas nao estao na parede, por isso trazem aqui o nome */
const EXEMPLOS = {
  headshot: [{ src: 'images/geisha.jpg', label: 'Geisha' }],
  half: [{ src: 'images/the-witch.jpg', label: 'The Witch' }],
  full: [{ src: 'images/angela.jpg', label: 'Angela' }],
  /* ficha de SoK: o Reeeborn concordou (o Frede confirmou-o a 29 Dez 2026). So uma, a pedido do Frede */
  sheet: [{ src: 'images/sheet-arti.jpg', label: 'Arti, Survival of Kings' }],
};
const i18n = {};
for (const lang of ['en', 'pt']) {
  const a = I.i18n[lang], b = L.i18n[lang];
  for (const k in b) if (k in a && !eq(a[k], b[k])) throw new Error(`i18n difere (${lang}): ${k}`);
  i18n[lang] = { ...a, ...b };
}
const novo = {
  en: { stageLabel: 'Selected piece', stageOpen: 'View larger', projNotFound: 'Project not found',
        otherProjects: 'Other projects', seriesOf: 'Pieces in this project', a11ySkipContent: 'Skip to content',
        shopSoon: 'Opening soon', shopFollow: 'I will say on Instagram when it opens.', shopFollowBtn: 'Follow on Instagram',
        contactForm: 'For commissions, use the form on the commissions page: it asks what I need to know to reply. For collabs or publishing, email is fastest; for everything else, Instagram.',
        pedido: { intro: 'Tell me what you have in mind. I reply by email with the price and the timeline.', optional: '(optional)',
          format: 'Which format would you like?', name: 'Your name', email: 'Your email', character: 'The character: who they are and what they look like', refs: 'Reference links', refsHint: 'Have images instead? Send them when I reply by email.',
          pose: 'Pose or framing', colours: 'Colours or mood', date: 'Any date you need it by', commercial: 'Is it for commercial use?', yes: 'Yes', no: 'No',
          send: 'Send request', sending: 'Sending...', pickFormat: 'Choose a format.', missing: 'Fill in this field.', badEmail: 'Check the email address.',
          failed: 'The request could not be sent. Try again, or send it by email: what you wrote goes with it.', byEmail: 'Send it by email',
          privacy: 'I use what you write here only to reply and to work on your commission. The form is delivered by Netlify, which hosts this site.',
          okTitle: 'Request sent', okText: 'Thank you. I will reply by email with the price and the timeline.',
          okTo: 'My reply goes to {email}. If that address is not right, write to me at {meu}.' },
        deckRows: { back: 'Card back', spades: 'Spades', hearts: 'Hearts', diamonds: 'Diamonds', clubs: 'Clubs', jokers: 'Jokers' },
        consentLabel: 'Cookies and visit statistics',
        consentText: "May I count visits with Google Analytics? It uses cookies and tells me which pages and pieces get looked at. I don't use it for ads. If you say no, nothing is sent to Google.",
        consentYes: 'Allow', consentNo: 'No thanks', consentManage: 'Cookies and statistics' },
  pt: { stageLabel: 'Peça escolhida', stageOpen: 'Ver maior', projNotFound: 'Projeto não encontrado',
        otherProjects: 'Outros projetos', seriesOf: 'Peças deste projeto', a11ySkipContent: 'Saltar para o conteúdo',
        shopSoon: 'Abre em breve', shopFollow: 'Aviso no Instagram quando abrir.', shopFollowBtn: 'Seguir no Instagram',
        contactForm: 'Para comissões, usa o formulário da página das comissões: pergunta o que preciso de saber para te responder. Para colaborações ou publicação, o email é o mais rápido; para tudo o resto, Instagram.',
        pedido: { intro: 'Conta-me o que tens em mente. Respondo por email com o valor e o prazo.', optional: '(opcional)',
          format: 'Que formato queres?', name: 'O teu nome', email: 'O teu email', character: 'A personagem: quem é e como é', refs: 'Links de referência', refsHint: 'Tens imagens em vez de links? Envia-as quando eu te responder por email.',
          pose: 'Pose ou enquadramento', colours: 'Cores ou ambiente', date: 'Alguma data a cumprir', commercial: 'É para uso comercial?', yes: 'Sim', no: 'Não',
          send: 'Enviar pedido', sending: 'A enviar...', pickFormat: 'Escolhe um formato.', missing: 'Preenche este campo.', badEmail: 'Confirma o endereço de email.',
          failed: 'Não foi possível enviar o pedido. Tenta outra vez, ou envia-o por email: o que escreveste vai junto.', byEmail: 'Enviar por email',
          privacy: 'Uso o que escreveres aqui só para te responder e trabalhar na tua comissão. O formulário é entregue pelo Netlify, que aloja este site.',
          okTitle: 'Pedido enviado', okText: 'Obrigado. Respondo por email com o valor e o prazo.',
          okTo: 'A resposta vai para {email}. Se o endereço não estiver certo, escreve-me para {meu}.' },
        deckRows: { back: 'Verso', spades: 'Espadas', hearts: 'Copas', diamonds: 'Ouros', clubs: 'Paus', jokers: 'Jokers' },
        consentLabel: 'Cookies e estatísticas de visitas',
        consentText: 'Posso contar as visitas com o Google Analytics? Usa cookies e diz-me que páginas e peças são vistas. Não o uso para anúncios. Se disseres que não, não é enviado nada ao Google.',
        consentYes: 'Aceitar', consentNo: 'Não, obrigado', consentManage: 'Cookies e estatísticas' },
};
/* A PAGINA DE PRIVACIDADE (1 Jan 2027). O que ela diz tem de ser verdade: se mudar
   quem recebe os pedidos, o que se guarda no browser ou os prazos, muda-se aqui.
   Decisoes do Frede: 2 anos para os pedidos que nao avancam, e as ferramentas ditas
   por categoria, sem nomes (o Netlify ja vem nomeado no formulario).
   so: 'ga' = so aparece com o Google Analytics ligado; 'loja' = so com a loja aberta. */
novo.en.privTitle = 'Privacy';
novo.pt.privTitle = 'Privacidade';
novo.en.privMore = 'Read the privacy page';
novo.pt.privMore = 'Ler a página de privacidade';
novo.en.priv = {
  intro: 'What this site collects, what it is for, and what you can ask me to do with it.',
  updated: 'Last updated: 1 January 2027.',
  parts: [
    { h: 'Who is responsible', p: ['I am: Frederico Guita, working as Guita_Ink. For anything about your data, write to {email}.'] },
    { h: 'When you ask about a commission', p: [
      'I receive what you write in the form or by email: your name, your email address and what you tell me about the work. I use it only to reply to you and, if we go ahead, to do the commission. I keep it because you asked me for a reply.',
      'An automated tool reads the requests, puts them in my list and sends some of the emails, such as the one that confirms an accepted commission. Whether I take a commission is always my decision.',
      'I do not sell your data and I do not send advertising.'] },
    { h: 'Who else handles it', p: [
      'Netlify hosts this site and delivers the form. I also use email, organisation and automated assistance tools. Each one receives only what it needs for that job.',
      'Some of these companies are outside the European Union, or can process data there. In that case the transfer has to follow the safeguards European law requires.'] },
    { h: 'How long I keep it', p: [
      'If a request does not go ahead, I delete your data within 2 years.',
      'If it does, I keep what the work needs and what the law makes me keep, such as invoices, for as long as the law says.'] },
    { h: 'When you visit the site', p: [
      'Like any website, the server receives the IP address of your device. It is needed to deliver the pages and to protect the service.',
      'Your browser keeps a few things so the site works: which piece opened the home page last, and a draft of your request until you send it or close the tab. They stay on your device and are not cookies.'] },
    { h: 'Visit statistics', so: 'ga', p: [
      'If you allow it, Google Analytics tells me which pages and pieces are looked at, where visitors came from, and the type of device and approximate region. I do not use it for ads.',
      'Nothing goes to Google before you say yes. The cookies last up to 180 days, and your choice is remembered for the same time. You can change your mind at any time with the "Cookies and statistics" link at the bottom of every page.'] },
    { h: 'When you buy from the shop', so: 'loja', p: [
      'You pay on Shopify, and Printful makes and sends the order. They receive what that takes, such as your name, address and contact details. I see the order, never your full card number.',
      'Your bag stays in your browser for two days.'] },
    { h: 'What you can ask', p: [
      'You can ask to see your data, correct it, delete it, limit how it is used, receive a copy, or object to its use. Write to {email} and I reply within one month.',
      'You can also complain to the data protection authority of your country.'] },
  ],
};
novo.pt.priv = {
  intro: 'O que este site recolhe, para que serve, e o que me podes pedir que faça com isso.',
  updated: 'Atualizada a 1 de janeiro de 2027.',
  parts: [
    { h: 'Quem é responsável', p: ['Sou eu: Frederico Guita, que assina Guita_Ink. Para qualquer assunto sobre os teus dados, escreve para {email}.'] },
    { h: 'Quando pedes uma comissão', p: [
      'Recebo o que escreves no formulário ou por email: o teu nome, o teu email e o que me contas sobre o trabalho. Uso-o só para te responder e, se avançarmos, para fazer a comissão. Guardo-o porque me pediste uma resposta.',
      'Uma ferramenta automática lê os pedidos, regista-os na minha lista e envia alguns dos emails, como o que confirma uma comissão aceite. Quem decide se aceito uma comissão sou sempre eu.',
      'Não vendo os teus dados nem envio publicidade.'] },
    { h: 'Quem mais os trata', p: [
      'O Netlify aloja este site e entrega o formulário. Uso também ferramentas de email, de organização e de assistência automática. Cada uma recebe só o que precisa para esse trabalho.',
      'Algumas destas empresas ficam fora da União Europeia, ou podem tratar dados fora dela. Nesse caso, a transferência tem de seguir as garantias que a lei europeia exige.'] },
    { h: 'Quanto tempo os guardo', p: [
      'Se um pedido não avançar, apago os teus dados no prazo de 2 anos.',
      'Se avançar, guardo o que o trabalho precisa e o que a lei me obriga a guardar, como as faturas, pelo tempo que a lei definir.'] },
    { h: 'Quando visitas o site', p: [
      'Como em qualquer site, o servidor recebe o endereço IP do teu aparelho. É preciso para entregar as páginas e proteger o serviço.',
      'O teu browser guarda algumas coisas para o site funcionar: que peça abriu a página inicial da última vez, e um rascunho do teu pedido até o enviares ou fechares o separador. Ficam no teu aparelho e não são cookies.'] },
    { h: 'Estatísticas de visitas', so: 'ga', p: [
      'Se aceitares, o Google Analytics diz-me que páginas e peças são vistas, de onde vieram os visitantes, e o tipo de aparelho e a região aproximada. Não o uso para anúncios.',
      'Nada vai para o Google antes de dizeres que sim. Os cookies duram até 180 dias, e a tua escolha fica guardada o mesmo tempo. Podes mudar de ideias quando quiseres, no link "Cookies e estatísticas" ao fundo de cada página.'] },
    { h: 'Quando compras na loja', so: 'loja', p: [
      'Pagas no Shopify, e a Printful produz e envia a encomenda. Recebem o que isso exige, como o teu nome, a morada e os contactos. Eu vejo a encomenda, nunca o número completo do teu cartão.',
      'O teu cesto fica no teu browser durante dois dias.'] },
    { h: 'O que me podes pedir', p: [
      'Podes pedir para ver os teus dados, corrigi-los, apagá-los, limitar o seu uso, receber uma cópia ou opor-te a que sejam usados. Escreve para {email} e respondo no prazo de um mês.',
      'Também podes apresentar queixa à autoridade de proteção de dados do teu país.'] },
  ],
};
for (const lang of ['en', 'pt']) for (const k in novo[lang]) { if (k in i18n[lang]) throw new Error('chave nova ja existe: ' + k); i18n[lang][k] = novo[lang][k]; }
const projects = JSON.parse(JSON.stringify(I.projects));
projects.find(p => p.key === 'deck').rows = [['back', 1], ['spades', 5], ['hearts', 5], ['diamonds', 5], ['clubs', 5], ['jokers', 2]];

const id = k => /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
function js(v, ind = 0, width = 104) {
  const pad = '  '.repeat(ind);
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  const one = Array.isArray(v) ? '[' + v.map(x => js(x, 0, 1e9)).join(', ') + ']'
    : '{ ' + Object.entries(v).map(([k, x]) => id(k) + ': ' + js(x, 0, 1e9)).join(', ') + ' }';
  if (one.length + pad.length <= width) return Array.isArray(v) && !v.length ? '[]' : (Object.keys(v).length ? one : '{}');
  if (Array.isArray(v)) return '[\n' + v.map(x => pad + '  ' + js(x, ind + 1, width)).join(',\n') + '\n' + pad + ']';
  return '{\n' + Object.entries(v).map(([k, x]) => pad + '  ' + id(k) + ': ' + js(x, ind + 1, width)).join(',\n') + '\n' + pad + '}';
}
const lines = (arr, ind) => '[\n' + arr.map(x => '  '.repeat(ind + 1) + js(x, 0, 1e9)).join(',\n') + '\n' + '  '.repeat(ind) + ']';
const merch = L.merch.map(m => { const { variants, ...r } = m; return { r, variants }; });
const out = `/* dados.js — o CONTRATO do site novo. Tudo o que o site diz e mostra vive aqui:
   textos (EN e PT), a lista de obras, os projetos, o percurso, os formatos de
   comissao e o merch. As tres paginas leem este ficheiro; ja nao ha copias
   para manter iguais.

   Copiado a 15 Nov 2026 do CONFIG do index.html e do loja.html do site atual,
   por script, sem tocar numa palavra. O que e novo esta marcado com "NOVO".

   As regras do CLAUDE.md, seccao 9, valem aqui tal e qual: fan art nunca se
   vende, nenhuma localizacao, nenhum preco de comissao, nada inventado, EN e
   PT sempre a par, nenhum travessao longo no texto. */
window.CONFIG = {
  artistName: ${js(I.artistName)},
  realName: ${js(I.realName)},
  email: ${js(I.email)},
  instagram: ${js(I.instagram)},
  /* os links do fundo da pagina, alem do Instagram */
  otherLinks: ${lines(I.otherLinks, 1)},

  /* ---------- COMISSOES ---------- sem precos, nunca (CLAUDE.md 9.4) */
  commissionsOpen: ${js(I.commissionsOpen)},
  tiers: ${lines(I.tiers, 1)},
  /* so no site novo: as pecas que mostram o que e cada formato (so originais) */
  exemplos: ${js(EXEMPLOS, 1, 80)},

  /* ---------- A LOJA ----------
     shopOpen:false = "Abre em breve": os produtos veem-se, mas sem preco, sem
     tamanho, sem botao de compra e sem cesto. Abre-se com true no index.html e
     no loja.html da raiz, e a seguir node novo/tools/copia-dados.cjs. */
  shopOpen: ${js(I.shopOpen)},
  shop: ${js(L.shop)},
  shopDrop: ${js(L.shopDrop)},
  merchCollection: ${js(L.merchCollection)},
  livroReclamacoes: ${js(L.livroReclamacoes)},
  /* hold:true = existe no Shopify mas nao esta publicado: nao aparece.
     variants = os IDs do Shopify por ordem cartesiana das opts (a ultima opcao
     muda mais depressa). Sao copias: se a Printful voltar a sincronizar um
     produto, e preciso ir busca-los outra vez. */
  merch: [
${merch.map(({ r, variants }) => '    { ' + Object.entries(r).map(([k, x]) => id(k) + ': ' + js(x, 0, 1e9)).join(', ') +
  (variants ? ',\n      variants: [' + variants.map((v, i) => (i && i % 6 === 0 ? '\n        ' : '') + JSON.stringify(v)).join(', ').replace(/, \n/g, ',\n') + '] }' : ' }')).join(',\n')}
  ],

  /* ---------- AS ESTATISTICAS (Google Analytics 4) ---------- NOVO, 14 Dez 2026
     id = o "ID de medicao" do Google (G-XXXXXXXXXX), que se copia de Admin >
     Fluxos de dados > Web. VAZIO = desligado: nao aparece aviso nenhum e o
     site nao fala com o Google (e como o site sempre foi). Com ID, o Google so
     e chamado DEPOIS de o visitante aceitar, e nunca se o browser disser que
     nao quer ser seguido (Global Privacy Control, Do Not Track). */
  analytics: { id: ${js(analyticsId)} },

  /* ---------- AS OBRAS ---------- a ordem e a da parede, escolhida pelo Frede.
     cat: character | fanart | sketches. collab:true soma-se a categoria. */
  wallPreview: ${js(I.wallPreview)},
  heroArt: ${js(I.heroArt, 1, 80)},
  artworks: ${lines(I.artworks, 1)},

  /* ---------- OS PROJETOS ---------- src = a capa; gallery = o resto da serie.
     NOVO: rows (so no baralho) diz como a serie se arruma em filas: o verso,
     os quatro naipes (As, 2, Valete, Dama, Rei) e os dois Jokers. */
  featured: ${js(I.featured)},
  projects: [
${projects.map(p => { const { gallery, rows, ...r } = p; return '    { ' + Object.entries(r).map(([k, x]) => id(k) + ': ' + js(x, 0, 1e9)).join(', ') + ',\n      gallery: ' + js(gallery, 3, 100) + (rows ? ',\n      rows: ' + js(rows, 0, 1e9) : '') + ' }'; }).join(',\n')}
  ],

  /* ---------- O PERCURSO ---------- */
  timeline: ${lines(I.timeline, 1)},

  /* ---------- OS TEXTOS ---------- cada chave existe nas duas linguas */
  i18n: {
    en: ${js(i18n.en, 2, 118)},
    pt: ${js(i18n.pt, 2, 118)}
  }
};
`;
fs.writeFileSync(path.join(NOVO, 'dados.js'), out);
// prova: o ficheiro escrito diz o mesmo que as paginas atuais
const w = {}; vm.runInNewContext(out, { window: w }); const N = w.CONFIG;
const chk = (n, c) => { if (!c) throw new Error('nao bate: ' + n); };
for (const k of ['artistName', 'realName', 'email', 'instagram', 'otherLinks', 'commissionsOpen', 'tiers', 'shopOpen', 'wallPreview', 'heroArt', 'artworks', 'featured', 'timeline']) chk(k, eq(N[k], I[k]));
for (const k of ['shop', 'shopDrop', 'merchCollection', 'livroReclamacoes', 'merch']) chk(k, eq(N[k], L[k]));
chk('projects', eq(N.projects.map(({ rows, ...p }) => p), I.projects));
for (const lang of ['en', 'pt']) { for (const k in I.i18n[lang]) chk(lang + '.' + k, eq(N.i18n[lang][k], I.i18n[lang][k])); for (const k in L.i18n[lang]) chk(lang + '.' + k, eq(N.i18n[lang][k], L.i18n[lang][k])); }
console.log('dados.js:', out.split('\n').length, 'linhas;', Object.keys(N.i18n.en).length, 'chaves EN,', Object.keys(N.i18n.pt).length, 'PT; tudo igual ao site atual');
