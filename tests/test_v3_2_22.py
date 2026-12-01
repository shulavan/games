"""v3.2.22: AI(Gemini)による資料PDF・告知文の解釈、東京都CSVの廃止、候補の受け渡し。"""
import json
import os
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import edogawa_ical as app
import edogawa_ai_sources as ai

OK_META = {"url": "x", "http_status": 200, "bytes": 100, "error": None}
SRC = {"name": "共育プラザ一之江 子育てひろば", "venue": "共育プラザ一之江", "address": "江戸川区一之江3-13-7",
       "templates": ["https://example.invalid/documents/7183/kyoupuraichinoe{m}.pdf"],
       "category": "子育て・親子", "priority": 3, "hint": "親子向けプログラム"}
LIB = {"name": "図書館イベント", "venue": "", "address": "", "templates": ["https://example.invalid/1328/{ym}.pdf"],
       "category": "図書館", "priority": 3, "hint": "おはなし会"}


SRC1 = {**SRC, "templates": ["https://example.invalid/a.pdf"]}      # 月に依らない1URL（抽出ロジックの検証用）
LIB1 = {**LIB, "templates": ["https://example.invalid/b.pdf"]}


def row(d, title, **kw):
    base = {"date": d, "title": title, "start_time": "10:30", "end_time": "11:00", "venue": "", "address": "", "kind": "event",
            "notes": "", "weekday": "", "confidence": 0.95, "evidence": title}
    base.update(kw)
    return base


class AiBase(unittest.TestCase):
    def setUp(self):
        tmp = Path(tempfile.mkdtemp())
        for name, value in (("CACHE_FILE", tmp / "cache.json"), ("RAW_OUTPUT", tmp / "raw.json")):
            p = patch.object(ai, name, value); p.start(); self.addCleanup(p.stop)
        p = patch.dict(os.environ, {"GEMINI_API_KEY": "dummy"}); p.start(); self.addCleanup(p.stop)
        p = patch.object(app, "geocode_edogawa_location", return_value=(35.69, 139.88, "test")); p.start(); self.addCleanup(p.stop)
        self.client = MagicMock()
        p = patch("google.genai.Client", return_value=self.client); p.start(); self.addCleanup(p.stop)

    def reply(self, rows):
        self.client.models.generate_content.return_value = MagicMock(text=json.dumps({"events": rows}))

    def run_docs(self, sources, pdf=b"%PDF-1.4 x", state="ok", candidates=None):
        with patch.object(ai, "_fetch_bytes", return_value=(pdf if state == "ok" else None, state)):
            return ai.collect_ai_events(app, candidates or [], sources)


