"""Local event fixtures, no network calls."""
import unittest
from chorus_check import metrics


class Chorus(unittest.TestCase):
    def test_final_words(self):
        out = dict(first=260, finished=1790, ends=[1400], late_ms=[2, 4],
                   words=[[350, "שפילט", 20, 200, "en"], [520, " זיך", 200, 500, "en"],
                          [700, " נישט", 500, 600, "en"], [900, " ארום", 600, 800, "en"]])
        result = metrics("paltiel", out)
        self.assertEqual(result["first_final_word_ms"], 350)
        self.assertIn("idiom", result["markers"])
        del out["words"][2]
        self.assertNotIn("idiom", metrics("paltiel", out)["markers"])

    def test_never_score_incomplete_stream(self):
        out = dict(first=400, words=[[500, "119", 300, 450, "he"]], late_ms=[1, 3], ends=[])
        with self.assertRaises(RuntimeError):
            metrics("braun", out)


if __name__ == "__main__":
    unittest.main()
