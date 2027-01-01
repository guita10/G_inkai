#!/usr/bin/env node
/**
 * verify.mjs — os testes do site novo, num browser a serio.
 *
 * PARA QUE SERVE
 *   A instrucao do Frede: "verifica o teu trabalho a correr testes a serio,
 *   nao a ler o diff e a assumir". Sao os mesmos testes do site atual
 *   (CLAUDE.md, seccao 10), escritos para a forma do site novo, mais um que so
 *   aqui faz sentido: o site novo tem de dizer EXATAMENTE o mesmo que o atual.
 *
 * COMO CORRER (da raiz do repositorio)
 *     node novo/tools/verify.mjs             # tudo
 *     node novo/tools/verify.mjs --rapido    # salta o CLS em linha lenta (o mais demorado)
 *     node novo/tools/verify.mjs --so 3,6    # so essas partes (1 a 9)
 *     node novo/tools/verify.mjs --pasta X   # testa outra copia do site (para os bugs plantados)
 *
 *   Sai com codigo 1 se alguma coisa falhar. Nao precisa de instalar nada.
 *
 * ARMADILHAS JA EVITADAS (as do verify.mjs do site atual)
 *   - reduced-motion mede-se pela transition-DURATION, nao pela property;
 *   - as imagens lazy tem de ser forcadas a carregar antes de se medir recortes;
 *   - um openViewer() por script conta como salto de layout: o CLS mede-se sem ele;
 *   - aberto do disco (file://) o Chromium recusa as letras da pasta fonts/ (cada
 *     ficheiro e uma "origem" diferente) e a pagina cai na letra do sistema. E
 *     assim tambem no site atual; esses avisos nao contam como erro.
 */
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, existsSync, readFile } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, extname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const PASTA = resolve(arg('--pasta') || dirname(dirname(fileURLToPath(import.meta.url))));
const ATUAL = resolve(arg('--atual') || dirname(dirname(dirname(fileURLToPath(import.meta.url)))));   // o site atual, ao lado
const RAPIDO = process.argv.includes('--rapido');
const SO = arg('--so') ? arg('--so').split(',') : null;
const corre = n => !SO || SO.includes(String(n));
const TEM_ATUAL = ['index.html', 'loja.html', 'projeto.html'].every(f => existsSync(join(ATUAL, f))) && ATUAL !== PASTA;

let falhas = 0, testes = 0;
const ok = (m, d = '') => { testes++; console.log(`  \x1b[32m✓\x1b[0m ${m}${d ? '  ' + d : ''}`); };
const mau = (m, d = '') => { testes++; falhas++; console.log(`  \x1b[31m✗\x1b[0m ${m}${d ? '  ' + d : ''}`); };
const chk = (c, m, d = '') => (c ? ok(m, d) : mau(m, d));
const tit = m => console.log(`\n\x1b[1m${m}\x1b[0m`);
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/* tudo o que o velho tem esta igual no novo (o novo pode ter campos a mais) */
const contem = (v, n) => (Array.isArray(v) ? Array.isArray(n) && v.length === n.length && v.every((x, i) => contem(x, n[i]))
  : v && typeof v === 'object' ? !!n && typeof n === 'object' && Object.keys(v).every(k => contem(v[k], n[k])) : v === n);
const le = f => readFileSync(join(PASTA, f), 'utf8');

/* o CONFIG e o DIMS, lidos como o browser os le */
const carrega = f => { const w = {}; new Function('window', le(f))(w); return w; };
const CONFIG = carrega('dados.js').CONFIG, DIMS = carrega('dims.js').DIMS;
const chave = src => src.split('/').pop().replace(/\.\w+$/, '');
/* as paginas (o 404 a parte). Desde 17 Nov 2026 uma por parte do site. */
const PAGINAS = ['index.html', 'trabalho.html', 'projetos.html', 'loja.html', 'comissoes.html', 'pedido.html', 'privacidade.html', 'sobre.html', 'projeto.html'];
/* cada pagina com o endereco com que se abre e o caminho da barra que a marca */
const SITIO = [['index.html', ''], ['trabalho.html', 'work'], ['projetos.html', 'projects'], ['loja.html', 'shop'],
  ['comissoes.html', 'comm'], ['pedido.html', 'comm'], ['privacidade.html', ''], ['sobre.html', 'about'], ['projeto.html?p=sok', 'projects']];
const NAVALVO = { work: 'trabalho.html', projects: 'projetos.html', shop: 'loja.html', comm: 'comissoes.html', about: 'sobre.html', contact: 'sobre.html#contact' };
const comLingua = (u, l) => u + (u.includes('?') ? '&' : '?') + 'lang=' + l;
const CHAVES = CONFIG.projects.map(p => p.key);
const VISIVEIS = CONFIG.merch.filter(m => !m.hold && m.src);

