"""v3.2.28: 0件だった取得元の修正と、アリオ葛西・鶴岡市の画像/リンク修正。

HTMLは 2026-12-04 に実サイトで確認した構造を縮めたもの。
"""
import json
import unittest
from datetime import date
from unittest.mock import patch

import edogawa_ical as app

DEC4 = date(2026, 12, 4)

ARIO_LIST = """<html><body><div class="bigbanner"><a href="https://kasai.ario.jp/event/1600006278">
<img src="https://kasai.ario.jp/app/16/img/bigbanner/1600006282/img_x.jpg" alt="バナー"></a></div><ul>
<li class="col-sm-6 even category-buy"><a class="link-block" href="https://kasai.ario.jp/event/1600006278">
 <p class="heading">買う・キャンペーン</p><p class="img"><img src="https://kasai.ario.jp/app/16/img/event/1600006278/a.jpg"></p>
 <p class="date">12/05(土) 〜 12/06(日)</p><p class="title">12月5日・6日はおトクな請求時5%OFF</p></a></li>
<li class="col-sm-6 odd category-play"><a class="link-block" href="https://kasai.ario.jp/event/1600006280">
 <p class="heading">キャンペーン</p><p class="date">毎月8日・18日・28日</p><p class="title">８のつく日はnanacoポイント4倍！</p></a></li>
<li class="col-sm-6 odd category-see"><a class="link-block" href="https://kasai.ario.jp/event/1600006276">
 <p class="heading">見る・作る・買う</p><p class="img"><img src="https://kasai.ario.jp/app/16/img/event/1600006276/img_3sgbq72j64aow.jpg"></p>
 <p class="date">12/05(土)</p><p class="title">ふれあいフェスタ</p></a></li>
<li class="col-sm-6 odd category-play"><a class="link-block" href="https://kasai.ario.jp/event/1600006251">
 <p class="heading">遊ぶ・体験する</p><p class="date">12/05(土) 〜 12/06(日) 12/12(土) 〜 12/13(日)</p>
 <p class="title">クリスマスだんぼーるめいろ＆ダイナソーふわふわ</p></a></li>
<li class="col-sm-6 odd"><a class="link-block" href="https://kasai.ario.jp/event/1600006222">
 <p class="heading">見る・買う</p><p class="date">12/09(水)</p><p class="title">利生みすず 新曲「私の花」 ミニステージ＆特典会</p></a></li>
</ul></body></html>"""


def ario_detail(event_id, title, schedule, time_text, place, image):
    return f"""<html><head><title>{title}｜イベント情報｜アリオ葛西</title>
<meta property="og:image" content="https://kasai.ario.jp/app/16/img/event/{event_id}/{image}"></head><body>
<div class="float-sm-left titles"><p class="heading">見る</p><p class="title">{title}</p></div>
<div class="text-block"><p>障害者週間イベント</p><p>【時間】10:00～17:00</p></div>
<div class="schedule-block"><div class="schedule">
<div><p class="heading">日程</p><p class="text">{schedule}</p></div>
<div><p class="heading">時間</p><p class="text">{time_text}</p></div>
<div><p class="heading">場所</p><p class="text">{place}</p></div>
<div><p class="heading">備考欄</p><p class="text"></p></div></div></div></body></html>"""


ARIO_PAGES = {
    "https://kasai.ario.jp/event/": ARIO_LIST,
    "https://kasai.ario.jp/event/1600006276/": ario_detail(
        "1600006276", "ふれあいフェスタ", "2026/12/05(土)", "10:00～17:00 ※販売コーナーは16:00まで",
        "1階 正面入口ウエストコート，1階 GU前", "img_3sgbq72j64aow.jpg"),
    "https://kasai.ario.jp/event/1600006251/": ario_detail(
        "1600006251", "クリスマスだんぼーるめいろ＆ダイナソーふわふわ",
        "2026/12/05(土) 〜 2026/12/06(日) 2026/12/12(土) 〜 2026/12/13(日)", "10:00～17:00（16:30受付終了）",
        "3階 イベントスペース", "img_3se5jatxgy04k.jpg"),
    "https://kasai.ario.jp/event/1600006222/": ario_detail(
        "1600006222", "利生みすず　新曲「私の花」　ミニステージ＆特典会", "2026/12/09(水)", "①11:00～ ➁14:00～",
        "１階正面入口ウエストコート", "img_3sd7rfff70sgo.jpg"),
}