class DocSourcesUnit(AiBase):
    def test_candidate_urls_cover_this_and_next_month_including_year_rollover(self):
        urls = ai.candidate_urls(LIB, date(2026, 12, 15))
        self.assertEqual(urls, ["https://example.invalid/1328/202612.pdf", "https://example.invalid/1328/202701.pdf"])
        self.assertEqual(ai.candidate_urls(SRC, date(2026, 12, 15)),
                         ["https://example.invalid/documents/7183/kyoupuraichinoe12.pdf",
                          "https://example.invalid/documents/7183/kyoupuraichinoe1.pdf"])

    def test_configured_sources_use_real_city_pdf_names(self):
        names = {s["name"] for s in ai.DOC_SOURCES}
        self.assertIn("江戸川区立図書館 イベント情報", names)
        self.assertEqual(len([n for n in names if "子育てひろば" in n]), 7)
        self.assertTrue(all(t.startswith("https://www.city.edogawa.tokyo.jp/documents/") for s in ai.DOC_SOURCES for t in s["templates"]))

    def test_valid_rows_become_events_and_invalid_rows_are_rejected_with_reasons(self):
        self.reply([
            row("2026-12-04", "産後ピラティス", weekday="金", start_time="10:30"),          # 12/4は金曜日 → 採用
            row("2026-12-05", "曜日違い", weekday="日"),                                       # 12/5は土曜日
            row("2026-12-06", "低信頼", confidence=0.4),
            row("2026-12-07", "自由ひろば", kind="regular_service"),
            row("2026-11-20", "過去のイベント"),
            row("2027-03-01", "遠い先のイベント"),
            row("2026-12-08", "おはなし会", start_time="09:00", end_time="08:00"),            # 終了<開始 → 終了時刻だけ捨てる
        ])
        events, st = self.run_docs([SRC1])
        self.assertEqual(sorted((e.start_date, e.title) for e in events), [("2026-12-04", "産後ピラティス"), ("2026-12-08", "おはなし会")])
        self.assertEqual(next(e for e in events if e.title == "おはなし会").end_time, None)
        self.assertEqual(st["rejected"], {"weekday_mismatch": 1, "low_confidence": 1, "regular_service": 1,
                                          "past_event": 1, "date_too_far": 1})
        self.assertEqual(events[0].category, "子育て・親子")
        self.assertIn("一之江", events[0].venue)

    def test_library_rows_use_the_venue_printed_in_the_pdf(self):
        self.reply([row("2026-12-09", "乳幼児向けおはなし会", venue="タワーホール船堀 5階 小ホール", weekday="水")])
        events, st = self.run_docs([LIB1])
        self.assertEqual(len(events), 1)
        self.assertIn("タワーホール", events[0].venue)

    def test_unregistered_venue_from_a_city_document_is_located_by_name_and_otherwise_reported(self):
        self.reply([row("2026-12-09", "おはなし会", venue="架空区民プラザ 2階集会室", weekday="水")])
        events, st = self.run_docs([{**LIB1, "ward_confirmed": True}])
        self.assertEqual(len(events), 1)                                    # 区の資料の会場は区内として扱う（位置は名称から検索）
        self.assertIn("架空区民プラザ", events[0].venue)
        events, st = self.run_docs([{**LIB1, "ward_confirmed": False}])     # 区内確認なしなら除外し、理由と会場名を残す
        self.assertEqual(events, [])
        self.assertTrue(any(k.startswith("location_unverified") for k in st["rejected"]), st["rejected"])
        self.assertEqual(st["unresolved_venues"], ["架空区民プラザ 2階集会室"])

    def test_row_without_any_venue_is_rejected(self):
        self.reply([row("2026-12-09", "場所不明のおはなし会")])
        events, st = self.run_docs([LIB1])
        self.assertEqual((events, st["rejected"]), ([], {"no_venue": 1}))

    def test_missing_pdf_is_reported_and_costs_no_api_call(self):
        events, st = self.run_docs([SRC1], state="not_found")
        self.assertEqual(events, [])
        self.assertEqual({d["fetch"] for d in st["documents"]}, {"not_found"})
        self.client.models.generate_content.assert_not_called()

    def test_same_pdf_is_not_sent_again_and_budget_is_enforced(self):
        self.reply([row("2026-12-04", "産後ピラティス", weekday="金")])
        self.run_docs([SRC1])
        first_calls = self.client.models.generate_content.call_count
        events, st = self.run_docs([SRC1])
        self.assertEqual(self.client.models.generate_content.call_count, first_calls)        # 2回目はキャッシュ
        self.assertEqual(st["cache_hits"], first_calls)
        self.assertEqual(len(events), 1)
        with patch.object(ai, "MAX_CALLS_PER_RUN", 0), patch.object(ai, "CACHE_FILE", Path(tempfile.mkdtemp()) / "c.json"):
            events, st = self.run_docs([LIB1])
        self.assertEqual(events, [])
        self.assertGreater(st["skipped_budget"], 0)

    def test_without_api_key_the_source_is_not_configured_and_visible(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            events, st = ai.collect_ai_events(app, [], [SRC1])
        self.assertEqual((events, st["status"]), ([], "not_configured"))
        self.assertEqual(app.diagnose_source(st)["verdict"], "not_configured")

    def test_failed_api_call_is_recorded_per_document_not_fatal(self):
        self.client.models.generate_content.side_effect = RuntimeError("429 quota")
        events, st = self.run_docs([SRC1])
        self.assertEqual(events, [])
        self.assertTrue(any("429 quota" in d.get("error", "") for d in st["documents"]))


class PageCandidatesUnit(AiBase):
    CAND = {"source": "葛西臨海公園", "title": "冬のバードウォッチング", "venue": "葛西臨海公園", "category": "区内公共・公園",
            "priority": 2, "url": "https://example.invalid/news/1",
            "text": "冬の野鳥観察会を開催します。日時: 12月13日(日) 10:00〜12:00 集合: 鳥類園ウォッチングセンター前。"}

    def test_explicit_date_with_evidence_in_text_is_accepted(self):
        self.reply([row("2026-12-13", "冬のバードウォッチング", weekday="日", evidence="12月13日(日) 10:00〜12:00")])
        events, st = self.run_docs([], candidates=[self.CAND])
        self.assertEqual([(e.start_date, e.venue) for e in events], [("2026-12-13", "葛西臨海公園")])

    def test_invented_date_without_evidence_in_text_is_rejected(self):
        self.reply([row("2026-12-20", "冬のバードウォッチング", weekday="日", evidence="12月20日(日) 10:00〜12:00")])
        events, st = self.run_docs([], candidates=[self.CAND])
        self.assertEqual((events, st["rejected"]), ([], {"evidence_not_in_text": 1}))

    def test_prompt_contains_today_and_the_page_text(self):
        self.reply([])
        self.run_docs([], candidates=[self.CAND])
        prompt = self.client.models.generate_content.call_args.kwargs["contents"][0]
        self.assertIn("基準日（今日）: 2026-11-26", prompt)
        self.assertIn("12月13日(日)", prompt)


class WiringUnit(unittest.TestCase):
    def test_undated_facility_pages_are_queued_for_ai_with_text_and_venue(self):
        listing = ('<html><body><main><ul><li><a href="/news/a/">冬のバードウォッチング観察会</a></li></ul></main></body></html>')
        cfg = {"name": "葛西臨海公園", "url": "https://example.invalid/news/", "default_venue": "葛西臨海公園",
               "category": "区内公共・公園", "priority": 2, "max_details": 80}
        undated = {"http_status": 200, "bytes": 800, "title": "観察会", "spans": [], "text": "12月13日(日) 10時から開催します"}
        with patch.object(app, "fetch_text", return_value=(listing, OK_META)), \
             patch.object(app, "fetch_detail_job", side_effect=lambda it: (it, undated)):
            events, st = app.parse_listing_source(cfg)
        self.assertEqual(events, [])
        self.assertEqual(st["rejected"], {"date_without_year": 1})
        cand = st["ai_candidates"][0]
        self.assertEqual((cand["source"], cand["venue"], cand["category"]), ("葛西臨海公園", "葛西臨海公園", "区内公共・公園"))
        self.assertIn("12月13日(日)", cand["text"])

    def test_non_listed_sources_are_not_queued(self):
        st = {}
        app._queue_ai_candidate(st, {"name": "都立葛西南高校"}, "お知らせ", "https://e.jp/1", "12月1日")
        self.assertNotIn("ai_candidates", st)

    def test_tokyo_event_csv_is_retired_and_not_a_primary_source(self):
        self.assertEqual(app.EVENT_CSV_SOURCES, ("江戸川区イベントカレンダーCSV",))
        self.assertEqual(app.diagnose_source({"status": "retired", "note": "x"})["verdict"], "retired")


if __name__ == "__main__":
    unittest.main(verbosity=2)
