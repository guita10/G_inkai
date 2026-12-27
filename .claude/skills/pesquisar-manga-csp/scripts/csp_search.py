#!/usr/bin/env python3
"""Consulta, só de leitura, o Clip Studio Assets e o Clip Studio Tips. Sem dependências.

  csp_search.py assets --tag トーン カケアミ [--word W ...] [--type brush] [-n 15]
  csp_search.py ranking [--freq daily|weekly|monthly] [--paid]
  csp_search.py tips トーン screentone [-n 10]
  csp_search.py read URL            texto de uma ficha ou de um tutorial

Saída em JSON (read: texto). Códigos: 0 ok, 3 sem acesso, 4 o site mudou.
"""
import argparse
import html
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

ASSETS = "https://assets.clip-studio.com/en-us"
TIPS = "https://tips.clip-studio.com"
LIMITED = re.compile(r"期間限定|期间限定|限時|한정|limited[ -]time", re.I)


class SiteChanged(Exception):
    pass


def fetch(url):
    req = urllib.request.Request(url, headers={"X-Requested-With": "XMLHttpRequest", "User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read().decode("utf-8", "replace")


def search(base, params):
    body = fetch(f"{base}/search/ajax/?" + urllib.parse.urlencode({k: v for k, v in params.items() if v}))
    try:
        data = json.loads(body)["response_data"]
        # Sem resultados, o Tips devolve uma lista vazia em vez de um objeto.
        return data["data"] if data else []
    except (ValueError, KeyError, TypeError) as e:
        raise SiteChanged(f"resposta de pesquisa inesperada ({e!r})")


def price(x):
    parts = [f"{x[k]} {label}" for k, label in (("gold", "Gold"), ("clippy", "Clippy")) if int(x.get(k) or 0)]
    return " ou ".join(parts) or "grátis"


def asset_row(x):
    names = f"{x['name']} {x.get('translatedName') or ''}"
    return {"id": x["material_id"], "nome": x.get("translatedName") or x["name"], "original": x["name"],
            "tipo": x["material_type"], "autor": x["clip_user_handle"], "downloads": int(x["purchase_count"]),
            "preco": price(x), "tempo_limitado": bool(LIMITED.search(names)),
            "url": f"{ASSETS}/detail?id={x['material_id']}"}


def assets(tags, words, kind, n):
    rows = {}
    for key, values in (("tag", tags), ("word", words)):
        for v in values or []:
            for x in search(ASSETS, {key: v, "type": kind, "order": "dl"}):
                rows[x["material_id"]] = asset_row(x)
    return sorted(rows.values(), key=lambda r: -r["downloads"])[:n]


def tips(words, n):
    rows = {}
    for w in words:
        base = f"{TIPS}/{'en-us' if w.isascii() else 'ja-jp'}"
        # A pesquisa lê o texto todo: só por favoritos, tutoriais genéricos passam à frente.
        # "favorite" foi confirmado; um "order" desconhecido é ignorado pelo site sem erro.
        for order in (None, "favorite"):
            for x in search(base, {"word": w, "order": order}):
                hit = w.lower() in x["tips_title"].lower()
                old = rows.get(x["tips_article_id"])
                if old:
                    old["termo_no_titulo"] |= hit
                    continue
                rows[x["tips_article_id"]] = {
                    "titulo": x["tips_title"], "autor": x["tips_clip_user_handle"], "termo_no_titulo": hit,
                    "favoritos": int(x["tips_favorite_count"]), "visualizacoes": int(x["tips_pageview_count"]),
                    "data": x["tips_published_at_str"], "oficial_celsys": x["is_official_celsys"],
                    "url": f"{base}/articles/{x['tips_article_id']}"}
    return sorted(rows.values(), key=lambda r: (not r["termo_no_titulo"], -r["favoritos"]))[:n]


def text(s):
    s = re.sub(r"(?s)<(script|style|noscript).*?</\1>|<!--.*?-->", "", s)
    lines = (" ".join(html.unescape(t).split()) for t in re.sub(r"<[^>]+>", "\n", s).split("\n"))
    return "\n".join(t for t in lines if t)


def grab(pattern, s):
    m = re.search(pattern, s, re.S)
    if not m:
        raise SiteChanged(f"ranking sem {pattern!r}")
    return text(m.group(1))


def parse_ranking(page):
    rows = []
    for c in re.split(r'<li class="materialCard" data-material-card>', page)[1:]:
        original = grab(r'<h6 title="([^"]*)"', c)
        name = re.search(r"data-translated-text>(.*?)</span>", c, re.S)
        name = text(name.group(1)) if name else original
        rows.append({"posicao": int(grab(r'materialCard__ranking_\d+">(.*?)</div>', c)),
                     "nome": name, "original": original,
                     "tipo": grab(r'materialTypeLink"\s*>(.*?)</a>', c), "autor": grab(r"<p>(.*?)</p>", c),
                     "downloads": int(grab(r'favoriteCount">(.*?)</div>', c).replace(",", "")),
                     "preco": grab(r'materialCard__price">(.*?)</ul>', c).replace("\n", " "),
                     "tempo_limitado": bool(LIMITED.search(f"{name} {original}")),
                     "url": f"{ASSETS}/detail?id=" + grab(r"detail\?id=(\d+)", c)})
    if not rows:
        raise SiteChanged("ranking sem cartões")
    return rows


def read(url):
    page = fetch(url)
    if "/articles/" in url:
        m = re.search(r'<article class="article-main__container">(.*?)</article>', page, re.S)
    else:
        m = re.search(r'(<div class="materialInformation">.*?)(?:<li class="materialCard"|</body>)', page, re.S)
    if not m:
        raise SiteChanged("página sem o bloco de conteúdo")
    return text(m.group(1)).split("\nReport material\n")[0]


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest="cmd", required=True)
    a = s.add_parser("assets")
    a.add_argument("--tag", nargs="+")
    a.add_argument("--word", nargs="+")
    a.add_argument("--type", help="brush, catalog, image, pose, other_3dmodel...")
    a.add_argument("-n", type=int, default=15)
    r = s.add_parser("ranking")
    r.add_argument("--freq", choices=["daily", "weekly", "monthly"], default="monthly")
    r.add_argument("--paid", action="store_true")
    t = s.add_parser("tips")
    t.add_argument("words", nargs="+")
    t.add_argument("-n", type=int, default=10)
    s.add_parser("read").add_argument("url")
    o = p.parse_args(argv)
    if o.cmd == "assets" and not (o.tag or o.word):
        p.error("indicar --tag ou --word")
    if o.cmd == "read" and not re.match(r"https://(assets|tips)\.clip-studio\.com/", o.url):
        p.error("read só abre assets.clip-studio.com e tips.clip-studio.com")
    try:
        if o.cmd == "read":
            print(read(o.url))
            return 0
        if o.cmd == "assets":
            out = assets(o.tag, o.word, o.type, o.n)
        elif o.cmd == "tips":
            out = tips(o.words, o.n)
        else:
            q = {"freq": o.freq, "sales": "sales" if o.paid else "free", "content": "clipstudio", "corp": "priv"}
            out = parse_ranking(fetch(f"{ASSETS}/ranking?" + urllib.parse.urlencode(q)))
    except OSError as e:  # inclui URLError, HTTPError e timeouts
        print(f"SEM ACESSO ao site: {e}. Isto não significa que não haja resultados.", file=sys.stderr)
        return 3
    except (SiteChanged, KeyError, ValueError) as e:
        print(f"SITE MUDOU: {e}. Usar a pesquisa web e avisar que os números não foram confirmados.", file=sys.stderr)
        return 4
    print("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in out) + "\n]" if out else "[]")
    return 0


if __name__ == "__main__":
    sys.exit(main())