def fake_fetch(pages):
    def _fetch(url, params=None, timeout=15):
        html = pages.get(url)
        return (html, {"http_status": 200}) if html else (None, {"http_status": 404, "error": "not found"})
    return _fetch


class ArioKasaiTests(unittest.TestCase):
    def run_parser(self):
        with patch.object(app, "fetch_text", side_effect=fake_fetch(ARIO_PAGES)), patch.object(app, "TODAY", DEC4):
            return app.parse_ario_kasai()

    def test_fureai_festa_links_to_its_own_page_and_uses_its_poster(self):
        events, status = self.run_parser()
        fes = [e for e in events if e.title == "ふれあいフェスタ"]
        self.assertEqual(len(fes), 1)
        self.assertEqual(fes[0].url, "https://kasai.ario.jp/event/1600006276/")
        self.assertEqual(fes[0].image_url, "https://kasai.ario.jp/app/16/img/event/1600006276/img_3sgbq72j64aow.jpg")
        self.assertEqual((fes[0].start_date, fes[0].start_time, fes[0].end_time), ("2026-12-05", "10:00", "17:00"))
        self.assertIn("ウエストコート", fes[0].venue)
        self.assertIn("東葛西9-3-3", fes[0].address)

    def test_campaigns_and_banners_are_not_events(self):
        events, status = self.run_parser()
        self.assertFalse(any("OFF" in e.title or "nanaco" in e.title for e in events))
        self.assertFalse(any("bigbanner" in (e.image_url or "") for e in events))
        self.assertEqual(status["candidate_links"], 3)

    def test_multiple_periods_and_first_session_time(self):
        events, _ = self.run_parser()
        maze = sorted((e.start_date, e.end_date) for e in events if "だんぼーる" in e.title)
        self.assertEqual(maze, [("2026-12-05", "2026-12-06"), ("2026-12-12", "2026-12-13")])
        stage = [e for e in events if "利生みすず" in e.title][0]
        self.assertEqual((stage.start_date, stage.start_time), ("2026-12-09", "11:00"))

    def test_listing_banner_images_are_site_chrome(self):
        self.assertTrue(app.is_site_chrome_image("https://kasai.ario.jp/app/16/img/bigbanner/1600006266/img_3sfk2eakzycks.jpg"))
        self.assertFalse(app.is_site_chrome_image("https://kasai.ario.jp/app/16/img/event/1600006276/img_3sgbq72j64aow.jpg"))


class TsuruokaImageTests(unittest.TestCase):
    def test_tsuruoka_uses_the_users_photo_not_the_x_icon(self):
        self.assertEqual(app.TSURUOKA_IMAGE_URL, "https://shulavan.github.io/img/tsuruokabussan.jpg")
        self.assertTrue(app.is_site_chrome_image("https://www.city.tsuruoka.lg.jp/images/tw.gif"))
        self.assertFalse(app.is_site_chrome_image(app.TSURUOKA_IMAGE_URL))


class DateNotationTests(unittest.TestCase):
    def test_yearless_date_with_weekday_is_resolved_by_weekday(self):
        with patch.object(app, "TODAY", DEC4):
            self.assertEqual(app.parse_date_spans("12月26日(土)", require_year=True), [(date(2026, 12, 26),) * 2])
            self.assertEqual(app.parse_date_spans("12/20（日）", require_year=True), [(date(2026, 12, 20),) * 2])
            self.assertEqual(app.parse_date_spans("1月13日(水)", require_year=True), [(date(2027, 1, 13),) * 2])
            # 曜日が合わない・曜日なしは、年の根拠が無いので従来どおり採用しない
            self.assertEqual(app.parse_date_spans("12月26日(日)", require_year=True), [])
            self.assertEqual(app.parse_date_spans("12月26日", require_year=True), [])

    def test_weekday_overrides_publication_year_for_next_january(self):
        with patch.object(app, "TODAY", DEC4):
            self.assertEqual(app.parse_date_spans("1月10日(日)", base_year=2026, require_year=True),
                             [(date(2027, 1, 10),) * 2])

    def test_apostrophe_two_digit_year(self):
        with patch.object(app, "TODAY", DEC4):
            self.assertEqual(app.parse_date_spans("'26.12.20", require_year=True), [(date(2026, 12, 20),) * 2])

    def test_slash_without_weekday_is_not_a_date(self):
        with patch.object(app, "TODAY", DEC4):
            self.assertEqual(app.parse_date_spans("定員1/2まで", require_year=True), [])


