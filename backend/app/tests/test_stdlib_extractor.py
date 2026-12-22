import sys
import unittest
from pathlib import Path

# Allow running directly from repo root without installing third-party packages
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from app.agents.conversation_manager import extract_requirements_from_text


class TestConversationExtractorStdlib(unittest.TestCase):
    def test_full_request_nellore_to_bengaluru(self):
        msg = (
            "I want to travel from Nellore to Bengaluru for 3 days. "
            "My budget is ₹10,000. I like historical places and nature."
        )
        extracted = extract_requirements_from_text(msg)
        self.assertEqual(extracted["origin"], "Nellore")
        self.assertEqual(extracted["destination"], "Bengaluru")
        self.assertEqual(extracted["duration_days"], 3)
        self.assertEqual(extracted["budget"], 10000.0)
        self.assertEqual(extracted["currency"], "INR")
        self.assertIn("Historical", extracted["interests"])
        self.assertIn("Nature", extracted["interests"])
        self.assertEqual(extracted["missing_fields"], [])

    def test_missing_fields_detected(self):
        extracted = extract_requirements_from_text("Plan a family trip to Tirupati for 2 days")
        self.assertIn("origin", extracted["missing_fields"])
        self.assertIn("budget", extracted["missing_fields"])
        self.assertEqual(extracted["duration_days"], 2)


if __name__ == "__main__":
    unittest.main()