/* a largura e a altura de um JPEG, lidas do proprio ficheiro */
function medeJpeg(f) {
  const b = readFileSync(f); let i = 2;
  while (i < b.length - 9) {
    if (b[i] !== 0xFF) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    if (m === 0xFF) { i++; continue; }
    if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

/* ============================================================ 1. sem browser */
function estatico() {
  tit('1. Ficheiros e conteudo');

  /* o _headers do Netlify: um ficheiro de texto que se perde sem dar erro nenhum */
  const cab = existsSync(join(PASTA, '_headers')) ? le('_headers') : '';
  chk(/^\/\*$/m.test(cab) && ['X-Frame-Options: DENY', 'X-Content-Type-Options: nosniff', 'Referrer-Policy: strict-origin-when-cross-origin'].every(x => cab.includes('\n  ' + x)),
    'o _headers vai no site, com os tres cabecalhos de seguranca');

  for (const f of ['dados.js', 'dims.js', 'site.js']) {
    let e = null;
    try { execFileSync('node', ['--check', join(PASTA, f)], { stdio: 'pipe' }); } catch (x) { e = String(x.stderr).split('\n').slice(0, 3).join(' '); }
    chk(!e, `${f}: o JavaScript parseia`, e || '');
  }
  for (const pag of [...PAGINAS, '404.html']) {
    const s = le(pag); let e = null, n = 0;
    for (const m of s.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) { n++; try { JSON.parse(m[1]); } catch (x) { e = x.message; } }
    if (n) chk(!e, `${pag}: o JSON-LD e valido`, e || `${n} bloco`);
  }

  /* todas as imagens existem, nos tres tamanhos, e o DIMS diz a verdade */
  const fontes = new Set();
  CONFIG.artworks.forEach(a => fontes.add(a.src));
  CONFIG.projects.forEach(p => [p.src, ...(p.gallery || [])].forEach(s => fontes.add(s)));
  const faltam = [], errados = [];
  for (const src of fontes) {
    const k = chave(src), d = DIMS[k];
    for (const f of [`images/${k}.jpg`, `images/thumb/${k}.jpg`, `mini/${k}.webp`]) if (!existsSync(join(PASTA, f))) faltam.push(f);
    if (!d) { errados.push(`${k}: sem DIMS`); continue; }
    if (existsSync(join(PASTA, `images/${k}.jpg`))) {
      const g = medeJpeg(join(PASTA, `images/${k}.jpg`)), t = medeJpeg(join(PASTA, `images/thumb/${k}.jpg`));
      if (!g || g.w !== d.w || g.h !== d.h) errados.push(`${k}: ${d.w}x${d.h} no DIMS, ${g && g.w}x${g && g.h} no ficheiro`);
      if (!t || t.w !== d.tw || t.h !== d.th) errados.push(`${k} (thumb): ${d.tw}x${d.th} no DIMS, ${t && t.w}x${t && t.h} no ficheiro`);
    }
    if (!!d.f !== existsSync(join(PASTA, `images/${k}.webp`))) errados.push(`${k}: o DIMS diz f=${d.f} e o WebP ${d.f ? 'nao existe' : 'existe'}`);
    if (!!d.t !== existsSync(join(PASTA, `images/thumb/${k}.webp`))) errados.push(`${k}: o DIMS diz t=${d.t} e o WebP do thumb ${d.t ? 'nao existe' : 'existe'}`);
  }
  for (const m of VISIVEIS) if (!existsSync(join(PASTA, m.src))) faltam.push(m.src);
  for (const f of ['images/logo.svg', 'images/bg/cast-cut-1000.png', 'images/bg/cast-cut-1000.webp', 'images/bg/cast-cut-1920.webp',
    'fonts/shippori-mincho-b1-700-latin.woff2', 'fonts/zen-kaku-gothic-new-400-latin.woff2', 'fonts/zen-kaku-gothic-new-500-latin.woff2'])
    if (!existsSync(join(PASTA, f))) faltam.push(f);
  chk(!faltam.length, 'todas as imagens e letras referidas existem', faltam.length ? faltam.slice(0, 5).join(', ') : `${fontes.size} obras x 3 tamanhos`);
  chk(!errados.length, 'o dims.js bate com os pixeis reais', errados.slice(0, 3).join(' | ') || `${fontes.size} imagens`);

  /* EN e PT com as mesmas chaves, nenhuma vazia */
  const dif = [];
  (function anda(a, b, c) {
    if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) { dif.push(c); return; }
    if (Array.isArray(a)) { if (a.length !== b.length) dif.push(c + '[]'); a.forEach((x, i) => anda(x, b[i], `${c}[${i}]`)); return; }
    if (a && typeof a === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (!(k in a) || !(k in b)) dif.push(`${c}.${k}`); else anda(a[k], b[k], `${c}.${k}`); } return; }
    if (typeof a === 'string' && (!a.trim() || !b.trim())) dif.push(c + ' (vazia)');
  })({ ...CONFIG.i18n.en, optValues: 0 }, { ...CONFIG.i18n.pt, optValues: 0 }, 'i18n');     // optValues: o EN mostra os valores tal como sao, so o PT os traduz
  chk(!dif.length, 'paridade EN/PT em todas as chaves', dif.slice(0, 5).join(', ') || `${Object.keys(CONFIG.i18n.en).length} chaves`);
  /* cada data-t e data-ta das paginas e do site.js resolve nas duas linguas */
  const semChave = [];
  for (const f of [...PAGINAS, 'site.js']) for (const m of le(f).matchAll(/data-ta?(?:="|': ')([\w.]+)/g))
    for (const l of ['en', 'pt']) if (typeof m[1].split('.').reduce((o, p) => (o == null ? o : o[p]), CONFIG.i18n[l]) !== 'string') semChave.push(`${f}: ${m[1]} (${l})`);
  chk(!semChave.length, 'cada data-t e data-ta tem texto nas duas linguas', semChave.slice(0, 4).join(', '));

  /* as regras do Frede (CLAUDE.md, seccao 9) */
  chk(!JSON.stringify(CONFIG).includes('—'), 'nenhum travessao no CONFIG');
  const precoCom = JSON.stringify(CONFIG.tiers) + JSON.stringify([CONFIG.i18n.en.tiers, CONFIG.i18n.pt.tiers, CONFIG.i18n.en.commIntro, CONFIG.i18n.pt.commIntro, CONFIG.i18n.en.commNote, CONFIG.i18n.pt.commNote]);
  chk(!/€|\$|\d\s?%|\beur\b|\d+\s?(weeks?|semanas?|days?|dias?)\b/i.test(precoCom) && !CONFIG.tiers.some(x => 'price' in x || 'from' in x),
    'comissoes sem precos, prazos nem percentagens no CONFIG');
  const naoOriginal = CONFIG.heroArt.filter(s => { const a = CONFIG.artworks.find(x => x.src === s); const d = DIMS[chave(s)] || {}; return !a || a.cat !== 'character' || a.collab || !d.f || !d.t; });
  chk(CONFIG.heroArt.length === 6 && !naoOriginal.length, 'as seis pecas da abertura sao originais, com os dois WebP', naoOriginal.join(', '));
  const repetem = CONFIG.artworks.slice(0, CONFIG.wallPreview).filter(a => CONFIG.heroArt.includes(a.src));
  chk(!repetem.length, 'as primeiras doze da parede nao repetem as seis da abertura', repetem.map(a => a.label).join(', '));
  const fanart = new Set(CONFIG.artworks.filter(a => a.cat === 'fanart').map(a => a.src));
  chk(!CONFIG.merch.some(m => fanart.has(m.src)) && fanart.size > 0, 'nenhum produto usa fan art', `${fanart.size} obras de fan art, so para ver`);
  const mauId = [];
  for (const m of VISIVEIS) {
    const n = m.opts.reduce((x, o) => x * o.v.length, 1);
    if (!m.variants || m.variants.length !== n || new Set(m.variants).size !== n) mauId.push(`${m.key}: ${m.variants ? m.variants.length : 0} IDs para ${n} combinacoes`);
  }
  chk(!mauId.length, 'um ID do Shopify, unico, por combinacao de opcoes', mauId.join(' | ') || `${VISIVEIS.length} produtos`);

  /* o 404 e sozinho; as outras paginas nao pedem nada a outro servidor */
  const s404 = le('404.html');
  chk(!/(?:src|href)="[^"]*(?:site\.css|site\.js|dados\.js|dims\.js)/.test(s404) && /url\("\/fonts\//.test(s404), '404.html: sozinha, com as letras por caminho absoluto');
  const fora = [];
  for (const f of [...PAGINAS, '404.html', 'site.css'])
    for (const m of le(f).matchAll(/(?:src|href|url\()\s*=?\s*["'(]+(https?:\/\/[^"') ]+)/g))
      if (!/^https:\/\/guitaink\.com\//.test(m[1])) fora.push(`${f}: ${m[1]}`);
  chk(!fora.length, 'nenhuma pagina carrega ficheiros de outro servidor', fora.slice(0, 3).join(', '));
  /* o Google Analytics (14 Dez 2026) so entra pelo site.js, depois de aceitar: nenhuma pagina o traz escrito */
  const gaNasPaginas = [...PAGINAS, '404.html'].filter(f => /googletagmanager|google-analytics|gtag\(/.test(le(f)));
  chk(!gaNasPaginas.length, 'o Google Analytics nao esta escrito em nenhuma pagina (so o site.js o chama, depois de aceitar)', gaNasPaginas.join(', '));
  chk(CONFIG.analytics && typeof CONFIG.analytics.id === 'string' && (CONFIG.analytics.id === '' || /^G-[A-Z0-9]{6,12}$/.test(CONFIG.analytics.id)),
    'CONFIG.analytics.id esta vazio (desligado) ou e um ID como G-XXXXXXXXXX', JSON.stringify(CONFIG.analytics));
  for (const f of ['robots.txt', 'sitemap.xml']) chk(existsSync(join(PASTA, f)), `${f} existe`);

  /* o telemovel (19 Nov 2026, a skill mobile-native): cada :hover vive no bloco do
     rato, senao um toque deixa-o preso; o zoom nunca se desliga; e a pagina vai
     ate as bordas (viewport-fit=cover), sem o que a barra de baixo nao sabe a
     altura da barrinha do iPhone (env() vale 0) */
  const css = le('site.css').replace(/\/\*[\s\S]*?\*\//g, m => ' '.repeat(m.length));      // os comentarios nao contam (os indices ficam)
  const iR = css.indexOf('@media (hover:hover) and (pointer:fine){');
  let fR = -1;
  if (iR >= 0) for (let i = css.indexOf('{', iR), d = 0; i < css.length; i++) { if (css[i] === '{') d++; else if (css[i] === '}' && !--d) { fR = i; break; } }
  const soltos = [...css.matchAll(/:hover/g)].filter(m => !(m.index > iR && m.index < fR)).map(m => css.slice(css.lastIndexOf('}', m.index) + 1, m.index + 6).trim());
  chk(iR >= 0 && !soltos.length, 'site.css: cada :hover so existe com um rato (num ecra de toque nao fica preso)', soltos.slice(0, 3).join(' | ') || 'no bloco do rato');
  const vp = PAGINAS.filter(f => { const m = le(f).match(/<meta name="viewport" content="([^"]+)">/); return !m || !/width=device-width/.test(m[1]) || !/viewport-fit=cover/.test(m[1]) || /user-scalable|maximum-scale/.test(m[1]); });
  chk(!vp.length, 'cada pagina deixa ampliar com os dedos e vai ate as bordas do ecra (viewport-fit=cover)', vp.join(', '));

  /* as imagens nao se guardam com um gesto, e os robos de IA ficam de fora (17 Nov 2026) */
  chk(/(^|\n)img\{[^}]*-webkit-touch-callout:none[^}]*-webkit-user-drag:none/.test(le('site.css')), 'site.css: carregar sem largar numa imagem nao oferece "Guardar", e as imagens nao se arrastam');
  const rob = le('robots.txt');
  const IA = ['GPTBot', 'ClaudeBot', 'anthropic-ai', 'CCBot', 'Google-Extended', 'Applebot-Extended', 'Bytespider', 'meta-externalagent', 'cohere-ai', 'Diffbot', 'ImagesiftBot'];
  const faltaIA = IA.filter(b => !new RegExp(`(^|\\n)User-agent: ${b}\\s*\\nDisallow: /\\s*(\\n|$)`).test(rob));
  chk(!faltaIA.length && /(^|\n)User-agent: \*\s*\nAllow: \/\s*\n/.test(rob) && !/User-agent: (Googlebot|Bingbot)/i.test(rob),
    'robots.txt: os robos que recolhem imagens para IA ficam de fora; os motores de busca continuam a entrar', faltaIA.join(', ') || `${IA.length} robos de IA`);
  const semNoai = PAGINAS.filter(p => !/<meta name="robots" content="index, follow, noai, noimageai">/.test(le(p)));
  chk(!semNoai.length, 'cada pagina pede aos robos "noai, noimageai"', semNoai.join(', '));
  const urls = [...le('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  const seis = ['', 'trabalho.html', 'projetos.html', 'loja.html', 'comissoes.html', 'pedido.html', 'privacidade.html', 'sobre.html'];
  chk(urls.length === seis.length + CHAVES.length && seis.every(p => urls.includes('https://guitaink.com/' + p)) && CHAVES.every(k => urls.some(u => u.endsWith('projeto.html?p=' + k))),
    'sitemap: as seis paginas, o pedido, a privacidade e uma por projeto', `${urls.length} enderecos`);
}

/* ============================================================ o servidor */
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'text/xml', '.txt': 'text/plain' };
/* A LOJA ABERTA E FECHADA (26 Dez 2026). O site pode estar com shopOpen:false
   ("Abre em breve"), mas a loja aberta tem de continuar provada para o dia em
   que abrir. Por isso o servidor entrega o dados.js com o shopOpen que o teste
   pede: aberta em todas as partes, fechada em lojaFechada() (parte 6). */
let LOJA_ABERTA = true;
const poeLoja = d => String(d).replace(/^(\s*shopOpen:) (?:true|false),/m, `$1 ${LOJA_ABERTA},`);
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]), raiz = PASTA;
  if (p.startsWith('/__atual__/')) { raiz = ATUAL; p = p.slice(10); }
  if (p.endsWith('/')) p += 'index.html';
  readFile(join(raiz, p), (e, d) => {
    if (!e) { r.writeHead(200, { 'content-type': TIPOS[extname(p)] || 'application/octet-stream' }); r.end(raiz === PASTA && p === '/dados.js' ? poeLoja(d) : d); return; }
    /* como o Netlify: um endereco que nao existe recebe o 404.html */
    readFile(join(PASTA, '404.html'), (e2, d2) => { r.writeHead(404, { 'content-type': TIPOS['.html'] }); r.end(e2 ? '404' : d2); });
  });
});
let base = '', browser = null;

async function pagina(url, o = {}) {
  const ctx = await browser.newContext({ viewport: o.vp || { width: 1440, height: 900 }, hasTouch: !!o.toque, isMobile: !!o.toque,
    reducedMotion: o.reduz ? 'reduce' : 'no-preference', colorScheme: o.esquema || 'dark' });
  const pg = await ctx.newPage();
  pg.erros = []; pg.pedidos = [];
  pg.on('console', m => { if (m.type() === 'error') pg.erros.push(m.text()); });
  pg.on('pageerror', e => pg.erros.push(e.message));
  pg.on('request', q => pg.pedidos.push(q.url()));
  await pg.goto(/^file:/.test(url) ? url : base + url, { waitUntil: 'networkidle' });
  pg.fecha = () => ctx.close();
  return pg;
}
const espera = (pg, ms) => pg.waitForTimeout(ms);
/* espera que um scroll suave acabe (a pagina e comprida: o tempo varia) */
const assenta = async pg => { let y = -1; for (let i = 0; i < 40; i++) { const n = await pg.evaluate(() => Math.round(scrollY)); if (n === y) return; y = n; await pg.waitForTimeout(160); } };
const vaiA = async (pg, s) => { await pg.evaluate(x => document.querySelector(x).scrollIntoView({ block: 'start', behavior: 'instant' }), s); await espera(pg, 450); };
const palco = pg => pg.evaluate(() => { const c = GI.palco(); return c ? { k: c.p ? c.p.k : null, kind: c.kind || 'obra', cap: document.querySelector('#stageCap').textContent, n: document.querySelector('#stageN').textContent } : null; });
/* forca as imagens lazy: sem isto reportam naturalWidth 0 e os testes de recorte passam por engano */
const carregaTudo = pg => pg.evaluate(async () => {
  const imgs = [...document.images];
  imgs.forEach(i => { i.loading = 'eager'; });
  await Promise.all(imgs.map(i => (i.complete ? 0 : new Promise(f => { i.addEventListener('load', f); i.addEventListener('error', f); setTimeout(f, 9000); }))));
});
/* uma imagem so passa se couber inteira: ou tem a proporcao da caixa, ou e contain */
const recortes = pg => pg.evaluate(() => {
  const vis = [...document.images].filter(i => i.getClientRects().length);
  const partidas = vis.filter(i => !i.naturalWidth).map(i => i.getAttribute('src'));
  const maus = vis.filter(i => i.naturalWidth).map(i => {
    const r = i.getBoundingClientRect(), nat = i.naturalWidth / i.naturalHeight;
    return { f: (i.currentSrc || '').split('/').pop(), fit: getComputedStyle(i).objectFit, d: Math.abs(nat - r.width / r.height) / nat };
  }).filter(x => x.fit !== 'contain' && x.d > 0.02).map(x => `${x.f} (${x.fit})`);
  return { n: vis.length, partidas, maus };
});
/* o texto que o browser mostra ou le em voz alta, sem <script> nem <style> */
const textoTodo = pg => pg.evaluate(() => {
  const t = [];
  const w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.parentElement.closest('script,style') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  while (w.nextNode()) t.push(w.currentNode.textContent);
  document.querySelectorAll('[alt],[aria-label],[title],[content]').forEach(e => ['alt', 'aria-label', 'title', 'content'].forEach(a => { if (e.hasAttribute(a)) t.push(e.getAttribute(a)); }));
  return t.join('\n');
});
const cls = async (url, vp, lenta) => {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: vp.width < 700, isMobile: vp.width < 700 });
  const pg = await ctx.newPage();
  if (lenta) {
    const cdp = await ctx.newCDPSession(pg);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 400 * 1024 / 8, uploadThroughput: 400 * 1024 / 8 });
  }
  await pg.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  await pg.goto(base + url, { waitUntil: 'load', timeout: 240000 });
  await pg.waitForTimeout(lenta ? 2500 : 900);
  const v = await pg.evaluate(() => window.__cls);
  await ctx.close();
  return v;
};

/* ============================================================ 2. a mesma informacao */
async function mesmaInformacao() {
  tit('2. O site novo diz o mesmo que o site atual');
  if (!TEM_ATUAL) { console.log('  (o site atual nao esta ao lado desta pasta: teste saltado)'); return; }
  const velho = {};
  for (const [nome, url] of [['index', 'index.html'], ['loja', 'loja.html'], ['projeto', 'projeto.html?p=' + CHAVES[0]]]) {
    const pg = await pagina('__atual__/' + url);
    velho[nome] = await pg.evaluate(() => JSON.parse(JSON.stringify(CONFIG)));
    await pg.fecha();
  }
  const dif = []; let n = 0;
  for (const [nome, c] of Object.entries(velho)) {
    for (const k of Object.keys(c)) {
      if (k === 'i18n' || k === 'projectPage' || k === 'imageBase') continue;      // os dois ultimos dizem onde estao os ficheiros, nao sao conteudo
      n++; if (!contem(c[k], CONFIG[k])) dif.push(`${nome}.${k}`);
    }
    for (const l of ['en', 'pt']) for (const k of Object.keys(c.i18n[l])) { n++; if (!contem(c.i18n[l][k], CONFIG.i18n[l][k])) dif.push(`${nome}.i18n.${l}.${k}`); }
  }
  chk(!dif.length, 'cada campo e cada texto do site atual esta igual no dados.js', dif.slice(0, 6).join(', ') || `${n} campos comparados, nas tres paginas e nas duas linguas`);
  chk(igual(velho.index.artworks.map(a => a.src), CONFIG.artworks.map(a => a.src)), 'as mesmas obras, pela mesma ordem', `${CONFIG.artworks.length}`);
  /* e o que aparece escrito: cada texto do site atual tem de se ler algures no novo */
  for (const l of ['en', 'pt']) {
    const novo = (await Promise.all([...PAGINAS.filter(p => p !== 'projeto.html'), ...CHAVES.map(k => 'projeto.html?p=' + k)].map(async u => {
      const pg = await pagina(u + (u.includes('?') ? '&' : '?') + 'lang=' + l);
      const t = await textoTodo(pg); await pg.fecha(); return t;
    }))).join('\n').replace(/\s+/g, ' ');
    const T = CONFIG.i18n[l], espero = [];
    ['heroRole', 'galleryTitle', 'projectsTitle', 'tlTitle', 'aboutTitle', 'aboutMeta', 'commTitle', 'commIntro', 'commNote', 'commCta', 'contactTitle', 'contactForm',
      'footerNote', 'shopTitle', 'shopIntro', 'bagTitle', 'bagEmpty', 'footComplaints', 'questions', 'navWork', 'navProjects', 'navAbout', 'navComm', 'navContact', 'navShop'].forEach(k => espero.push(T[k]));
    T.aboutBody.forEach(p => espero.push(p));
    CONFIG.artworks.forEach(a => espero.push(a.label));
    CONFIG.projects.forEach(p => { const t = T.projects[p.key]; espero.push(t.kicker, t.title, t.desc); if (p.link) espero.push(t.link); });
    CONFIG.timeline.forEach(e => { const t = T.timeline[e.key]; espero.push(t.title, t.where, t.desc, String(e.year)); });
    CONFIG.tiers.forEach(x => espero.push(T.tiers[x.key].name, T.tiers[x.key].desc));
    VISIVEIS.forEach(m => espero.push(T.merchItems[m.key].name, T.merchItems[m.key].desc, m.price));
    Object.values(T.filters).slice(0, 1).forEach(v => espero.push(v));
    espero.push(CONFIG.email, CONFIG.realName, CONFIG.artistName, CONFIG.shopDrop);
    const falta = espero.filter(s => !novo.includes(String(s).replace(/\s+/g, ' ')));
    chk(!falta.length, `${l.toUpperCase()}: tudo o que o site atual diz le-se no site novo`, falta.slice(0, 4).join(' | ') || `${espero.length} textos`);
  }
}

/* ============================================================ 3. as paginas */
async function inicial() {
  tit('3. As paginas: o inicio, o trabalho, os projetos, o sobre');

  /* em todas as paginas, nas duas linguas */
  const TIT = { 'trabalho.html': 'galleryTitle', 'projetos.html': 'projectsTitle', 'loja.html': 'shopTitle', 'comissoes.html': 'commTitle', 'pedido.html': 'commCta', 'privacidade.html': 'privTitle', 'sobre.html': 'aboutTitle' };
  for (const l of ['en', 'pt']) {
    const erros = [], fora = [], travessoes = [], setas = [], linguas = [], titulos = [], barras = [];
    for (const [url, caminho] of SITIO) {
      const pg = await pagina(comLingua(url, l));
      pg.erros.forEach(e => erros.push(`${url}: ${e}`));
      pg.pedidos.filter(u => !u.startsWith(base) && !u.startsWith('data:')).forEach(u => fora.push(`${url}: ${u}`));
      if ((await textoTodo(pg)).includes('—')) travessoes.push(url);
      const r = await pg.evaluate(() => {
        const maus = [];
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) { const n = w.currentNode; if (/[→↗←]/.test(n.textContent) && !n.parentElement.closest('[aria-hidden="true"],script') && n.parentElement.id !== 'vHint') maus.push(n.textContent.trim()); }
        document.querySelectorAll('[aria-label]').forEach(e => { if (/[→↗←]/.test(e.getAttribute('aria-label'))) maus.push(e.getAttribute('aria-label')); });
        const b = document.querySelector('#lang');
        return { setas: maus, lang: document.documentElement.lang, botao: [b.textContent, b.getAttribute('aria-label')], titulo: document.title, h1: document.querySelectorAll('h1').length,
          nav: [...document.querySelectorAll('#nav a')].map(a => [a.dataset.nav, a.getAttribute('href'), a.getAttribute('aria-current')]) };
      });
      r.setas.forEach(x => setas.push(`${url}: ${x}`));
      if (r.lang !== l || !r.botao[1].startsWith(r.botao[0])) linguas.push(url);
      const meu = url.split('?')[0];
      const esperado = TIT[meu] ? `${CONFIG.i18n[l][TIT[meu]]} · ${CONFIG.artistName}`
        : meu === 'projeto.html' ? `${CONFIG.i18n[l].projects[CHAVES[0]].title} · ${CONFIG.artistName}` : 'Guita_Ink · Illustration Portfolio';
      if (r.titulo !== esperado) titulos.push(`${url}: "${r.titulo}"`);
      if (r.nav.length !== 6 || r.h1 !== 1) barras.push(`${url}: ${r.nav.length} caminhos, ${r.h1} h1`);
      for (const [id, href, cur] of r.nav) {
        const [f, a] = NAVALVO[id].split('#');
        const alvo = f === meu ? '#' + (a || 'main') : `${f}?lang=${l}${a ? '#' + a : ''}`;
        if (href !== alvo) barras.push(`${url} ${id}: ${href}`);
        if ((cur === 'true') !== (id === caminho)) barras.push(`${url}: ${id} ${cur === 'true' ? 'marcado' : 'por marcar'}`);
      }
      await pg.fecha();
    }
    chk(!erros.length, `${l}: sem erros na consola em nenhuma pagina`, erros.slice(0, 2).join(' | ') || `${SITIO.length} paginas`);
    chk(!fora.length, `${l}: nenhuma pagina faz um pedido a outro servidor`, fora.slice(0, 2).join(', '));
    chk(!travessoes.length, `${l}: nenhum travessao no que se le ou ouve`, travessoes.join(', '));
    chk(!setas.length, `${l}: nenhuma seta lida em voz alta`, setas.slice(0, 3).join(' | '));
    chk(!linguas.length, `${l}: <html lang="${l}"> em todas, e o botao da lingua diz as letras que mostra`, linguas.join(', '));
    chk(!titulos.length, `${l}: cada separador com o titulo da sua pagina, na lingua escolhida`, titulos.slice(0, 3).join(' | '));
    chk(!barras.length, `${l}: em cada pagina a barra leva as seis paginas, com a lingua, e marca a sua`, barras.slice(0, 4).join(' | '));
  }

  /* o inicio: o nome, o que faz, as seis; e curto */
  for (const l of ['en', 'pt']) {
    const pg = await pagina('index.html?lang=' + l);
    const nome = await pg.evaluate(() => { const h = document.querySelector('#heroName'), tops = new Set();
      const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { const r = document.createRange(); r.selectNodeContents(w.currentNode); [...r.getClientRects()].forEach(x => tops.add(Math.round(x.top))); }
      return { falado: h.getAttribute('aria-label'), linhas: tops.size, cabe: h.scrollWidth <= h.clientWidth + 1 }; });
    chk(nome.falado === CONFIG.realName && nome.linhas === 2 && nome.cabe, `${l}: o nome e "${CONFIG.realName}", em duas linhas`, `${nome.linhas} linhas`);
    chk((await pg.textContent('.role')) === CONFIG.i18n[l].heroRole, `${l}: por baixo, o que ele faz`);
    const r = await pg.evaluate(() => ({ alto: document.documentElement.scrollHeight / innerHeight, secs: [...document.querySelectorAll('main > section')].map(s => s.id),
      bot: [...document.querySelectorAll('.intro .cta a')].map(a => a.getAttribute('href')), menu: document.querySelectorAll('.foot-menu a').length }));
    chk(igual(r.secs, ['intro']) && r.alto <= 2 && r.menu === 6, `${l}: o inicio e curto: a abertura, e o rodape com as seis paginas`, `${r.alto.toFixed(1)} ecras`);
    chk(igual(r.bot, [`trabalho.html?lang=${l}`, `comissoes.html?lang=${l}`]), `${l}: os dois botoes da abertura levam ao trabalho e as comissoes`, r.bot.join(', '));
    await pg.fecha();
  }

  /* os enderecos antigos (de quando isto era uma pagina so) levam a pagina nova */
  const antigos = [['index.html?lang=pt#work', 'trabalho.html', ''], ['index.html#projects', 'projetos.html', ''], ['index.html#shop', 'loja.html', ''],
    ['index.html#comm', 'comissoes.html', ''], ['index.html#about', 'sobre.html', ''], ['index.html#timeline', 'sobre.html', '#timeline'],
    ['index.html#contact', 'sobre.html', '#contact'], ['loja.html?lang=en#comissoes', 'comissoes.html', '']];
  const mausA = [];
  for (const [de, para, ancora] of antigos) {
    const ctx = await browser.newContext();
    const pg = await ctx.newPage();
    try { await pg.goto(base + de, { waitUntil: 'networkidle' }); } catch (e) {}
    await pg.waitForLoadState('networkidle').catch(() => {}); await espera(pg, 150);
    const u = new URL(pg.url()), q = (de.match(/\?[^#]*/) || [''])[0];
    if (!u.pathname.endsWith('/' + para) || u.hash !== ancora || u.search !== q) mausA.push(`${de} → ${u.pathname.split('/').pop()}${u.search}${u.hash}`);
    await ctx.close();
  }
  chk(!mausA.length, 'os enderecos antigos (index.html#work, loja.html#comissoes...) levam a pagina nova, com a lingua', mausA.join(' | ') || `${antigos.length} enderecos`);
  /* um endereco com o nome de uma coisa que todos os objetos do JavaScript tem
     (#constructor, #__proto__...) nao e um endereco antigo: a pagina tem de
     abrir normal. Ate 24 Nov 2026 rebentava o site.js e a pagina ficava em
     branco (revisao de seguranca) */
  const herdados = [];
  for (const de of ['index.html#constructor', 'index.html#__proto__', 'index.html#toString', 'loja.html#hasOwnProperty']) {
    const pg = await pagina(de);
    const r = await pg.evaluate(() => ({ gi: !!window.GI, nome: (document.querySelector('#heroName, #shopT, h1') || {}).textContent || '' }));
    if (pg.erros.length || !r.gi || !r.nome.trim()) herdados.push(`${de}: ${pg.erros[0] || 'sem conteudo'}`);
    await pg.fecha();
  }
  chk(!herdados.length, 'um endereco como #constructor ou #__proto__ abre a pagina normal, sem erro', herdados.slice(0, 2).join(' | ') || '4 enderecos');

  /* o Flip e o palco, com rato */
  const pg = await pagina('index.html?lang=en');
  const seis = await pg.evaluate(() => [...document.querySelectorAll('#flip .fr')].map(b => ({ k: b._it.p.k, p: b.getAttribute('aria-pressed'), tab: b.tabIndex })));
  const p0 = await palco(pg);
  chk(seis.length === 6 && seis.filter(x => x.p === 'true').length === 1 && seis.find(x => x.p === 'true').k === p0.k && /^\d \/ 6$/.test(p0.n),
    'Flip: seis molduras, uma escolhida, e e a peca do palco', `${p0.cap}, ${p0.n}`);
  chk(seis.filter(x => x.tab === 0).length === 1, 'Flip: as seis sao uma so paragem do Tab');
  const troca = [];
  for (let i = 0; i < 6; i++) {
    const cx = await pg.locator('#flip .fr').nth(i).boundingBox();
    await pg.mouse.move(cx.x + cx.width / 2, cx.y + cx.height / 2); await espera(pg, 260);
    const a = await palco(pg);
    if (a.k !== seis[i].k || a.n !== `${i + 1} / 6`) troca.push(`${i + 1}: nao trocou`);
    /* da moldura ate a peca grande, a velocidade de uma mao: passa por cima das outras molduras */
    const st = await pg.locator('#stageArt').boundingBox();
    const [x1, y1] = [st.x + st.width / 2, st.y + st.height / 2];
    for (let s = 1; s <= 20; s++) { await pg.mouse.move(cx.x + cx.width / 2 + (x1 - cx.x - cx.width / 2) * s / 20, cx.y + cx.height / 2 + (y1 - cx.y - cx.height / 2) * s / 20); await espera(pg, 20); }
    await espera(pg, 260);
    const d = await palco(pg);
    if (d.k !== seis[i].k) troca.push(`${i + 1}: a caminho do palco passou a ${d.cap}`);
  }
  chk(!troca.length, 'Flip: pousar numa moldura troca a peca, e o caminho ate ela nao a troca', troca.join(' | '));
  await pg.mouse.move(5, 300);
  await pg.focus('.intro .btn.line'); await pg.keyboard.press('Tab'); await espera(pg, 120);
  await pg.keyboard.press('Home'); await espera(pg, 120);
  const t1 = await palco(pg); await pg.keyboard.press('ArrowRight'); await espera(pg, 120); const t2 = await palco(pg);
  chk(t1.k === seis[0].k && t2.k === seis[1].k && (await pg.evaluate(() => document.activeElement.classList.contains('fr'))), 'Flip: com o teclado, Home vai a primeira e a seta passa a seguinte', `${t1.cap}, depois ${t2.cap}`);
  await carregaTudo(pg); let rc = await recortes(pg);
  chk(!rc.maus.length && !rc.partidas.length, 'inicio: nenhuma imagem cortada ou em falta', [...rc.maus, ...rc.partidas].slice(0, 4).join(', ') || `${rc.n} imagens a vista`);
  await pg.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await espera(pg, 700);
  chk((await palco(pg)).kind === 'seal', 'inicio: no fundo, o palco mostra o selo');
  const ldP = await pg.evaluate(() => [document.querySelector('#ldPerson').textContent, !!document.querySelector('#ldGallery')]);
  const pessoa = JSON.parse(ldP[0]);
  chk(pessoa.makesOffer.length === CONFIG.tiers.length && !/price/i.test(ldP[0]) && !ldP[1], 'JSON-LD do inicio: a pessoa e os quatro formatos, sem preco');
  await pg.fecha();

  /* a peca inteira no primeiro ecra */
  for (const vp of [{ width: 1280, height: 720 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }, { width: 1060, height: 700 }]) {
    const q = await pagina('index.html?lang=pt', { vp });
    const r = await q.evaluate(() => { const a = document.querySelector('#stageArt').getBoundingClientRect(), i = document.querySelector('#stageArt img.on');
      return { dentro: a.top >= 60 && a.bottom <= innerHeight && a.right <= innerWidth && a.height > innerHeight * 0.6, fit: i && getComputedStyle(i).objectFit, ok: i && i.naturalWidth > 0 }; });
    chk(r.dentro && r.fit === 'contain' && r.ok, `${vp.width}x${vp.height}: a peca esta inteira no primeiro ecra`);
    await q.fecha();
  }

  /* ---------- o trabalho: a parede ---------- */
  const pt = await pagina('trabalho.html?lang=en');
  let s = await palco(pt);
  chk(s.k === chave(CONFIG.artworks[0].src), 'trabalho: o palco abre com a primeira obra da parede', s.cap);
  const visiveis = () => pt.evaluate(() => [...document.querySelectorAll('#wall .fr')].filter(b => b.getClientRects().length).length);
  chk((await visiveis()) === CONFIG.artworks.length, 'trabalho: a parede mostra todas as obras', `${CONFIG.artworks.length}`);
  const cats = [...new Set(CONFIG.artworks.map(a => a.cat))]; if (CONFIG.artworks.some(a => a.collab)) cats.push('collab');
  const mausF = [];
  for (const f of cats) {
    await pt.click(`#filters .chip[data-f="${f}"]`); await espera(pt, 80);
    const n = CONFIG.artworks.filter(a => (f === 'collab' ? a.collab : a.cat === f)).length;
    if ((await visiveis()) !== n || (await pt.textContent('#count')) !== `${n} / ${CONFIG.artworks.length}`) mausF.push(f);
  }
  await pt.click('#filters .chip[data-f="all"]');
  chk(!mausF.length, 'trabalho: cada filtro mostra as obras da sua categoria', mausF.join(', ') || cats.join(', '));
  const m6 = pt.locator('#wall .fr').nth(6);
  await m6.hover(); await espera(pt, 260); await m6.click(); await espera(pt, 300);
  const v1 = await pt.evaluate(() => ({ aberto: document.querySelector('#viewer').open, t: document.querySelector('#vTitle').textContent, n: document.querySelector('#vN').textContent,
    dica: document.querySelector('#vHint').textContent, fit: getComputedStyle(document.querySelector('#vPic img')).objectFit }));
  chk(v1.aberto && v1.t === CONFIG.artworks[6].label && v1.n === `007 / 0${CONFIG.artworks.length}` && v1.fit === 'contain' && v1.dica === CONFIG.i18n.en.lightboxHint,
    'trabalho: clicar na moldura escolhida abre o visualizador, com o titulo e o numero', `${v1.t}, ${v1.n}`);
  await pt.keyboard.press('ArrowRight'); await espera(pt, 150);
  const v2 = await pt.evaluate(() => [document.querySelector('#vTitle').textContent, document.querySelector('#vLive').textContent]);
  chk(v2[0] === CONFIG.artworks[7].label && v2[1].includes(v2[0]) && v2[1].includes('8'), 'as setas do teclado passam a peca seguinte, e quem ouve e avisado', v2[1]);
  await pt.keyboard.press('Escape'); await espera(pt, 300);
  const v3 = await pt.evaluate(() => ({ aberto: document.querySelector('#viewer').open, foco: document.activeElement === document.querySelectorAll('#wall .fr')[7], k: GI.palco().p.k }));
  chk(!v3.aberto && v3.foco && v3.k === chave(CONFIG.artworks[7].src), 'Esc fecha, e o foco e o palco ficam na peca onde se parou');

  /* as imagens nao se guardam com o botao direito nem se arrastam; o texto e os links ficam como sempre */
  const guardar = await pt.evaluate(() => {
    const evita = (el, Tipo, tipo) => { const e = new Tipo(tipo, { bubbles: true, cancelable: true }); el.dispatchEvent(e); return e.defaultPrevented; };
    const imgs = ['#wall .fr img', '#stageArt img.on', '#vPic img', '.brand img'].map(s => document.querySelector(s));
    return { imgs: imgs.map(i => !!i && evita(i, MouseEvent, 'contextmenu') && evita(i, DragEvent, 'dragstart')),
      texto: evita(document.querySelector('#workT'), MouseEvent, 'contextmenu'), link: evita(document.querySelector('#nav a'), MouseEvent, 'contextmenu') };
  });
  chk(guardar.imgs.every(Boolean) && !guardar.texto && !guardar.link, 'as imagens nao se guardam com o botao direito nem se arrastam; no texto e nos links o botao direito fica normal',
    `parede, palco, visualizador, selo: ${guardar.imgs.join(', ')}`);

  /* rolar a pagina com o rato parado por cima da parede: as molduras passam por baixo dele e o palco nao vai atras */
  await vaiA(pt, '#work');
  const r0 = pt.locator('#wall .fr').nth(0); await r0.hover(); await espera(pt, 260);
  const antesRoda = await palco(pt);
  await pt.mouse.wheel(0, 260); await espera(pt, 700);
  const sob = await pt.evaluate(() => { const e = document.querySelector('#wall .fr:hover'); return e ? e._it.p.k : null; });
  const depoisRoda = await palco(pt);
  chk(antesRoda.k === depoisRoda.k && sob && sob !== antesRoda.k, 'rolar a pagina com o rato parado nao troca a peca do palco', `ficou ${depoisRoda.cap}`);

  /* a barra esta colada ao cimo: foca-la nao pode mexer a pagina, e o que se foca nao pode ficar debaixo dela */
  await pt.evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' })); await espera(pt, 300);
  const f1 = await pt.evaluate(async () => { const y0 = scrollY; document.querySelector('#theme').focus(); await new Promise(r => setTimeout(r, 600));
    document.querySelector('#nav a').focus(); await new Promise(r => setTimeout(r, 600)); return [y0, scrollY]; });
  chk(f1[0] === f1[1] && f1[0] > 0, 'focar um botao da barra nao puxa a pagina para cima', `${f1[0]} → ${f1[1]}`);
  const f2 = await pt.evaluate(async () => { const b = document.querySelectorAll('#wall .fr'); const r = [];
    for (const i of [b.length - 1, 0, 20]) { b[i].focus(); await new Promise(x => setTimeout(x, 900)); const q = b[i].getBoundingClientRect(); r.push(q.top >= 60 && q.bottom <= innerHeight); } return r; });
  chk(f2.every(Boolean), 'uma moldura focada fica inteira a vista, nunca debaixo da barra');

  /* trocar de lingua sem perder o sitio */
  await vaiA(pt, '#work'); await pt.mouse.move(5, 5); await pt.locator('#wall .fr').nth(3).hover(); await espera(pt, 260);
  const antes = await palco(pt); await pt.click('#lang'); await espera(pt, 300); const depois = await palco(pt);
  const ling = await pt.evaluate(() => [document.documentElement.lang, location.search, document.querySelector('#workT').textContent, document.title]);
  chk(ling[0] === 'pt' && ling[1].includes('lang=pt') && ling[2] === CONFIG.i18n.pt.galleryTitle && ling[3].startsWith(CONFIG.i18n.pt.galleryTitle) && antes.k === depois.k,
    'o botao da lingua troca os textos e o titulo, e deixa no palco a mesma peca', ling[2]);
  const semLingua = await pt.evaluate(() => [...document.querySelectorAll('a[href*=".html"]')].map(a => a.getAttribute('href')).filter(h => !/^https?:/.test(h) && !h.includes('lang=pt')));
  chk(!semLingua.length, 'os links para as outras paginas levam a lingua escolhida', semLingua.slice(0, 3).join(', '));
  await carregaTudo(pt); rc = await recortes(pt);
  chk(!rc.maus.length && !rc.partidas.length, 'trabalho: nenhuma imagem cortada ou em falta', [...rc.maus, ...rc.partidas].slice(0, 4).join(', ') || `${rc.n} imagens a vista`);
  const ldG = await pt.evaluate(() => [(document.querySelector('#ldGallery') || {}).textContent || '', !!document.querySelector('#ldPerson')]);
  const galeria = JSON.parse(ldG[0] || '{}');
  chk((galeria.associatedMedia || []).length === CONFIG.artworks.length && !/offer|price/i.test(ldG[0]) && !ldG[1], 'JSON-LD do trabalho: a galeria toda, sem nenhuma oferta (a fan art nao se vende)');
  chk(!/addressLocality|addressCountry|"address"|"location"/i.test(ldP[0] + ldG[0]), 'JSON-LD: sem cidade nem pais');
  await pt.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await espera(pt, 700);
  chk((await palco(pt)).kind === 'seal', 'trabalho: no fundo, o palco mostra o selo');
  await pt.fecha();

  /* ---------- os projetos ---------- */
  const pp = await pagina('projetos.html?lang=en');
  const pr = await pp.evaluate(() => [...document.querySelectorAll('#projs .proj')].map(a => ({ id: a.id, feat: a.classList.contains('feat'), nome: a.querySelector('.proj-cover').getAttribute('aria-label'),
    n: a.querySelectorAll('.strip .fr').length, links: [...a.querySelectorAll('.links a')].map(x => x.getAttribute('href')) })));
  const mausP = [];
  if (pr.length !== CONFIG.projects.length || pr[0].id !== 'p-' + CONFIG.featured || !pr[0].feat) mausP.push('ordem');
  for (const p of CONFIG.projects) {
    const c = pr.find(x => x.id === 'p-' + p.key); if (!c) { mausP.push(p.key); continue; }
    const n = p.rows ? p.gallery.length : 1 + (p.gallery || []).length;
    if (c.n !== n || c.nome !== CONFIG.i18n.en.projects[p.key].title || !c.links[0].includes(`projeto.html?p=${p.key}`) || (p.link ? c.links[1] !== p.link : c.links.length !== 1)) mausP.push(p.key);
  }
  chk(!mausP.length, 'projetos: um bloco por projeto, o destacado primeiro, cada um com a sua serie e as suas ligacoes', mausP.join(', ') || pr.map(x => x.n).join(' + ') + ' pecas');
  const capa = await palco(pp);
  chk(capa.k === chave(CONFIG.projects.find(p => p.key === CONFIG.featured).src), 'projetos: o palco abre com a capa do projeto destacado', capa.cap);
  await pp.fecha();

  /* ---------- o sobre: a carta, o percurso, o contacto ---------- */
  const ps = await pagina('sobre.html?lang=en');
  const a0 = await palco(ps);
  chk(CONFIG.heroArt.map(chave).includes(a0.k), 'sobre: no palco, uma das seis pecas da abertura', a0.cap);
  await ps.click('#stageArt'); await espera(ps, 300);
  const va = await ps.evaluate(() => [document.querySelector('#viewer').open, document.querySelector('#vTitle').textContent]);
  await ps.keyboard.press('Escape'); await espera(ps, 200);
  chk(va[0] && va[1] === a0.cap, 'sobre: clicar na peca do palco abre-a grande', va[1]);
  await ps.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await espera(ps, 700);
  const fimS = await ps.evaluate(() => [(document.querySelector('#nav a[aria-current="true"]') || { dataset: {} }).dataset.nav, GI.palco().kind]);
  chk(fimS[0] === 'contact' && fimS[1] === 'seal', 'sobre: ao chegar ao contacto, a barra marca Contacto e o palco mostra o selo', fimS.join(', '));
  await ps.fecha();
}

/* ============================================================ 4. os outros ecras */
async function ecras() {
  tit('4. Telemovel, tablet e larguras');
  /* nada sai do ecra, de 320 a 1600px, nas duas linguas, em todas as paginas.
     Primeiro de tudo: uma pagina mais larga que o ecra desloca a barra de baixo e
     os botoes debaixo do dedo, e os toques dos testes seguintes falham sem dizer
     porque; assim a causa fica escrita antes. */
  const sai = [];
  const larguras = [...SITIO.map(([u]) => [u, u === 'loja.html' ? 'cesto' : null]), ['projeto.html?p=deck', null], ['projeto.html?p=tr', null]];
  for (const [url, prep] of larguras) {
    for (const l of ['en', 'pt']) {
      const pg = await pagina(comLingua(url, l), { vp: { width: 1600, height: 900 } });
      if (prep === 'cesto') {       // a loja mede-se com o cesto cheio: foi assim que um botao mais largo em PT empurrou a pagina
        await pg.evaluate(ids => { localStorage.setItem('gi-cesto', JSON.stringify({ t: Date.now(), itens: ids.map(id => ({ id, q: 10 })) })); }, VISIVEIS.map(m => m.variants[m.variants.length - 1]));
        await pg.reload({ waitUntil: 'networkidle' });
      }
      for (let w = 320; w <= 1600; w += (w < 1100 ? 20 : 100)) {
        await pg.setViewportSize({ width: w, height: 900 });
        const o = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (o > 0) sai.push(`${url} ${l} ${w}px (+${o})`);
      }
      await pg.fecha();
    }
  }
  chk(!sai.length, 'nenhuma pagina transborda para o lado, de 320 a 1600px', sai.slice(0, 5).join(' | ') || `${larguras.length} paginas x 2 linguas x 45 larguras, a loja com o cesto cheio`);

  const P = { width: 390, height: 844 };
  for (const l of ['en', 'pt']) {
    const pg = await pagina('index.html?lang=' + l, { vp: P, toque: true });
    const h = await pg.evaluate(() => { const f = document.querySelector('#heroM').getBoundingClientRect(), i = document.querySelector('#heroM img');
      const c = document.querySelector('#heroCap').getBoundingClientRect();
      return { centro: Math.abs(f.left - (innerWidth - f.right)) < 1.5 && Math.abs(c.left - f.left) < 1.5 && Math.abs(c.right - f.right) < 1.5, dentro: f.top >= 60 && f.bottom <= document.querySelector('#nav').getBoundingClientRect().top, fit: getComputedStyle(i).objectFit, palco: getComputedStyle(document.querySelector('#stage')).display }; });
    chk(h.dentro && h.fit === 'contain' && h.palco === 'none', `${l}, 390x844: sem palco, e a peca da abertura inteira no primeiro ecra (acima da barra de baixo)`);
    chk(h.centro, `${l}, 390x844: a peca da abertura e a legenda estao ao centro`);
    /* com as barras do Safari o ecra tem menos altura: a peca nao pode encolher por isso */
    const baixo = [];
    for (const [w, a] of [[390, 664], [360, 640], [430, 740]]) { await pg.setViewportSize({ width: w, height: a }); const x = await pg.evaluate(() => Math.round(document.querySelector('#heroM').getBoundingClientRect().width)); if (x < w * .85) baixo.push(`${w}x${a}: ${x}px`); }
    await pg.setViewportSize({ width: 600, height: 700 });      // aqui a peca e mais estreita do que a coluna: tem de ficar ao meio
    const meio = await pg.evaluate(() => { const f = document.querySelector('#heroM').getBoundingClientRect(); return [Math.round(f.left), Math.round(innerWidth - f.right)]; });
    chk(Math.abs(meio[0] - meio[1]) < 2 && meio[0] > 60, `${l}, 600px: a peca da abertura e a legenda estao ao centro`, meio.join(' / '));
    await pg.setViewportSize(P);
    chk(!baixo.length, `${l}: num telemovel com as barras do browser a vista, a peca ocupa a largura da coluna`, baixo.join(' | '));
    await pg.locator('#flip .fr').nth(2).tap(); await espera(pg, 200);
    const cap = await pg.textContent('#heroCap');
    chk(cap.includes(CONFIG.artworks.find(a => a.src === CONFIG.heroArt[2]).label) && cap.includes('3 / 6'), `${l}: tocar numa moldura troca a peca e a legenda`, cap);
    await pg.fecha();

    const pt = await pagina('trabalho.html?lang=' + l, { vp: P, toque: true });
    const vis = () => pt.evaluate(() => [...document.querySelectorAll('#wall .fr')].filter(b => b.getClientRects().length).length);
    const n0 = await vis(), botao = await pt.textContent('#more');
    await pt.tap('#more'); await espera(pt, 150);
    chk(n0 === CONFIG.wallPreview && botao === CONFIG.i18n[l].wallMore.replace('{n}', CONFIG.artworks.length) && (await vis()) === CONFIG.artworks.length,
      `${l}: a parede abre com ${CONFIG.wallPreview} e o botao mostra as ${CONFIG.artworks.length}`, botao);
    /* no telemovel a parede e uma grelha certa: as molduras todas iguais (4:5), duas
       colunas, e o nome de cada peca por baixo, numa linha. No ecra largo, as filas
       justificadas, sem nomes (o nome esta no palco). */
    const grelha = () => pt.evaluate(() => {
      const fs = [...document.querySelectorAll('#wall .fr')].filter(b => b.getClientRects().length), im = fs.map(b => b.querySelector('img').getBoundingClientRect());
      return { iguais: im.every(r => Math.abs(r.width - im[0].width) < 1 && Math.abs(r.height - im[0].height) < 1), ar: im[0].width / im[0].height,
        col: new Set(im.map(r => Math.round(r.left))).size,
        nomes: fs.filter(b => { const t = b.querySelector('.fr-t'); return t && t.getClientRects().length && t.textContent === (b._it.cap || b._it.label) && t.getBoundingClientRect().height <= 21; }).length, n: fs.length };
    });
    const g = await grelha();
    chk(g.iguais && Math.abs(g.ar - 0.8) < 0.01 && g.col === 2 && g.nomes === g.n, `${l}: no telemovel a parede e uma grelha certa de duas colunas, com o nome por baixo de cada peca`,
      `${g.col} colunas, ${g.nomes}/${g.n} nomes, ${g.ar.toFixed(3)}`);
    await pt.setViewportSize({ width: 1440, height: 900 }); await espera(pt, 150);
    const gL = await grelha();
    chk(!gL.iguais && gL.nomes === 0, `${l}: no ecra largo a parede volta as filas justificadas, sem os nomes por baixo`);
    await pt.fecha();

    /* cartoes de projeto compactos, menos o destacado */
    const pp = await pagina('projetos.html?lang=' + l, { vp: P, toque: true });
    const cart = await pp.evaluate(() => [...document.querySelectorAll('#projs .proj')].map(a => ({ feat: a.classList.contains('feat'), desc: !!a.querySelector('.proj-desc').getClientRects().length,
      capa: a.querySelector('.proj-cover').getBoundingClientRect().width / a.getBoundingClientRect().width })));
    chk(cart.every(c => (c.feat ? c.desc : !c.desc && c.capa < 0.5)), `${l}: no telemovel so o projeto destacado vai por extenso`);
    await pp.fecha();

    /* alvos de toque e recortes, em todas as paginas */
    const pequenos = [], cortes = [], rodape = [];
    for (const [url] of SITIO) {
      const q = await pagina(comLingua(url, l), { vp: P, toque: true });
      const m = await q.evaluate(() => [...document.querySelectorAll('a,button,input,textarea')].filter(e => e.getClientRects().length && !e.closest('.skip, h1, h2, h3, p:not(.links):not(.foot-links)'))
        .map(e => { const a = e.matches('input') ? e.closest('label') || e : e, r = a.getBoundingClientRect(); return { n: (a.textContent || a.getAttribute('aria-label') || a.className).trim().slice(0, 24), w: r.width, h: r.height }; })
        .filter(x => x.w < 43.5 || x.h < 43.5).map(x => `${x.n} ${Math.round(x.w)}x${Math.round(x.h)}`));
      m.forEach(x => pequenos.push(`${url.split('?')[0]}: ${x}`));
      const rd = await q.evaluate(() => { const fm = document.querySelector('#footMail');
        return { lista: document.querySelector('.foot-menu').getClientRects().length, mail: fm ? (fm.getClientRects().length ? fm.textContent : 'escondido') : null, pag: document.documentElement.dataset.page }; });
      if (rd.lista || (rd.pag === 'sobre' ? rd.mail !== null : rd.mail !== CONFIG.email)) rodape.push(`${url.split('?')[0]}: lista ${rd.lista}, email ${rd.mail}`);
      await carregaTudo(q); const rc = await recortes(q);
      [...rc.maus, ...rc.partidas].forEach(x => cortes.push(`${url.split('?')[0]}: ${x}`));
      await q.fecha();
    }
    chk(!pequenos.length, `${l}: todos os botoes e links tem pelo menos 44px, em todas as paginas`, pequenos.slice(0, 4).join(' | '));
    chk(!cortes.length, `${l}: nenhuma imagem cortada ou em falta no telemovel`, cortes.slice(0, 3).join(', ') || `${SITIO.length} paginas`);
    chk(!rodape.length, `${l}: no telemovel o rodape nao repete os caminhos (estao na barra de baixo) e traz o email (menos no Sobre, que o tem por cima)`, rodape.slice(0, 3).join(' | '));
  }
  /* A BARRA DE BAIXO (19 Nov 2026): no telemovel os caminhos ja nao estao atras
     de um botao "Menu". Cinco, sempre a vista no fundo do ecra, cada palavra
     inteira dentro do seu sitio (em ingles "Commissions" chegou a nao caber), do
     tamanho de um dedo, com a pagina aberta marcada; e o fim da pagina nao fica
     debaixo dela. Depois, o visualizador. */
  for (const [w, l] of [[390, 'en'], [390, 'pt'], [320, 'en'], [320, 'pt']]) {
    const pg = await pagina('trabalho.html?lang=' + l, { vp: { width: w, height: 700 }, toque: true });
    const b = await pg.evaluate(() => {
      const nav = document.querySelector('#nav'), r = nav.getBoundingClientRect(), vis = [...nav.querySelectorAll('a')].filter(a => a.getClientRects().length);
      const cs = getComputedStyle(document.documentElement), ta = s => getComputedStyle(document.querySelector(s)).touchAction;
      return { fixa: getComputedStyle(nav).position === 'fixed' && Math.abs(r.bottom - innerHeight) < 1, nomes: vis.map(a => a.dataset.nav),
        cabem: vis.filter(a => a.querySelector('span').getBoundingClientRect().width > a.getBoundingClientRect().width - 2).map(a => a.textContent),
        dedo: Math.min(...vis.map(a => Math.min(a.getBoundingClientRect().width, a.getBoundingClientRect().height))),
        marcada: vis.filter(a => a.getAttribute('aria-current') === 'true').map(a => a.dataset.nav), menu: !!document.querySelector('#menuBtn'),
        toque: cs.webkitTapHighlightColor === 'rgba(0, 0, 0, 0)' && ta('#nav a') === 'manipulation' && ta('.chip') === 'manipulation' && ta('#wall .fr') === 'manipulation' };
    });
    /* se a barra nao estiver debaixo do dedo (uma pagina mais larga que o ecra
       desloca-a), o toque falha: isso conta como falha deste teste, e o resto
       corre (o bug que a desloca e apanhado mais abaixo, no "transborda") */
    let u = null;
    try {
      await Promise.all([pg.waitForURL(/sobre\.html/, { timeout: 8000 }), pg.tap('#nav a[data-nav="about"]', { timeout: 8000 })]);
      await pg.waitForLoadState('networkidle'); u = new URL(pg.url());
    } catch (e) { u = null; }
    await pg.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await espera(pg, 600);
    const fim = await pg.evaluate(() => { const nav = document.querySelector('#nav').getBoundingClientRect(), nota = [...document.querySelectorAll('.foot-note')].pop().getBoundingClientRect();
      return { marcada: (document.querySelector('#nav a[aria-current="true"]') || { dataset: {} }).dataset.nav, livre: nota.bottom <= nav.top + 0.5 }; });
    chk(b.fixa && igual(b.nomes, ['work', 'projects', 'shop', 'comm', 'about']) && !b.cabem.length && b.dedo >= 44 && igual(b.marcada, ['work']) && !b.menu,
      `${w}px ${l}: os cinco caminhos sempre a vista na barra de baixo, cada palavra inteira, do tamanho de um dedo, a pagina aberta marcada`, b.cabem.join(', ') || `${b.dedo.toFixed(0)}px`);
    chk(!!u && u.pathname.endsWith('/sobre.html') && u.search === '?lang=' + l && fim.marcada === 'about' && fim.livre,
      `${w}px ${l}: tocar em Sobre leva a essa pagina; ate ao contacto fica marcado o Sobre, e o fim da pagina nao fica debaixo da barra`, `${fim.marcada}, ${fim.livre}`);
    if (w === 390 && l === 'en') chk(b.toque, 'no toque: nada pisca a cinzento e o clique sai logo (sem esperar pelo duplo toque)');
    await pg.goto(base + 'trabalho.html?lang=en', { waitUntil: 'networkidle' });
    await pg.locator('#wall .fr').nth(1).tap(); await espera(pg, 350);
    const v = await pg.evaluate(() => { const im = document.querySelector('#vPic').getBoundingClientRect();
      const por = [...document.querySelectorAll('#viewer button')].filter(b => b.getClientRects().length).filter(b => { const r = b.getBoundingClientRect(); return r.bottom > im.top + 1 && r.top < im.bottom - 1; }).length;
      return { aberto: document.querySelector('#viewer').open, por, dica: document.querySelector('#vHint').textContent, setas: [...document.querySelectorAll('.v-touch button')].filter(b => b.getClientRects().length).length }; });
    chk(v.aberto && v.por === 0 && v.setas === 2 && v.dica === CONFIG.i18n.en.lightboxHintTouch, `${w}px: no visualizador nenhum botao fica por cima da obra, e a dica e a do gesto`, v.dica);
    await pg.fecha();
  }

  /* contraste, nos dois temas, em todas as paginas */
  for (const tema of ['dark', 'light']) {
    for (const [url] of SITIO) {
      const pg = await pagina(comLingua(url, tema === 'dark' ? 'en' : 'pt'));
      if (tema === 'light') await pg.click('#theme');
      let maus = await pg.evaluate(() => {
        const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const cor = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
        const fundo = e => { for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x), b = cor(cs.backgroundColor); if (b && b.a > 0.99) return b.c; if (cs.backgroundImage !== 'none') return null; } return null; };
        const r = [];
        for (const e of document.querySelectorAll('body *')) {
          if (!e.getClientRects().length || e.closest('.sr,.plate,noscript,.skip')) continue;
          if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
          const cs = getComputedStyle(e); if (cs.visibility === 'hidden') continue;
          const f = fundo(e), t = cor(cs.color); if (!f || !t) continue;
          const a = lum(t.c), b = lum(f), q = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          const px = parseFloat(cs.fontSize), min = (px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700)) ? 3 : 4.5;
          if (q < min) r.push(`"${e.textContent.trim().slice(0, 22)}" ${q.toFixed(2)}:1`);
        }
        return { maus: [...new Set(r)], n: document.querySelectorAll('body *').length };
      });
      const medidos = maus.n; maus = maus.maus;
      chk(!maus.length && medidos > 40, `contraste, tema ${tema === 'dark' ? 'escuro' : 'claro'}: ${url.split('?')[0]}`, maus.slice(0, 4).join(' | '));
      await pg.fecha();
    }
  }
}

/* ============================================================ 5. projetos */
async function projetos() {
  tit('5. As paginas de projeto');
  for (const l of ['en', 'pt']) {
    const maus = [];
    for (const p of CONFIG.projects) {
      const pg = await pagina(`projeto.html?p=${p.key}&lang=${l}`);
      const tp = CONFIG.i18n[l].projects[p.key], n = p.rows ? p.gallery.length : 1 + (p.gallery || []).length;
      await carregaTudo(pg);
      const r = await pg.evaluate(() => ({ t: document.querySelector('#projTitle').textContent, k: document.querySelector('#projKicker').textContent, d: document.querySelector('#projDesc').textContent,
        n: document.querySelectorAll('#series .fr').length, grupos: [...document.querySelectorAll('#series .sheet-group')].map(g => [g.querySelector('p').textContent, g.querySelectorAll('.fr').length]),
        link: (document.querySelector('#projLinks a') || { getAttribute: () => '' }).getAttribute('href') || '', titulo: document.title, og: document.querySelector('meta[property="og:image"]').content,
        outros: document.querySelectorAll('#others a').length, bar: !!document.querySelector('#nav a'), palco: GI.palco() && GI.palco().p.k }));
      const rc = await recortes(pg);
      if (r.t !== tp.title || r.k !== tp.kicker || r.d !== tp.desc || r.n !== n) maus.push(`${p.key}: texto ou serie (${r.n}/${n})`);
      if (p.rows && !igual(r.grupos, p.rows.map(x => [CONFIG.i18n[l].deckRows[x[0]], x[1]]))) maus.push(`${p.key}: filas`);
      if (r.link !== (p.link || '')) maus.push(`${p.key}: link ${r.link}`);
      if (!r.titulo.startsWith(tp.title) || !r.og.endsWith(chave(p.src) + '.jpg')) maus.push(`${p.key}: titulo ou cartao`);
      if (r.outros !== CONFIG.projects.length - 1 || !r.bar || r.palco !== chave(p.src)) maus.push(`${p.key}: outros/barra/palco`);
      if (rc.maus.length || rc.partidas.length || pg.erros.length) maus.push(`${p.key}: ${[...rc.maus, ...rc.partidas, ...pg.erros].slice(0, 2).join(', ')}`);
      if ((await textoTodo(pg)).includes('—')) maus.push(`${p.key}: travessao`);
      await pg.fecha();
    }
    chk(!maus.length, `${l}: cada projeto com o seu texto, a serie inteira sem recortes, a capa no palco`, maus.slice(0, 4).join(' | ') || CHAVES.join(', '));
    const pg = await pagina(`projeto.html?p=nao-existe&lang=${l}`);
    const r = await pg.evaluate(() => [document.querySelector('#projTitle').textContent, document.querySelectorAll('#others a').length, document.querySelector('#seriesBlock').getClientRects().length]);
    chk(r[0] === CONFIG.i18n[l].projNotFound && r[1] === CONFIG.projects.length && r[2] === 0 && !pg.erros.length, `${l}: um projeto que nao existe diz que nao existe e mostra os outros`);
    await pg.fecha();
  }
  const pg = await pagina('projeto.html?p=deck&lang=en', { vp: { width: 390, height: 844 }, toque: true });
  const c = await pg.evaluate(() => { const f = document.querySelector('#projCover'); return { vis: f.getClientRects().length > 0, fit: getComputedStyle(f.querySelector('img')).objectFit }; });
  await pg.locator('#series .fr').nth(3).tap(); await espera(pg, 300);
  const v = await pg.evaluate(() => [document.querySelector('#viewer').open, document.querySelector('#vN').textContent]);
  chk(c.vis && c.fit === 'contain' && v[0] && v[1] === '004 / 023', 'telemovel: a capa inteira no cimo, e tocar numa carta abre-a', v[1]);
  await pg.fecha();
  /* num projeto em serie a capa ja e a primeira da serie: no telemovel vai em
     grande no cimo dela, e nao outra vez por cima (eram duas seguidas) */
  for (const p of CONFIG.projects.filter(x => (x.gallery || []).length && !x.rows)) {
    const ps = await pagina(`projeto.html?p=${p.key}&lang=pt`, { vp: { width: 390, height: 844 }, toque: true });
    await carregaTudo(ps);
    const s = await ps.evaluate(k => {
      const sb = document.querySelector('#series').getBoundingClientRect(), f = document.querySelector('#series .fr');
      const vezes = [...document.images].filter(i => i.getClientRects().length && new RegExp('/' + k + '\\.').test(i.currentSrc || i.src)).length;
      const linhas = [...document.querySelectorAll('#others .row-a span')].map(x => Math.round(x.getBoundingClientRect().height / parseFloat(getComputedStyle(x).lineHeight)));
      return { capa: document.querySelector('#projCover').getClientRects().length, larga: f.getBoundingClientRect().width / sb.width, primeira: f._it.p.k === k, vezes, linhas };
    }, chave(p.src));
    chk(!s.capa && s.larga > 0.95 && s.primeira && s.vezes === 1 && s.linhas.every(n => n <= 2),
      `telemovel, ${p.key}: a capa aparece uma vez (a primeira da serie, em grande), e os outros projetos leem-se em duas linhas no maximo`, `${s.vezes}x, ${s.larga.toFixed(2)}, linhas ${s.linhas.join('/')}`);
    await ps.fecha();
  }
}

/* ============================================================ 6. a loja */
async function loja() {
  tit('6. A loja e as comissoes');
  /* cada desenho e cor tem a sua fotografia e a miniatura do botao (22 Nov 2026):
     o campo `foto` monta o nome a partir das escolhas, e um nome sem ficheiro
     so se veria quando alguem escolhesse essa combinacao */
  const faltam = []; let fotos = 0;
  VISIVEIS.filter(m => m.foto).forEach(m => {
    const ops = m.opts.filter(o => m.foto.includes('{' + o.k + '}'));
    ops.reduce((acc, o) => acc.flatMap(e => o.v.map(v => ({ ...e, [o.k]: v }))), [{}]).forEach(e => {
      const n = m.foto.replace(/\{(\w+)\}/g, (_, k) => e[k].toLowerCase().replace(/\s+/g, '-'));
      ['images/merch/', 'images/merch/mini/'].forEach(d => { fotos++; if (!existsSync(join(PASTA, d + n + '.jpg'))) faltam.push(d + n); });
    });
  });
  chk(fotos > 0 && !faltam.length, 'cada desenho e cor do merch tem a sua fotografia e a sua miniatura', faltam.slice(0, 3).join(', ') || `${fotos} ficheiros`);
  for (const l of ['en', 'pt']) {
    const pg = await pagina('loja.html?lang=' + l);
    const T = CONFIG.i18n[l];
    chk(!pg.erros.length, `${l}: sem erros na consola`, pg.erros.slice(0, 2).join(' | '));
    const fora = pg.pedidos.filter(u => !u.startsWith(base) && !u.startsWith('data:'));
    chk(!fora.length, `${l}: nenhum pedido ao Shopify nem a outro servidor antes do clique`, fora.slice(0, 2).join(', '));
    const r = await pg.evaluate(() => ({ prods: [...document.querySelectorAll('#prods .prod')].map(a => a.id), palco: GI.palco() && GI.palco().kind,
      tam: [...document.querySelectorAll('#tee .opt[data-k="size"] input')].filter(i => i.checked).length, umaOpcao: document.querySelectorAll('#print .opt').length,
      fora: [...document.querySelectorAll('main a')].filter(a => a.id !== 'checkout' && a.hasAttribute('href') && a.hostname !== location.hostname).length, paraComm: [...document.querySelectorAll('#merch .links a')].map(a => a.innerText.replace(/\s*→$/, '')).join('|'),
      lr: (document.querySelector('#footLR') || {}).href, lrT: (document.querySelector('#footLR') || { textContent: '' }).textContent,
      comm: !!document.querySelector('#comissoes, #tiers'), vazio: document.querySelector('#bagEmpty').getClientRects().length > 0 }));
    chk(igual(r.prods, VISIVEIS.map(m => m.key)) && r.palco === 'photo', `${l}: um bloco por produto publicado (os retidos nao aparecem), e a fotografia no palco`, r.prods.join(', '));
    chk(r.tam === 0 && r.umaOpcao === 1, `${l}: o tamanho nao vem escolhido; uma opcao com um so valor nao se mostra`);
    chk(r.fora === 0 && r.paraComm === T.navComm && r.lr === CONFIG.livroReclamacoes && r.lrT.includes(T.footComplaints), `${l}: so o checkout sai do site, o caminho das comissoes diz o que e, e o Livro de Reclamacoes no rodape`);
    chk(!r.comm, `${l}: a loja e so o merch e o cesto (as comissoes tem a sua pagina)`);

    /* as comissoes, na sua pagina */
    const pc = await pagina('comissoes.html?lang=' + l);
    const c = await pc.evaluate(() => ({ tiers: [...document.querySelectorAll('#tiers .tier h2')].map(x => x.textContent.replace(/ →$/, '')), cta: document.querySelector('#commCta').getAttribute('href'),
      comm: document.querySelector('#comissoes').innerText, badge: document.querySelector('#commBadge').textContent, palco: GI.palco() && GI.palco().kind,
      lr: (document.querySelector('#footLR') || {}).href }));
    chk(igual(c.tiers, CONFIG.tiers.map(x => T.tiers[x.key].name)) && !/€|\d\s?%|\$/.test(c.comm) && c.badge === T[CONFIG.commissionsOpen ? 'commOpen' : 'commClosed'],
      `${l}: comissoes com os quatro formatos e nenhum preco`, c.tiers.join(' · '));
    /* as pecas de cada formato: todas la, nunca fan art, e uma escolha poe-na no palco */
    const ex = await pc.evaluate(() => [...document.querySelectorAll('#tiers .tier')].map(t => [...t.querySelectorAll('.fr')].map(b => [b._it.p.k, b.getAttribute('aria-label')])));
    const fan = new Set(CONFIG.artworks.filter(x => x.cat === 'fanart').map(x => x.src).concat(CONFIG.projects.filter(p => p.key === 'deck').flatMap(p => [p.src, ...p.gallery])));
    chk(ex.length === 4 && ex.every((t, i) => t.length === CONFIG.exemplos[CONFIG.tiers[i].key].length && t.length && t.every(x => x[1])) && !Object.values(CONFIG.exemplos).flat().some(x => fan.has(x.src)),
      `${l}: cada formato tem pelo menos uma peca que o mostra, e nenhuma e fan art`, ex.map(t => t.length).join('+'));
    await pc.locator('#tiers .fr').last().click(); await espera(pc, 500);
    chk((await pc.textContent('#stageCap')) === CONFIG.tiers.flatMap(x => CONFIG.exemplos[x.key]).pop().label, `${l}: escolher um exemplo poe-no no palco`);
    chk(c.cta === 'pedido.html?lang=' + l, `${l}: o botao das comissoes leva ao formulario, na mesma lingua`, c.cta);
    chk(c.palco === 'deco' && c.lr === CONFIG.livroReclamacoes, `${l}: nas comissoes, o elenco no palco e o Livro de Reclamacoes no rodape`);
    await pc.fecha();
    chk(!(await textoTodo(pg)).includes('—'), `${l}: nenhum travessao no que se le ou ouve`);

    /* o cesto */
    await pg.click('#tee .btn'); await espera(pg, 100);
    const semTam = await pg.evaluate(() => [GI.cesto().length, document.querySelector('#tee .msg').textContent]);
    chk(semTam[0] === 0 && semTam[1] === T.pickMissing, `${l}: sem tamanho nao entra no cesto, e diz porque`, semTam[1]);
    await pg.check('#tee input[value="Monk"]', { force: true }); await pg.check('#tee input[value="White"]', { force: true }); await pg.check('#tee input[value="M"]', { force: true });
    await pg.click('#tee .btn'); await espera(pg, 100);
    const link = await pg.getAttribute('#checkout', 'href');
    const posto = await pg.evaluate(() => [document.querySelector('#tee .msg').textContent, document.querySelector('#shopFollow').getClientRects().length]);
    chk(posto[0] === `${T.merchItems.tee.name}: ${T.addedLive}` && !posto[1], `${l}: diz que a peca ja esta no cesto, e o aviso de abertura nao aparece com a loja aberta`, posto.join(' | '));
    chk(link === `${CONFIG.shop}/cart/60968526905678:1`, `${l}: T-shirt Monk / White / M abre o checkout do Shopify com a variante certa`, link);
    await espera(pg, 400);
    const fo = await pg.evaluate(() => ({ card: document.querySelector('#tee .prod-photo').getAttribute('src'), alt: document.querySelector('#tee .prod-photo').alt,
      minis: [...document.querySelectorAll('#tee .chip-img')].map(i => i.getAttribute('src')), palco: GI.palco() && GI.palco().url }));
    chk(fo.card === 'images/merch/tshirt-monk-white.jpg' && fo.alt.includes('Monk') && fo.palco === fo.card
      && igual(fo.minis, ['queen', 'monk', 'sumo'].map(d => `images/merch/mini/tshirt-${d}-white.jpg`)),
      `${l}: escolher Monk e branco troca a fotografia do cartao e do palco, e as miniaturas passam a branco`, `${fo.card}; palco ${fo.palco}`);
    const fab = await pg.evaluate(() => { const f = document.querySelector('#fab'); return [f.classList.contains('on'), f.textContent]; });
    chk(fab[0] && fab[1] === `${T.bagShort} · 1`, `${l}: com o cesto fora do ecra, aparece o botao flutuante do cesto`, fab[1]);
    await pg.click('#print .btn'); await pg.click('#bagLines li:first-child .qty button:last-child'); await espera(pg, 100);
    const c2 = await pg.evaluate(() => ({ t: document.querySelector('#bagTotal').textContent, href: document.querySelector('#checkout').getAttribute('href'), n: document.querySelectorAll('#bagLines li').length,
      nomes: [...document.querySelectorAll('#bagLines .qty button')].map(b => b.getAttribute('aria-label')) }));
    const total = 2 * Number(CONFIG.merch.find(m => m.key === 'tee').price) + Number(CONFIG.merch.find(m => m.key === 'print').price);
    chk(c2.t === `${total} €` && c2.n === 2 && /:2,\d+:1$/.test(c2.href) && c2.nomes.every(x => x && x.length > 8), `${l}: o cesto soma, e cada botao de quantidade diz de que peca e`, `${c2.t}; ${c2.nomes[0]}`);
    await pg.reload({ waitUntil: 'networkidle' });
    const c3 = await pg.evaluate(() => GI.cesto().map(x => x.q).join(','));
    await pg.click('#bagLines li:last-child .qty button:first-child'); await espera(pg, 80);
    const c4 = await pg.evaluate(() => GI.cesto().length);
    chk(c3 === '2,1' && c4 === 1, `${l}: o cesto fica guardado ao recarregar, e tirar a ultima unidade tira a linha`);
    await carregaTudo(pg); const rc = await recortes(pg);
    chk(!rc.maus.length && !rc.partidas.length, `${l}: nenhuma imagem cortada ou em falta`, [...rc.maus, ...rc.partidas].slice(0, 3).join(', '));
    await pg.fecha();
  }
  /* um cesto guardado com nomes herdados de Object nao entra nem parte a loja (24 Nov 2026) */
  {
    const pc = await pagina('loja.html?lang=en');
    await pc.evaluate(() => { localStorage.setItem('gi-cesto', JSON.stringify({ t: Date.now(), itens: [{ id: 'constructor', q: 1 }, { id: '__proto__', q: 2 }] })); });
    await pc.reload({ waitUntil: 'networkidle' });
    const r = await pc.evaluate(() => ({ n: GI.cesto().length, prods: document.querySelectorAll('#prods .prod').length, href: document.querySelector('#checkout').getAttribute('href') }));
    chk(!pc.erros.length && r.n === 0 && r.prods === VISIVEIS.length && !/constructor|__proto__/.test(r.href), 'um cesto guardado com "constructor" ou "__proto__" e ignorado, e a loja abre normal', pc.erros[0] || '');
    await pc.fecha();
  }
  const pg = await pagina('loja.html?lang=pt#print', { vp: { width: 390, height: 844 }, toque: true });
  await espera(pg, 700);
  const f = await pg.evaluate(() => { const a = document.querySelector('#print'), i = a.querySelector('.prod-photo'), r = i.getBoundingClientRect(); return { topo: a.getBoundingClientRect().top, q: r.width / r.height }; });
  chk(Math.abs(f.topo) < 160 && Math.abs(f.q - 1) < 0.02, 'telemovel: loja.html#print chega ao print, e a fotografia nao esta esticada', `${f.q.toFixed(2)}`);
  await pg.fecha();
}

/* o formulario do pedido (26 Dez 2026): o que o Netlify vai ler no html, e o que acontece ao enviar */
async function pedido() {
  tit('6c. O formulario do pedido');
  const html = le('pedido.html').replace(/<!--[\s\S]*?-->/g, ''), form = (html.match(/<form [^>]*>/g) || []);
  const nomes = [...new Set([...html.matchAll(/<(?:input|textarea)[^>]* name="([^"]+)"/g)].map(m => m[1]))].join(' ');
  chk(form.length === 1 && /name="pedido-comissao"/.test(form[0]) && /method="POST"/.test(form[0]) && /data-netlify="true"/.test(form[0]) && /netlify-honeypot="bot-field"/.test(form[0])
    && nomes === 'form-name subject Idioma bot-field Formato Nome email Personagem Referencias Pose Cores Data Uso_comercial',
    'o html tem o formulario que o Netlify regista, com os nomes que a tarefa das comissoes le', nomes);
  /* o Netlify da a cada resposta, no email do aviso, o nome da etiqueta ESCRITA no html: vazia ou repetida, a resposta perde-se */
  const etiquetas = [...html.matchAll(/<label for="f-\w+">(.*?)<\/label>/g)].map(m => m[1].replace(/<[^>]*>/g, '').trim()).join(' ');
  chk(etiquetas === 'Nome Email Personagem Referencias Pose Cores Data', 'cada etiqueta ja vem escrita no html, para as respostas chegarem no email do Netlify', etiquetas);
  const FORMATOS = ['Headshot / Bust', 'Half Body', 'Full Body', 'Character Sheet'];      // os valores de Produto no Notion
  for (const l of ['en', 'pt']) {
    const T = CONFIG.i18n[l], P = T.pedido, pg = await pagina('pedido.html?lang=' + l, { vp: { width: 390, height: 844 }, toque: true });
    let resposta = 200; const envios = [];
    await pg.route(u => u.pathname === '/', q => { if (q.request().method() !== 'POST') return q.continue(); envios.push(new URLSearchParams(q.request().postData())); return resposta ? q.fulfill({ status: resposta, body: '' }) : q.abort(); });
    const ini = await pg.evaluate(() => ({ v: [...document.querySelectorAll('[name="Formato"]')].map(i => i.value), t: [...document.querySelectorAll('[data-campo="Formato"] .chip')].map(i => i.textContent.trim()),
      semNome: [...document.querySelectorAll('#pedForm input:not([type="hidden"]):not([name="bot-field"]),#pedForm textarea')].filter(i => !i.labels.length || !i.labels[0].textContent.trim()).length,
      letra: Math.min(...[...document.querySelectorAll('.field input:not([type="radio"]),.field textarea')].map(e => parseFloat(getComputedStyle(e).fontSize))), lr: (document.querySelector('#footLR') || {}).href, texto: document.querySelector('main').innerText }));
    chk(igual(ini.v, FORMATOS) && igual(ini.t, CONFIG.tiers.map(x => T.tiers[x.key].name)) && !ini.semNome && ini.letra >= 16 && ini.lr === CONFIG.livroReclamacoes && !/€|\d\s?%/.test(ini.texto),
      `${l}: os quatro formatos, cada campo com nome, letra de 16px (sem zoom no iPhone), sem precos, com o Livro de Reclamacoes`, `${ini.letra}px`);
    const dica = () => pg.evaluate(() => { const d = document.getElementById(document.querySelector('#f-Referencias').getAttribute('aria-describedby') || '-'); return d ? d.innerText : ''; });
    const dica1 = await dica(); await pg.fill('#f-Referencias', 'x'); await pg.fill('#f-Referencias', '');
    chk(dica1 === P.refsHint && await dica() === P.refsHint, `${l}: as referencias dizem o que fazer com imagens, e o leitor de ecra ouve-o`, dica1);
    await pg.click('#pedEnvia'); await espera(pg, 100);
    const vazio = await pg.evaluate(() => ({ e: [...document.querySelectorAll('.field .msg')].map(m => m.textContent), foco: document.activeElement.name, ligados: [...document.querySelectorAll('[aria-invalid]')].every(x => document.getElementById(x.getAttribute('aria-describedby'))) }));
    chk(!envios.length && igual(vazio.e, [P.pickFormat, P.missing, P.missing, P.missing]) && vazio.foco === 'Formato' && vazio.ligados, `${l}: por preencher nao se envia, e cada campo diz o que falta`, vazio.e.join(' | '));
    await pg.check('[name="Formato"][value="Half Body"]', { force: true }); await pg.fill('#f-Nome', 'Ana'); await pg.fill('#f-email', 'ana-sem-arroba'); await pg.fill('#f-Personagem', 'Uma maga\nde azul');
    await pg.click('#pedEnvia'); await espera(pg, 100);
    const erroEmail = await pg.evaluate(() => [...document.querySelectorAll('.field .msg')].map(m => m.textContent));
    chk(!envios.length && igual(erroEmail, [P.badEmail]), `${l}: um email mal escrito nao passa`, erroEmail.join(' | '));
    await pg.fill('#f-email', 'ana@exemplo.pt');
    /* o rascunho: recarregar, ou ir a outra pagina e voltar, nao apaga nada */
    const escrito = () => pg.evaluate(() => [document.querySelector('#f-Nome').value, document.querySelector('#f-email').value, document.querySelector('#f-Personagem').value, (document.querySelector('[name="Formato"]:checked') || {}).value].join('|'));
    await pg.reload(); const r1 = await escrito(); await pg.click('.back'); await pg.waitForSelector('#commCta'); await pg.click('#commCta'); await pg.waitForSelector('#pedForm'); const r2 = await escrito();
    chk(r1 === 'Ana|ana@exemplo.pt|Uma maga\nde azul|Half Body' && r2 === r1, `${l}: recarregar ou sair e voltar nao apaga o que foi escrito`, JSON.stringify([r1, r2]));
    /* tocar num formato abre o pedido com ele escolhido, sem apagar o resto; uma escolha feita depois sobrevive a recarregar */
    const nomes = CONFIG.tiers.map(x => T.tiers[x.key].name), abertos = [];
    for (let i = 0; i < nomes.length; i++) {
      await pg.click('.back'); await pg.waitForSelector('#tiers .tier'); await pg.locator('#tiers .tier-t p').nth(i).click({ force: true }); await pg.waitForSelector('#pedForm');
      abertos.push(await pg.evaluate(() => [document.querySelector('[name="Formato"]:checked').closest('label').textContent.trim(), document.querySelector('#f-Nome').value, location.search.includes('formato')].join('|')));
    }
    chk(igual(abertos, nomes.map(n => n + '|Ana|false')), `${l}: tocar num formato abre o pedido com esse formato escolhido`, abertos.join(' ; '));
    await pg.check('[name="Formato"][value="Half Body"]', { force: true }); await pg.reload(); const r3 = await escrito();
    await pg.goto(pg.url().replace(/\?.*/, '') + '?lang=' + l + '&formato=constructor'); const r4 = await escrito();
    chk(r3 === r1 && r4 === r1, `${l}: a escolha feita depois fica, e um formato inventado no endereco nao muda nada`, JSON.stringify([r3, r4]));
    /* falha: nada se perde, e o email leva o que foi escrito */
    resposta = 0; await pg.click('#pedEnvia'); await espera(pg, 250);
    const f = await pg.evaluate(() => ({ m: document.querySelector('#pedMsg').textContent, a: document.querySelector('#pedMail').getClientRects().length, h: decodeURIComponent(document.querySelector('#pedMail').href), n: document.querySelector('#f-Nome').value, d: document.querySelector('#pedEnvia').disabled }));
    chk(f.m === P.failed && f.a > 0 && f.n === 'Ana' && !f.d && f.h.includes(T.mailSubject) && /\nFormato?: Half Body\n/.test(f.h) && f.h.includes(': Uma maga, de azul\n') && f.h.endsWith('\nAna'),
      `${l}: se o envio falhar diz-se, nada se apaga, e pode ir por email com o que foi escrito`, f.h.slice(0, 90).replace(/\n/g, ' '));
    /* a mensagem ve-se mesmo quando o botao esta encostado a barra de baixo (30 Dez 2026) */
    await pg.evaluate(() => { const b = document.querySelector('#pedEnvia').getBoundingClientRect(), n = document.querySelector('.nav').getBoundingClientRect(); scrollBy({ top: b.bottom - n.top + 8, behavior: 'instant' }); });
    const encostado = await pg.evaluate(() => document.querySelector('#pedPorEmail').getBoundingClientRect().bottom > document.querySelector('.nav').getBoundingClientRect().top);
    await pg.evaluate(() => document.querySelector('#pedEnvia').click()); await espera(pg, 300);
    const aVista = await pg.evaluate(() => { const t = document.querySelector('.nav').getBoundingClientRect().top, m = document.querySelector('#pedMsg').getBoundingClientRect(), a = document.querySelector('#pedPorEmail').getBoundingClientRect();
      return [m.top > 64 && a.height > 0 && a.bottom <= t, document.activeElement.id]; });
    chk(encostado && aVista[0] && aVista[1] === 'pedEnvia', `${l}: se o envio falhar, a mensagem fica a vista, acima da barra de baixo`, JSON.stringify([encostado, aVista]));
    /* mudar de lingua a meio nao apaga nada */
    await pg.click('#lang'); await espera(pg, 100);
    const meio = await pg.evaluate(() => [document.querySelector('#f-Nome').value, (document.querySelector('[name="Formato"]:checked') || {}).value, document.querySelector('#pedLingua').value].join());
    await pg.click('#lang'); await espera(pg, 100);
    chk(meio === `Ana,Half Body,${l === 'en' ? 'PT' : 'EN'}`, `${l}: mudar de lingua a meio nao apaga o que foi escrito`, meio);
    envios.length = 0; resposta = 200; await pg.click('#pedEnvia'); await espera(pg, 300);
    const e = envios[0], ok = await pg.evaluate(() => ({ ok: document.querySelector('#pedOk').innerText, form: document.querySelector('#pedForm').getClientRects().length, foco: document.activeElement.id }));
    chk(envios.length === 1 && e.get('form-name') === 'pedido-comissao' && e.get('subject') === `${T.mailSubject} · Ana · Half Body` && e.get('Idioma') === l.toUpperCase() && e.get('Formato') === 'Half Body' && e.get('email') === 'ana@exemplo.pt' && e.get('bot-field') === '',
      `${l}: o pedido vai para o proprio dominio, com o formato, o email, a lingua e o assunto (com o nome e o formato)`, String(e).slice(0, 80));
    chk(ok.ok.includes(P.okTitle) && !ok.form && ok.foco === 'pedOk', `${l}: depois de enviado, a pagina confirma e o leitor de ecra ouve-o`);
    const fim = await pg.evaluate(() => [document.querySelector('#pedPara').textContent, sessionStorage.getItem('gi-pedido'), document.querySelector('#pedT').getClientRects().length]);
    await pg.click('#lang'); await espera(pg, 100); const outra = await pg.textContent('#pedPara'); await pg.click('#lang'); await espera(pg, 100);
    const okTo = x => CONFIG.i18n[x].pedido.okTo.replace('{email}', 'ana@exemplo.pt').replace('{meu}', CONFIG.email);
    chk(fim[0] === okTo(l) && outra === okTo(l === 'en' ? 'pt' : 'en') && !fim[1] && !fim[2], `${l}: depois de enviado, diz para que email vai a resposta e o rascunho apaga-se`, fim.join(' | '));
    const largos = [];
    await pg.reload(); await pg.click('#pedEnvia');
    for (let w = 320; w <= 1600; w += 80) { await pg.setViewportSize({ width: w, height: 900 }); const x = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (x > 0) largos.push(`${w}: ${x}`); }
    chk(!largos.length, `${l}: o formulario nao transborda, de 320 a 1600px, com os avisos a vista`, largos.join(' | '));
    await pg.fecha();
  }
}

/* a pagina de privacidade (1 Jan 2027): diz o que e verdade agora, e chega-se la de todo o lado */
async function privacidade() {
  tit('6d. A privacidade');
  const chaves = [...new Set([...le('site.js').matchAll(/'(gi-[a-z]+)'/g)].map(m => m[1]))].sort();
  chk(igual(chaves, ['gi-capa', 'gi-cesto', 'gi-estat', 'gi-pedido']), 'o que fica no browser e o que a pagina de privacidade conta (uma chave nova obriga a mudar o texto)', chaves.join(', '));
  for (const l of ['en', 'pt']) {
    const P = CONFIG.i18n[l].priv, tits = (loja, ga) => P.parts.filter(s => (s.so !== 'loja' || loja) && (s.so !== 'ga' || ga)).map(s => s.h);
    const pg = await pagina('privacidade.html?lang=' + l, { vp: { width: 390, height: 844 }, toque: true }), ver = () => pg.evaluate(() => [...document.querySelectorAll('#priv h2')].map(h => h.textContent));
    const aberta = await ver(); LOJA_ABERTA = false; await pg.reload({ waitUntil: 'networkidle' }); const fechada = await ver(); LOJA_ABERTA = true;
    chk(!pg.erros.length && igual(aberta, tits(true, false)) && igual(fechada, tits(false, false)), `${l}: a parte da loja so aparece com a loja aberta, e a do Google so com o Google ligado`, pg.erros[0] || fechada.join(', '));
    const r = await pg.evaluate(() => ({ t: document.querySelector('#privacidade').innerText, mails: [...document.querySelectorAll('#priv a')].map(a => a.getAttribute('href')) }));
    chk(!/\{|undefined/.test(r.t) && r.mails.length === 2 && r.mails.every(m => m === 'mailto:' + CONFIG.email), `${l}: com o email para os pedidos sobre os dados`, r.mails.join(', '));
    const largos = []; for (let w = 320; w <= 1600; w += 80) { await pg.setViewportSize({ width: w, height: 900 }); const x = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (x > 0) largos.push(`${w}: ${x}`); }
    chk(!largos.length, `${l}: nao transborda, de 320 a 1600px`, largos.join(' | '));
    await pg.fecha();
    const sem = [];
    for (const u of PAGINAS) { const q = await pagina(comLingua(u === 'projeto.html' ? u + '?p=sok' : u, l)); const a = await q.evaluate(() => [...document.querySelectorAll('#footPriv, .nota a')].filter(a => a.getClientRects().length).map(a => a.getAttribute('href') + a.textContent.length)); if (a.length !== (u === 'pedido.html' ? 2 : 1) || !a.every(x => x.startsWith('privacidade.html?lang=' + l) && !x.endsWith('0'))) sem.push(u); await q.fecha(); }
    chk(!sem.length, `${l}: todas as paginas levam a privacidade, e o formulario tambem`, sem.join(', '));
  }
}

/* a loja antes de abrir: ve-se o que ai vem, e nada se compra */
async function lojaFechada() {
  tit('6b. A loja fechada (shopOpen:false, "Abre em breve")');
  LOJA_ABERTA = false;
  for (const l of ['en', 'pt']) {
    const T = CONFIG.i18n[l], pg = await pagina('loja.html?lang=' + l);
    /* quem tinha um cesto guardado de antes nao chega ao checkout */
    await pg.evaluate(id => localStorage.setItem('gi-cesto', JSON.stringify({ t: Date.now(), itens: [{ id, q: 1 }] })), VISIVEIS[0].variants[0]);
    await pg.reload({ waitUntil: 'networkidle' });
    const r = await pg.evaluate(() => { const ve = s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).length;
      return { badge: document.querySelector('#shopDrop').textContent, prods: ve('#prods .prod'), compra: ve('.buy, #checkout, #cesto, .price'), fab: document.querySelector('#fab').classList.contains('on'),
        tam: ve('.opt[data-k="size"]'), des: ve('#tee .opt[data-k="design"]'), cesto: GI.cesto().length, texto: document.querySelector('main').innerText, palco: GI.palco() && GI.palco().kind,
        shopify: [...document.querySelectorAll('a')].filter(a => a.getClientRects().length && /myshopify/.test(a.href)).length }; });
    chk(!pg.erros.length && r.badge === T.shopSoon && r.prods === VISIVEIS.length && r.palco === 'photo', `${l}: diz "${T.shopSoon}" e mostra os produtos`, pg.erros[0] || `${r.prods}`);
    chk(!r.compra && !r.fab && !r.tam && !r.cesto && !r.shopify && !/€/.test(r.texto), `${l}: sem preco, tamanho, botao de compra, cesto nem caminho para o Shopify`, JSON.stringify({ ...r, texto: undefined }));
    const av = await pg.evaluate(() => { const a = document.querySelector('#shopIg'); return [a.getClientRects().length, a.href, a.closest('div').innerText.replace(/\s+/g, ' ')]; });
    chk(av[0] && av[1] === CONFIG.instagram && av[2].includes(T.shopFollow) && av[2].includes(T.shopFollowBtn), `${l}: a loja fechada diz onde sai o aviso, com o Instagram a mao`, av.join(' | '));
    chk(await pg.evaluate(() => getComputedStyle(document.querySelector('#shopDrop')).fontFamily === getComputedStyle(document.body).fontFamily), `${l}: o distintivo da loja na letra dos outros`);
    await pg.check('#tee input[value="Monk"]', { force: true }); await espera(pg, 400);
    chk(r.des === 1 && (await pg.getAttribute('#tee .prod-photo', 'src')) === 'images/merch/tshirt-monk-black.jpg', `${l}: os desenhos continuam a poder ver-se`);
    chk(!(await textoTodo(pg)).includes('—'), `${l}: nenhum travessao`);
    const largos = [];
    for (let w = 320; w <= 1600; w += 40) { await pg.setViewportSize({ width: w, height: 900 }); const x = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (x > 0) largos.push(`${w}: ${x}`); }
    chk(!largos.length, `${l}: nao transborda, de 320 a 1600px`, largos.slice(0, 4).join(' | '));
    await pg.fecha();
  }
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) { const v = await cls('loja.html', vp, false); chk(v < 0.02, `loja fechada, ${vp.width}px: nada salta ao abrir`, v.toFixed(4)); }
  LOJA_ABERTA = true;
  /* o distintivo ao lado do titulo, no telemovel */
  for (const l of ['en', 'pt']) for (const width of [360, 390]) {
    const pg = await pagina('comissoes.html?lang=' + l, { vp: { width, height: 800 }, toque: true });
    const d = await pg.evaluate(() => { const a = document.querySelector('#commT').getBoundingClientRect(), b = document.querySelector('#commBadge').getBoundingClientRect(); return b.left >= a.right && b.top < a.bottom && b.right <= innerWidth; });
    chk(d, `${l}, ${width}px: "${CONFIG.i18n[l].commTitle}" e o distintivo na mesma linha`);
    await pg.fecha();
  }
}

/* ============================================================ 7. o resto */
async function resto() {
  tit('7. Tema, movimento, 404, disco');
  for (const pag of [...PAGINAS, 'nao/existe/aqui']) {
    const pg = await pagina(pag + (pag === 'projeto.html' ? '?p=sok' : ''), { esquema: 'light' });
    const r = await pg.evaluate(() => [getComputedStyle(document.body).backgroundColor, document.fonts.check('700 20px "Shippori Mincho B1"'), document.title]);
    chk(r[0] === 'rgb(3, 4, 7)' && r[1], `${pag === 'nao/existe/aqui' ? '404 (num endereco qualquer)' : pag}: abre no escuro mesmo com o sistema em claro, com as letras da casa`, r[2]);
    if (pag === 'nao/existe/aqui') {
      const q = await pg.evaluate(() => ({ t: document.body.innerText, href: document.querySelector('a').getAttribute('href'), selo: (document.querySelector('aside img') || {}).naturalWidth > 0 }));
      chk(q.t.includes('404') && q.t.includes('Esta página não existe.') && q.t.includes("This page doesn't exist.") && q.href === '/' && q.selo, '404: nas duas linguas, com o caminho para o inicio e o selo');
    }
    await pg.fecha();
  }
  /* o botao do tema: claro e de volta */
  const pt = await pagina('index.html?lang=en');
  const tc = () => pt.evaluate(() => document.querySelector('meta[name="theme-color"]').content.toUpperCase());
  await pt.click('#theme'); const claro = await pt.evaluate(() => getComputedStyle(document.body).backgroundColor), tcClaro = await tc();
  await pt.click('#theme'); const escuro = await pt.evaluate(() => getComputedStyle(document.body).backgroundColor), tcEscuro = await tc();
  chk(claro === 'rgb(243, 244, 246)' && escuro === 'rgb(3, 4, 7)', 'o botao ◐ passa a claro e volta');
  chk(tcClaro === '#F3F4F6' && tcEscuro === '#030407', 'a barra de estado do telemovel segue o tema (theme-color)', `${tcClaro}, ${tcEscuro}`);
  await pt.fecha();

  /* prefers-reduced-motion: nenhuma transicao com duracao, nenhuma animacao a correr */
  for (const [url, vp, prep] of [['trabalho.html', { width: 1440, height: 900 }, 'visor'], ['trabalho.html', { width: 390, height: 844 }, null], ['index.html', { width: 1440, height: 900 }, null],
    ['loja.html', { width: 1440, height: 900 }, null], ['comissoes.html', { width: 1440, height: 900 }, null], ['pedido.html', { width: 1440, height: 900 }, null], ['privacidade.html', { width: 1440, height: 900 }, null], ['sobre.html', { width: 1440, height: 900 }, null], ['projeto.html?p=tr', { width: 1440, height: 900 }, null]]) {
    const pg = await pagina(url, { vp, reduz: true, toque: vp.width < 700 });
    if (prep === 'visor') { await pg.evaluate(() => document.querySelector('#wall .fr').click()); await pg.evaluate(() => document.querySelector('#wall .fr').click()); await espera(pg, 200); }
    const r = await pg.evaluate(() => {
      const maus = [];
      const dura = cs => cs.transitionDuration.split(',').some(d => parseFloat(d) > 0) || cs.animationName !== 'none';
      for (const e of document.querySelectorAll('*')) {
        if (dura(getComputedStyle(e))) maus.push(e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]);
        for (const ps of ['::before', '::after']) if (dura(getComputedStyle(e, ps))) maus.push(e.tagName.toLowerCase() + ps);
      }
      return { maus: [...new Set(maus)], anim: document.getAnimations().length };
    });
    chk(!r.maus.length && r.anim === 0, `movimento reduzido: ${url.split('?')[0]} ${vp.width}px${prep ? ' com o ' + prep + ' aberto' : ''}`, r.maus.slice(0, 4).join(', ') || 'tudo parado');
    await pg.fecha();
  }

  /* aberto do disco (file://), como o Frede o abre no computador */
  for (const [f, sel, n] of [['index.html', '#flip .fr', 6], ['trabalho.html', '#wall .fr', CONFIG.artworks.length], ['projetos.html', '#projs .proj', CONFIG.projects.length],
    ['loja.html', '#prods .prod', VISIVEIS.length], ['comissoes.html', '#tiers .tier', CONFIG.tiers.length], ['pedido.html', '#pedForm .field', 9], ['privacidade.html', '#priv h2', 6 + (CONFIG.shopOpen ? 1 : 0) + (CONFIG.analytics.id ? 1 : 0)], ['sobre.html', '#tl li', CONFIG.timeline.length], ['projeto.html', '#series .fr', 4]]) {
    const pg = await pagina(pathToFileURL(join(PASTA, f)).href + (f === 'projeto.html' ? '?p=tr' : ''));
    await espera(pg, 300);
    const r = await pg.evaluate(s => ({ n: document.querySelectorAll(s).length, img: [...document.images].some(i => i.naturalWidth > 0), bar: document.querySelectorAll('#nav a').length, links: [...document.querySelectorAll('a[data-go]')].every(a => a.getAttribute('href').includes('lang=')) }), sel);
    const erros = pg.erros.filter(e => !/woff2|ERR_FAILED/.test(e));
    chk(r.n === n && r.img && r.bar === 6 && r.links && !erros.length, `file://: ${f} abre do disco e desenha-se`, erros.slice(0, 2).join(' | ') || `${r.n} pecas`);
    await pg.fecha();
  }

  /* leitores de ecra: cada etiqueta segue a lingua */
  for (const [url] of SITIO) {
    const et = {};
    for (const l of ['en', 'pt']) {
      const pg = await pagina(url + (url.includes('?') ? '&' : '?') + 'lang=' + l);
      await pg.evaluate(() => { const b = document.querySelector('.fr'); if (b) { b.click(); b.click(); } });      // abre o visualizador, para as etiquetas dele contarem
      await espera(pg, 150);
      et[l] = await pg.evaluate(() => [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')));
      await pg.fecha();
    }
    const nomes = new Set([CONFIG.artistName, CONFIG.realName, ...CONFIG.artworks.map(a => a.label), 'Instagram',
      ...['en', 'pt'].flatMap(l => [...Object.values(CONFIG.i18n[l].projects).map(p => p.title), ...Object.values(CONFIG.i18n[l].merchItems).map(m => m.name)])]);
    const iguais = et.en.filter((x, i) => x === et.pt[i] && !nomes.has(x) && /[a-z]{3}/i.test(x));
    chk(et.en.length === et.pt.length && et.en.length >= 5 && !iguais.length, `leitores de ecra: ${url.split('?')[0]}, cada etiqueta le-se na lingua da pagina`, iguais.slice(0, 3).join(' | ') || `${et.en.length} etiquetas`);
  }

  /* nada salta ao carregar (CLS) */
  const medidas = [['index.html?lang=en', { width: 1440, height: 900 }], ['trabalho.html?lang=pt', { width: 1440, height: 900 }], ['trabalho.html?lang=en', { width: 390, height: 844 }],
    ['loja.html?lang=pt', { width: 1440, height: 900 }], ['index.html?lang=pt', { width: 390, height: 844 }], ['loja.html?lang=en', { width: 390, height: 844 }],
    ['projetos.html?lang=en', { width: 1440, height: 900 }], ['comissoes.html?lang=pt', { width: 390, height: 844 }], ['pedido.html?lang=pt', { width: 390, height: 844 }], ['pedido.html?lang=en', { width: 1440, height: 900 }], ['sobre.html?lang=en', { width: 1440, height: 900 }],
    ['projeto.html?p=deck&lang=en', { width: 1440, height: 900 }], ['projeto.html?p=sok&lang=pt', { width: 390, height: 844 }]];
  for (const [url, vp] of medidas) {
    const v = await cls(url, vp, false);
    chk(v < 0.01, `CLS ${url.split('?')[0]} ${vp.width}px`, v.toFixed(4));
  }
}

/* ============================================================ 9. a pagina nao salta numa linha lenta */
/* Estava no fim da parte 7 e demorava mais do que tudo o resto junto. Sozinha (26 Dez 2026), as
   quatro paginas podem correr ao mesmo tempo em quatro processos: --so 9 --pagina 0 (a 3). */
const LENTAS = [['index.html?lang=en', { width: 1440, height: 900 }], ['trabalho.html?lang=pt', { width: 1440, height: 900 }],
  ['trabalho.html?lang=en', { width: 390, height: 844 }], ['loja.html?lang=pt', { width: 1440, height: 900 }]];
async function linhaLenta() {
  tit('9. Linha lenta (400 kbps)');
  if (RAPIDO) { console.log('  (--rapido: o CLS em linha lenta ficou por medir)'); return; }
  const qual = arg('--pagina');
  if (qual !== null && !LENTAS[qual]) { mau('--pagina vai de 0 a ' + (LENTAS.length - 1), qual); return; }
  for (const [url, vp] of qual === null ? LENTAS : [LENTAS[qual]]) {
    const vs = [];
    for (let i = 0; i < 3; i++) vs.push(await cls(url, vp, true));      // tres vezes: um salto destes nem sempre aparece
    chk(Math.max(...vs) < 0.02, `CLS em linha lenta (400 kbps) ${url.split('?')[0]} ${vp.width}px`, vs.map(v => v.toFixed(4)).join(' / '));
  }
}


/* ============================================================ 8. Estatisticas (Google Analytics) */
/* O site so fala com o Google depois de o visitante aceitar, e so com um ID no CONFIG. Aqui o ID
   (G-TEST123456) entra por cima do dados.js, sem tocar nos ficheiros, e o Google e uma resposta
   vazia: nenhum pedido sai da maquina. */
async function estatisticas() {
  tit('8. Estatisticas (Google Analytics): so depois de aceitar');
  const ID = 'G-TEST123456', CH = 'gi-estat';
  const GOOGLE = u => /googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net/.test(u);
  const T = l => CONFIG.i18n[l];
  /* abre uma pagina com o ID posto; o: { semId, escolha: 'sim'|'nao', gpc, dnt, vp, toque, reduz, esquema } */
  async function abre(url, o = {}) {
    const ctx = await browser.newContext({ viewport: o.vp || { width: 1440, height: 900 }, hasTouch: !!o.toque, isMobile: !!o.toque,
      reducedMotion: o.reduz ? 'reduce' : 'no-preference', colorScheme: o.esquema || 'dark' });
    const pg = await ctx.newPage();
    pg.erros = []; pg.pedidos = []; pg.ctx = ctx;
    pg.on('console', m => { if (m.type() === 'error') pg.erros.push(m.text()); });
    pg.on('pageerror', e => pg.erros.push(e.message));
    pg.on('request', q => pg.pedidos.push(q.url()));
    if (!o.semId) await pg.route('**/dados.js', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('analytics: { id: "" }', `analytics: { id: "${ID}" }`) }); });
    await pg.route(u => GOOGLE(u.href), r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await pg.route(u => u.hostname === new URL(CONFIG.shop).hostname, r => r.fulfill({ status: 200, contentType: 'text/html', body: 'ok' }));
    await pg.addInitScript(([escolha, gpc, dnt]) => {
      if (escolha) { try { if (!localStorage.getItem('gi-estat')) localStorage.setItem('gi-estat', JSON.stringify({ v: escolha, t: Date.now() })); } catch (e) {} }
      if (gpc) Object.defineProperty(navigator, 'globalPrivacyControl', { value: true });
      if (dnt) Object.defineProperty(navigator, 'doNotTrack', { value: '1' });
      /* os cliques de mailto e do checkout nao saem da pagina: o teste le o que o site registou */
      document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#checkout, a[href^="mailto:"]')) e.preventDefault(); }, true);
    }, [o.escolha || null, !!o.gpc, !!o.dnt]);
    await pg.goto(base + url, { waitUntil: 'networkidle' });
    pg.fecha = () => ctx.close();
    return pg;
  }
  const google = pg => pg.pedidos.filter(GOOGLE);
  const camada = pg => pg.evaluate(() => (window.dataLayer || []).map(a => Array.from(a)));
  const eventos = async pg => (await camada(pg)).filter(a => a[0] === 'event').map(a => ({ nome: a[1], ...(a[2] || {}) }));
  const estado = pg => pg.evaluate(() => ({ caixa: !!document.querySelector('#consent'), rodape: !!document.querySelector('#footStats'), gtag: typeof window.gtag,
    camada: typeof window.dataLayer, guardado: (() => { try { return JSON.parse(localStorage.getItem('gi-estat') || 'null'); } catch (e) { return 'x'; } })(),
    foco: (document.activeElement || {}).id || document.activeElement.tagName }));

  /* com ID, o aviso leva a privacidade, e la explica-se o Google */
  for (const l of ['en', 'pt']) {
    const pg = await abre('index.html?lang=' + l);
    const href = await pg.evaluate(() => (document.querySelector('#consent a') || document.createElement('a')).getAttribute('href') || 'index.html');
    await pg.goto(base + href, { waitUntil: 'networkidle' });
    const tem = await pg.evaluate(() => [...document.querySelectorAll('#priv h2')].map(h => h.textContent));
    chk(tem.includes(T(l).priv.parts.find(s => s.so === 'ga').h), `${l}: com ID, o aviso leva a privacidade, que explica o Google Analytics`, tem.join(', '));
    await pg.fecha();
  }

  /* sem ID (como o site esta hoje): nada de aviso, nada de Google */
  for (const url of ['index.html', 'loja.html', 'comissoes.html']) {
    const pg = await abre(url + '?lang=en', { semId: true });
    const e = await estado(pg);
    chk(!e.caixa && !e.rodape && e.gtag === 'undefined' && e.camada === 'undefined' && e.guardado === null && !google(pg).length,
      `sem ID: ${url} nao mostra aviso, nao tem link no rodape e nao fala com o Google`, JSON.stringify(e));
    await pg.fecha();
  }

  /* com ID, primeira visita: o aviso aparece, e o Google nao e chamado */
  for (const l of ['en', 'pt']) {
    const pg = await abre('index.html?lang=' + l);
    const e = await estado(pg);
    const c = await pg.evaluate(() => { const b = document.querySelector('#consent'); const bs = [...b.querySelectorAll('button')].map(x => x.getBoundingClientRect());
      return { tag: b.tagName, label: b.getAttribute('aria-label'), texto: b.querySelector('p').textContent, btns: [...b.querySelectorAll('button')].map(x => x.textContent), cls: [...b.querySelectorAll('button')].map(x => x.className),
        w: bs.map(r => Math.round(r.width)), h: bs.map(r => Math.round(r.height)), cookies: document.cookie }; });
    chk(e.caixa && e.gtag === 'undefined' && e.camada === 'undefined' && !google(pg).length && !/_ga/.test(c.cookies) && e.guardado === null,
      `${l}: com ID, na primeira visita o aviso aparece e nada vai para o Google antes de escolher`, `${google(pg).length} pedidos ao Google`);
    chk(c.tag === 'SECTION' && c.label === T(l).consentLabel && c.texto === T(l).consentText && igual(c.btns, [T(l).consentNo, T(l).consentYes]),
      `${l}: o aviso e uma regiao com nome, na lingua certa, com "${T(l).consentNo}" e "${T(l).consentYes}"`, c.btns.join(' / '));
    chk(c.cls[0] === c.cls[1] && Math.abs(c.w[0] - c.w[1]) <= 1 && c.h[0] === c.h[1] && c.h[0] >= 44, `${l}: recusar e aceitar sao dois botoes iguais (mesmo aspeto, mesmo tamanho, 44px ou mais)`, `${c.w} x ${c.h}`);
    chk(e.foco === 'BODY' && !(await textoTodo(pg)).includes('—'), `${l}: o aviso nao rouba o foco ao abrir a pagina, e nao tem travessoes`, e.foco);
    await pg.fecha();
  }

  /* recusar: guarda-se, o aviso sai, o Google nunca e chamado, e fica o link para mudar de ideias */
  {
    const pg = await abre('index.html?lang=en');
    await pg.click('#consentNo'); await espera(pg, 200);
    const e = await estado(pg);
    chk(!e.caixa && e.guardado && e.guardado.v === 'nao' && e.rodape && e.foco === 'footStats' && !google(pg).length,
      'recusar: o aviso sai, a escolha fica guardada, o foco passa para o link do rodape e nada vai para o Google', JSON.stringify(e));
    await pg.reload({ waitUntil: 'networkidle' });
    const e2 = await estado(pg);
    await pg.goto(base + 'loja.html?lang=en', { waitUntil: 'networkidle' });
    const e3 = await estado(pg);
    chk(!e2.caixa && !e3.caixa && e2.gtag === 'undefined' && e3.gtag === 'undefined' && !google(pg).length && e2.rodape && e3.rodape,
      'recusar: ao recarregar e noutra pagina nao volta a perguntar, nem chama o Google, e o link do rodape continua la');
    const txt = await pg.evaluate(() => document.querySelector('#footStats').textContent);
    chk(txt === T('en').consentManage, 'o link do rodape diz "' + T('en').consentManage + '"', txt);
    await pg.click('#footStats'); await espera(pg, 100);
    const e4 = await estado(pg);
    chk(e4.caixa && e4.foco === 'consentNo', 'o link do rodape volta a abrir o aviso, com o foco nele (foi o visitante a pedir)', e4.foco);
    await pg.fecha();
  }

  /* aceitar: o Google carrega, primeiro o consentimento so de estatisticas, depois a configuracao */
  {
    const pg = await abre('index.html?lang=pt');
    await pg.click('#consentYes'); await espera(pg, 400);
    const e = await estado(pg), cm = await camada(pg), g = google(pg);
    const iC = cm.findIndex(a => a[0] === 'consent' && a[1] === 'default'), iF = cm.findIndex(a => a[0] === 'config');
    chk(!e.caixa && e.guardado && e.guardado.v === 'sim' && g.length === 1 && g[0] === `https://www.googletagmanager.com/gtag/js?id=${ID}`,
      'aceitar: o aviso sai, a escolha fica guardada e o Google carrega uma vez, com o ID certo', g.join(' | '));
    chk(iC === 0 && iF > iC && cm[iC][2].analytics_storage === 'granted' && ['ad_storage', 'ad_user_data', 'ad_personalization'].every(k => cm[iC][2][k] === 'denied'),
      'aceitar: o consentimento vai antes da configuracao, so para estatisticas (anuncios e perfis recusados)', JSON.stringify(cm[iC] && cm[iC][2]));
    const cf = cm[iF] || [];
    chk(cf[1] === ID && cf[2].allow_google_signals === false && cf[2].allow_ad_personalization_signals === false && cf[2].cookie_expires === 15552000
      && igual(cf[2].linker, { domains: [new URL(CONFIG.shop).hostname] }) && /Guita_Ink/.test(cf[2].page_title),
      'aceitar: sem sinais do Google nem anuncios, cookies por 180 dias, e a sessao segue o cliente ate ao checkout do Shopify', JSON.stringify(cf[2]));
    pg.pedidos.length = 0;                           // so os pedidos da pagina nova
    await pg.goto(base + 'trabalho.html?lang=pt', { waitUntil: 'networkidle' });
    const e2 = await estado(pg), g2 = google(pg);
    chk(!e2.caixa && g2.length === 1 && e2.gtag === 'function', 'aceitar: numa pagina nova nao volta a perguntar e o Google carrega logo', g2.join(' | '));
    chk(!pg.erros.length, 'aceitar: sem erros na consola', pg.erros.slice(0, 2).join(' | '));
    await pg.fecha();
  }

  /* o browser a pedir para nao ser seguido: em silencio, sem aviso e sem Google; o link do rodape deixa aceitar */
  for (const [nome, o] of [['Global Privacy Control', { gpc: true }], ['Do Not Track', { dnt: true }]]) {
    const pg = await abre('index.html?lang=en', o);
    const e = await estado(pg);
    chk(!e.caixa && e.rodape && e.gtag === 'undefined' && !google(pg).length && e.guardado === null, `${nome}: sem aviso e sem Google, mas com o link do rodape`, JSON.stringify(e));
    await pg.click('#footStats'); await pg.click('#consentYes'); await espera(pg, 300);
    chk(google(pg).length === 1, `${nome}: quem quiser pode aceitar pelo rodape`);
    await pg.fecha();
  }

  /* o que se mede (com a escolha ja feita) */
  {
    const pg = await abre('loja.html?lang=en', { escolha: 'sim' });
    let ev = await eventos(pg);
    const lista = ev.find(x => x.nome === 'view_item_list');
    chk(lista && lista.item_list_name === CONFIG.shopDrop && igual(lista.items.map(i => i.item_id), VISIVEIS.map(m => m.handle)) && lista.items.every(i => i.price > 0),
      'loja: view_item_list com os produtos publicados (nome em ingles, preco, categoria)', lista ? lista.items.map(i => i.item_name).join(', ') : 'em falta');
    await pg.check('#tee input[value="Monk"]', { force: true }); await pg.check('#tee input[value="White"]', { force: true }); await pg.check('#tee input[value="M"]', { force: true });
    await pg.click('#tee .btn'); await espera(pg, 100);
    ev = await eventos(pg);
    const ac = ev.find(x => x.nome === 'add_to_cart');
    chk(ac && ac.currency === 'EUR' && ac.value === 30 && ac.items.length === 1 && ac.items[0].item_id === 't-shirt-drop-01' && ac.items[0].item_variant === 'Monk / White / M' && ac.items[0].quantity === 1,
      'loja: add_to_cart com o produto, a variante, o preco e a moeda', JSON.stringify(ac && ac.items));
    await pg.click('#checkout'); await espera(pg, 100);
    ev = await eventos(pg);
    const bc = ev.find(x => x.nome === 'begin_checkout');
    chk(bc && bc.value === 30 && bc.currency === 'EUR' && bc.items[0].quantity === 1 && bc.items[0].item_variant === 'Monk / White / M' && bc.transport_type === 'beacon',
      'loja: begin_checkout ao carregar no checkout, com o valor do cesto (enviado por beacon, para sair com a pagina)', JSON.stringify(bc));
    await pg.click('#lang'); await espera(pg, 100);
    ev = await eventos(pg);
    chk(ev.some(x => x.nome === 'language_change' && x.site_language === 'pt'), 'trocar de lingua regista language_change com a nova lingua');
    chk(!pg.erros.length, 'loja com estatisticas: sem erros na consola', pg.erros.slice(0, 2).join(' | '));
    await pg.fecha();

    const pc = await abre('comissoes.html?lang=en', { escolha: 'sim' });
    await pc.click('#commMail'); await espera(pc, 100);
    const leads = (await eventos(pc)).filter(x => x.nome === 'generate_lead').map(x => x.lead_source + '/' + x.page_type);
    const pf = await abre('pedido.html?lang=en', { escolha: 'sim' });
    await pf.route(u => u.pathname === '/', q => q.fulfill({ status: 200, body: '' }));
    await pf.click('#pedEnvia'); await espera(pf, 80);                                   // por preencher: nao conta
    const antes = (await eventos(pf)).filter(x => x.nome === 'generate_lead').length;
    await pf.check('[name="Formato"][value="Full Body"]', { force: true }); await pf.fill('#f-Nome', 'Ana'); await pf.fill('#f-email', 'ana@exemplo.pt'); await pf.fill('#f-Personagem', 'x');
    await pf.click('#pedEnvia'); await espera(pf, 300);
    const lf = (await eventos(pf)).filter(x => x.nome === 'generate_lead');
    chk(igual(leads, ['email_link/comissoes']) && antes === 0 && igual(lf.map(x => x.lead_source + '/' + x.page_type), ['commission_form/pedido']) && !/\bAna\b|exemplo/.test(JSON.stringify(await camada(pf))),
      'comissoes: um pedido so conta depois de enviado, sem o nome nem o email da pessoa; o email solto conta a parte', JSON.stringify(lf));
    await pf.fecha();
    await pc.fecha();
    const ps = await abre('sobre.html?lang=en', { escolha: 'sim' });
    await ps.click('#copy'); await ps.click('#mail'); await espera(ps, 100);
    const l2 = (await eventos(ps)).filter(x => x.nome === 'generate_lead').map(x => x.lead_source);
    chk(igual(l2, ['copy_email', 'email_link']), 'sobre: copiar o endereco e abrir o email tambem contam como contacto', l2.join(', '));
    await ps.fecha();

    const pv = await abre('index.html?lang=en', { escolha: 'sim' });
    await pv.click('#stageArt'); await espera(pv, 300);
    await pv.click('#vNext'); await espera(pv, 200);
    const sc = (await eventos(pv)).filter(x => x.nome === 'select_content');
    chk(sc.length === 2 && sc.every(x => x.content_type === 'artwork' && x.content_id && x.content_name) && sc[0].content_id !== sc[1].content_id,
      'visualizador: cada peca vista (ao abrir e ao passar) regista select_content com o nome da obra', sc.map(x => x.content_name).join(' → '));
    await pv.fecha();
  }

  /* mudar de ideias: o Google deixa de receber, os cookies saem, e voltar a aceitar volta a medir */
  {
    const pg = await abre('loja.html?lang=en', { escolha: 'sim' });
    await pg.evaluate(() => { document.cookie = '_ga=GA1.1.1.1; path=/'; document.cookie = '_ga_TEST123456=GS1.1.1; path=/'; document.cookie = 'outro=fica; path=/'; });
    const antes = (await eventos(pg)).length;
    await pg.click('#footStats'); await pg.click('#consentNo'); await espera(pg, 150);
    const r = await pg.evaluate(id => ({ off: window['ga-disable-' + id], cookies: document.cookie }), ID);
    chk(r.off === true && !/_ga/.test(r.cookies) && /outro=fica/.test(r.cookies), 'retirar o consentimento: o Google desliga-se e os cookies _ga saem (os outros ficam)', r.cookies);
    await pg.check('#tee input[value="Monk"]', { force: true }); await pg.check('#tee input[value="M"]', { force: true }); await pg.click('#tee .btn'); await espera(pg, 100);
    chk((await eventos(pg)).length === antes, 'retirar o consentimento: o que se faz a seguir ja nao e registado');
    await pg.click('#footStats'); await pg.click('#consentYes'); await espera(pg, 150);
    const ev = await eventos(pg);
    chk(ev.slice(antes).some(x => x.nome === 'page_view') && (await pg.evaluate(id => window['ga-disable-' + id], ID)) === false && google(pg).length === 1,
      'voltar a aceitar: volta a medir, sem carregar o Google outra vez');
    await pg.fecha();
  }

  /* a escolha acaba ao fim de 180 dias: pergunta-se de novo */
  {
    const pg = await abre('index.html?lang=en');
    await pg.evaluate(([k, d]) => localStorage.setItem(k, JSON.stringify({ v: 'sim', t: Date.now() - d * 864e5 })), [CH, 181]);
    await pg.reload({ waitUntil: 'networkidle' });
    const e = await estado(pg);
    chk(e.caixa && e.gtag === 'undefined', 'uma escolha com mais de 180 dias deixa de valer: o aviso volta e o Google nao carrega');
    await pg.fecha();
  }

  /* um ID que nao e um ID (um erro ao colar) nao carrega nada */
  {
    const ctx = await browser.newContext(); const pg = await ctx.newPage(); const ped = [];
    pg.on('request', q => ped.push(q.url()));
    await pg.route('**/dados.js', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('analytics: { id: "" }', 'analytics: { id: "x&y=<script>" }') }); });
    await pg.addInitScript(() => localStorage.setItem('gi-estat', JSON.stringify({ v: 'sim', t: Date.now() })));
    await pg.goto(base + 'index.html', { waitUntil: 'networkidle' });
    chk(!ped.some(GOOGLE) && !(await pg.evaluate(() => !!document.querySelector('#consent, #footStats'))), 'um ID mal colado (que nao e G-XXXXXXXXXX) nao carrega nada nem mostra aviso');
    await ctx.close();
  }

  /* o aspeto: dentro do ecra, nao tapa a barra de baixo, contraste, movimento, salto de layout, teclado */
  for (const [nome, vp, toque] of [['1440', { width: 1440, height: 900 }, false], ['1280x720', { width: 1280, height: 720 }, false], ['1024', { width: 1024, height: 768 }, false],
    ['telemovel 390', { width: 390, height: 844 }, true], ['telemovel 320', { width: 320, height: 568 }, true]]) {
    for (const l of ['en', 'pt']) {
      const pg = await abre('index.html?lang=' + l, { vp, toque });
      const r = await pg.evaluate(() => { const b = document.querySelector('#consent').getBoundingClientRect(), n = document.querySelector('.nav'), nr = n && getComputedStyle(n).position === 'fixed' ? n.getBoundingClientRect() : null;
        const bs = [...document.querySelectorAll('#consent button')].map(x => x.getBoundingClientRect());
        const filhos = [...document.querySelectorAll('#consent *')].filter(x => x.scrollWidth > x.clientWidth + 1).length;
        return { l: b.left, r: b.right, t: b.top, b: b.bottom, vw: innerWidth, vh: innerHeight, nav: nr ? nr.top : null, extra: document.documentElement.scrollWidth - innerWidth, cortado: filhos, hmin: Math.min(...bs.map(x => x.height)) }; });
      const bem = r.l >= 0 && r.r <= r.vw && r.t >= 0 && r.b <= r.vh + 0.5 && r.extra === 0 && !r.cortado && r.hmin >= 44 && (r.nav === null || r.b <= r.nav + 0.5);
      chk(bem, `${nome} (${l}): o aviso cabe no ecra, sem cortes nem scroll para o lado, e nao tapa a barra de baixo`, `${Math.round(r.l)}-${Math.round(r.r)} / ${Math.round(r.t)}-${Math.round(r.b)} de ${r.vw}x${r.vh}, barra ${r.nav}`);
      await pg.fecha();
    }
  }
  for (const tema of ['dark', 'light']) {
    const pg = await abre('index.html?lang=pt');
    if (tema === 'light') await pg.click('#theme');
    const maus = await pg.evaluate(() => {
      const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const cor = s => { const m = s.match(/rgba?\(([^)]+)\)/); const p = m[1].split(/[ ,/]+/).map(Number); return p.slice(0, 3); };
      const fundo = e => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; if (!/rgba\(.*, 0\)|transparent/.test(c)) return cor(c); } return [3, 4, 7]; };
      const r = [];
      for (const e of document.querySelectorAll('#consent, #consent *')) {
        if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
        const a = lum(cor(getComputedStyle(e).color)), b = lum(fundo(e)), q = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        if (q < 4.5) r.push(`"${e.textContent.trim().slice(0, 20)}" ${q.toFixed(2)}:1`);
      }
      return r;
    });
    chk(!maus.length, `contraste do aviso, tema ${tema === 'dark' ? 'escuro' : 'claro'}`, maus.join(' | '));
    await pg.fecha();
  }
  {
    const pg = await abre('loja.html?lang=pt', { reduz: true });
    const r = await pg.evaluate(() => [...document.querySelectorAll('#consent, #consent *, #footStats')].filter(e => parseFloat(getComputedStyle(e).transitionDuration) > 0 || getComputedStyle(e).animationName !== 'none').length);
    chk(r === 0, 'movimento reduzido: o aviso e o link do rodape sem transicoes nem animacoes');
    await pg.fecha();
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const pg = await ctx.newPage();
    await pg.route('**/dados.js', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('analytics: { id: "" }', `analytics: { id: "${ID}" }`) }); });
    await pg.addInitScript(() => { window.__cls = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await pg.goto(base + 'loja.html?lang=pt', { waitUntil: 'load' }); await pg.waitForTimeout(900);
    const v = await pg.evaluate(() => [window.__cls, !!document.querySelector('#consent')]);
    chk(v[1] && v[0] < 0.01, 'o aviso nao desloca a pagina (salto de layout)', v[0].toFixed(4));
    await ctx.close();
  }
  {
    const pg = await abre('index.html?lang=en');
    await pg.focus('#consentNo'); await pg.keyboard.press('Enter'); await espera(pg, 150);
    const e = await estado(pg);
    chk(!e.caixa && e.guardado && e.guardado.v === 'nao', 'com o teclado: Tab chega aos botoes e Enter escolhe');
    await pg.fecha();
  }
}

/* ============================================================ corre */
if (corre(1)) estatico();
await new Promise(f => srv.listen(0, '127.0.0.1', f));
base = `http://127.0.0.1:${srv.address().port}/`;
browser = await chromium.launch();
try {
  if (corre(2)) await mesmaInformacao();
  if (corre(3)) await inicial();
  if (corre(4)) await ecras();
  if (corre(5)) await projetos();
  if (corre(6)) { await loja(); await lojaFechada(); await pedido(); await privacidade(); }
  if (corre(7)) await resto();
  if (corre(8)) await estatisticas();
  if (corre(9)) await linhaLenta();
} catch (e) {
  mau('o teste parou a meio', e.stack.split('\n').slice(0, 4).join(' '));
}
await browser.close(); srv.close();
console.log(`\n${falhas ? '\x1b[31m' : '\x1b[32m'}${testes - falhas} de ${testes} testes passaram\x1b[0m${falhas ? `, ${falhas} falharam` : ''}`);
process.exit(falhas ? 1 : 0);