MYPL_DETAIL = """<html><head><title>さくらパークカフェ | まいぷれ[江戸川区]</title>
<meta property="og:image" content="https://img2.mypl.net/image.php?id=365906&p=bti&s=1000_1000&op="></head><body>
<div id="sb-site"><div class="full_inner clearfix"><div class="co_main">
<p>まいぷれ[江戸川区]トップ でかけるイベント 地域のみんなで楽しむクリスマス！第5回さくらパークカフェ｜フリマ＆ワークショップ出店者も募集中！</p>
<p>掲載ご希望の方はこちら</p>
<h1>地域のみんなで楽しむクリスマス！第5回さくらパークカフェ｜フリマ＆ワークショップ出店者も募集中！</h1>
<img src="https://img2.mypl.net/image.php?id=365906&p=bti&s=375_250&op=" width="375" height="250">
<p>どなたでも入場無料のクリスマスイベントです。</p>
<table class="table01 table_gray w-full mb10"><tbody>
<tr><th class="w_20per">カテゴリ</th><td>季節のイベント、行事</td></tr>
<tr><th>開催日</th><td>2026年12月13日(日)<br>10:00～15:00<br> ※雨天・悪天候時は中止・順延（順延日：2026年12月20日(日)）</td></tr>
<tr><th>開催場所</th><td>江戸川区立東葛西さくら公園<br>東京都江戸川区東葛西4-10-1<br>東京メトロ東西線「葛西駅」より徒歩約10～13分</td></tr>
<tr><th>料金</th><td>入場は無料</td></tr></tbody></table>
<p>シェア</p><p>人気のキーワード</p><p>グルメ</p></div></div></div></body></html>"""


class MyplDetailTests(unittest.TestCase):
    def test_table_date_is_read_even_with_posting_link_above_title(self):
        with patch.object(app, "TODAY", DEC4):
            d = app.extract_detail(MYPL_DETAIL, "https://edogawa.mypl.net/event/00000481707/")
        self.assertEqual(d["spans"], [(date(2026, 12, 13), date(2026, 12, 13))])   # 順延日(12/20)は含めない
        self.assertEqual((d["start_time"], d["end_time"]), ("10:00", "15:00"))
        self.assertIn("東葛西4-10-1", d["address"] + d["venue"] + d["text"])


RECREATION_DETAIL = """<html><body><main><h1>12/20（日）「かけっこ教室」開催のお知らせ</h1>
<p>開催日：'26.12.20</p><p>第3日曜日 12月20日（日）の開催となります。</p>
<p>2025年度から毎月最終日曜日にファミリースポーツ広場トラックレーンエリアで開催しています。</p>
<img src="https://edogawa-recreation.com/wp-content/uploads/f70302cb68a6e084faf7b93753e9d86b.png"></main></body></html>"""

TOWERHALL_DETAIL = """<html><head><script type="application/ld+json">[{"@context":"http://schema.org","@type":"Event",
"name":"\\u7b2c70\\u56de\\u5927\\u59bb\\u5973\\u5b50\\u5927\\u5b66\\u5408\\u5531\\u56e3\\u5b9a\\u671f\\u6f14\\u594f\\u4f1a",
"startDate":"2026-12-06T13:30:00+09:00","endDate":"2026-12-06T16:00:00+09:00"}]</script></head>
<body><h1>第70回大妻女子大学合唱団定期演奏会</h1><p>12月6日13:30 - 16:00</p><p>施設名：大ホール</p>
<p>開催期日：2026年12月6日（日）</p><p>開場：13時00分</p><p>開演：13時30分</p><p>終演：16時00分</p>
<p>〒134-0091 東京都江戸川区船堀4-1-1</p></body></html>"""

