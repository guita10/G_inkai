import io, sys, unittest, urllib.error
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).parents[1] / "scripts"))
import csp_search as c

ASSET = {"material_id": "1", "name": "線画用ペン", "translatedName": "Line Drawing Pen", "material_type": "brush",
         "clip_user_handle": "imo86", "purchase_count": "1626994", "point_type": "0", "gold": "0", "clippy": "0"}
CARD = '''<li class="materialCard" data-material-card><div class="materialCard__ranking materialCard__ranking_1">
<i></i> 1 </div><a href="/en-us/search?type=brush" class="materialCard__materialTypeLink">Brush</a>
<a href="/en-us/detail?id=77"><h6 title="A &amp; B"><span data-translated-text> A and B </span></h6></a>
<div class="materialCard__cardAuthor "><a><p>ana</p></a></div>
<div class="materialCard__favoriteCount"><i></i> 126,300 </div>
<ul class="materialCard__price"><li class="materialCard__priceFree">Free</li></ul></li>'''


class Tests(unittest.TestCase):
    def test_price(self):
        self.assertEqual(c.price(ASSET), "grátis")
        self.assertEqual(c.price({"gold": "0", "clippy": "100"}), "100 Clippy")
        self.assertEqual(c.price({"gold": "50", "clippy": "50"}), "50 Gold ou 50 Clippy")

    def test_asset_row(self):
        r = c.asset_row(ASSET)
        self.assertEqual(r["downloads"], 1626994)
        self.assertEqual(r["url"], "https://assets.clip-studio.com/en-us/detail?id=1")
        self.assertFalse(r["tempo_limitado"])

    def test_limited_time_flag(self):
        for n in ("【期間限定無料】ブラシ", "[한정 기간 무료] 헤드", "Free for a limited time"):
            self.assertTrue(c.asset_row({**ASSET, "name": n})["tempo_limitado"], n)

    def test_ranking(self):
        r = c.parse_ranking(CARD)
        self.assertEqual(r[0]["posicao"], 1)
        self.assertEqual(r[0]["nome"], "A and B")
        self.assertEqual(r[0]["original"], "A & B")
        self.assertEqual((r[0]["autor"], r[0]["downloads"], r[0]["preco"]), ("ana", 126300, "Free"))

    def test_dedupes_and_sorts_across_queries(self):
        b = {**ASSET, "material_id": "2", "purchase_count": "5000000"}
        with mock.patch.object(c, "search", side_effect=[[ASSET], [ASSET, b]]):
            self.assertEqual([r["id"] for r in c.assets(["x", "y"], None, None, 5)], ["2", "1"])

    def test_tips_prefers_title_matches(self):
        def tip(i, title, fav):
            return {"tips_article_id": i, "tips_title": title, "tips_clip_user_handle": "a", "tips_favorite_count": fav,
                    "tips_pageview_count": "1", "tips_published_at_str": "", "is_official_celsys": False}
        hands, tone = tip("1", "Drawing hands", "15000"), tip("2", "Guide to SCREENTONES", "400")
        with mock.patch.object(c, "search", return_value=[hands, tone]):
            r = c.tips(["screentone"], 5)
        self.assertEqual([(x["url"][-1], x["termo_no_titulo"]) for x in r], [("2", True), ("1", False)])

    def test_japanese_words_use_japanese_site(self):
        with mock.patch.object(c, "search", return_value=[]) as m:
            c.tips(["トーン", "tone"], 5)
        self.assertEqual({(a.args[0][-5:], a.args[1]["word"]) for a in m.call_args_list},
                         {("ja-jp", "トーン"), ("en-us", "tone")})

    def test_read_drops_page_furniture(self):
        page = '<div class="materialInformation"><h1>Pen</h1><p>Texto</p><p>Report material</p><p>Log in</p></body>'
        with mock.patch.object(c, "fetch", return_value=page):
            self.assertEqual(c.read(c.ASSETS + "/detail?id=1"), "Pen\nTexto")

    def run_main(self, args, **kw):
        out, err = io.StringIO(), io.StringIO()
        with mock.patch.object(c, "fetch", **kw), redirect_stdout(out), redirect_stderr(err):
            return c.main(args), out.getvalue(), err.getvalue()

    def test_blocked_network_is_not_reported_as_empty(self):
        code, out, err = self.run_main(["assets", "--tag", "x"], side_effect=urllib.error.URLError("403"))
        self.assertEqual((code, out), (3, ""))
        self.assertIn("SEM ACESSO", err)

    def test_changed_site_is_reported(self):
        for args, body in ((["ranking"], "<html>novo</html>"), (["assets", "--tag", "x"], '{"other": 1}'),
                           (["tips", "x"], "<html>"), (["read", "https://tips.clip-studio.com/en-us/articles/1"], "<p>")):
            code, _, err = self.run_main(args, return_value=body)
            self.assertEqual(code, 4, args)
            self.assertIn("SITE MUDOU", err)

    def test_empty_search_is_ok(self):
        code, out, _ = self.run_main(["tips", "zz"], return_value='{"response_status":"success","response_data":[]}')
        self.assertEqual((code, out.strip()), (0, "[]"))

    def test_read_rejects_other_hosts(self):
        with self.assertRaises(SystemExit), redirect_stderr(io.StringIO()):
            c.main(["read", "https://example.com/"])


if __name__ == "__main__":
    unittest.main()