TOWERHALL_JSONLD_ONLY = """<html><head><script type="application/ld+json">{"@type":"Event","name":"X",
"startDate":"2026-12-13T13:00:00+09:00","endDate":"2026-12-13T16:30:00+09:00"}</script></head>
<body><h1>第47回 江戸川区音楽祭</h1><p>入場料無料</p></body></html>"""


class OtherDetailFormatTests(unittest.TestCase):
    def test_recreation_park_apostrophe_year(self):
        with patch.object(app, "TODAY", DEC4):
            d = app.extract_detail(RECREATION_DETAIL, "https://edogawa-recreation.com/event/12-20/",
                                   default_venue="総合レクリエーション公園サービスセンター")
        self.assertEqual(d["spans"], [(date(2026, 12, 20), date(2026, 12, 20))])

    def test_towerhall_date_label_and_stage_times(self):
        with patch.object(app, "TODAY", DEC4):
            d = app.extract_detail(TOWERHALL_DETAIL, "https://www.towerhall.jp/event/tribe_events-7433/",
                                   default_venue="タワーホール船堀")
        self.assertEqual(d["spans"], [(date(2026, 12, 6), date(2026, 12, 6))])
        self.assertEqual(d["start_time"], "13:30")

    def test_towerhall_jsonld_fallback(self):
        with patch.object(app, "TODAY", DEC4):
            d = app.extract_detail(TOWERHALL_JSONLD_ONLY, "https://www.towerhall.jp/event/tribe_events-7346/",
                                   default_venue="タワーホール船堀")
        self.assertEqual(d["spans"], [(date(2026, 12, 13), date(2026, 12, 13))])
        self.assertEqual((d["start_time"], d["end_time"]), ("13:00", "16:30"))

    def test_towerhall_listing_reads_all_event_links(self):
        cfg = next(c for c in app.LISTING_SOURCES if c["name"] == "タワーホール船堀")
        self.assertTrue(cfg.get("accept_all_detail_links"))
        self.assertNotIn("アリオ葛西", [c["name"] for c in app.LISTING_SOURCES])


CULTURE_MONTH = """<html><body><table><tbody>
<tr><td> 27 </td><td> 土 </td><td><a href="https://edogawa-bunkacenter.jp/calendar/2027/01/999/">主催共催公演 江戸川区総合文化センター 休館中特別公演 新春コンサート</a></td><td>14:00開演（13:30開場）</td><td>有料</td><td>TEL</td></tr>
<tr><td> 10 </td><td> 日 </td><td><a href="https://edogawa-bunkacenter.jp/calendar/2027/01/998/">主催共催公演 1月10日より出品申込受付開始 第6回 えどがわ BOXART展 ＜作品募集＞</a></td><td>～1月31日（日）</td><td>無料</td><td>TEL</td></tr>
</tbody></table></body></html>"""
CULTURE_DETAIL = """<html><body><p>2026年4月から2027年11月まで江戸川区総合文化センターは休館中のため、小松川さくらホールにて開催します！</p>
<p>会場</p><p>小松川さくらホール（東大島駅より徒歩約10分）</p></body></html>"""


class CulturalCenterTests(unittest.TestCase):
    def test_offsite_special_performance_uses_detail_venue(self):
        pages = {"https://edogawa-bunkacenter.jp/calendar/2027/01/": CULTURE_MONTH,
                 "https://edogawa-bunkacenter.jp/calendar/2027/01/999/": CULTURE_DETAIL}
        seen = []

        def fake_append(events, status, **kw):
            seen.append((kw["title"], kw["venue"], kw["spans"]))
        with patch.object(app, "fetch_text", side_effect=fake_fetch(pages)), patch.object(app, "TODAY", DEC4), \
             patch.object(app, "_append_direct_event", side_effect=fake_append):
            app.parse_cultural_center_calendar(months=3)
        self.assertEqual(len(seen), 1)                      # 作品募集は催しとして扱わない
        self.assertIn("休館中特別公演", seen[0][0])
        self.assertEqual(seen[0][1], "小松川さくらホール")
        self.assertEqual(seen[0][2], [(date(2027, 1, 27), date(2027, 1, 27))])


class VersionTests(unittest.TestCase):
    def test_version(self):
        self.assertEqual(app.APP_VERSION, "3.2.28")


if __name__ == "__main__":
    unittest.main()
