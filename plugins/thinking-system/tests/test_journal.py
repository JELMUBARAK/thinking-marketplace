"""Tests for journal.py stats. Run: python -m unittest discover -s plugins/thinking-system/tests"""
import json
import os
import subprocess
import sys
import tempfile
import unittest

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "skills", "thinking-coach", "scripts", "journal.py")


def stats(records):
    with tempfile.TemporaryDirectory() as d:
        path = os.path.join(d, "journal.jsonl")
        with open(path, "w", encoding="utf-8") as f:
            for r in records:
                f.write(json.dumps(r) + "\n")
        env = dict(os.environ, THINKING_JOURNAL=path)
        out = subprocess.run([sys.executable, SCRIPT, "stats"], env=env, capture_output=True, text=True, check=True)
        return out.stdout


def decision(preds, **extra):
    r = {"kind": "decision", "status": "reviewed", "id": "d1", "expected_cost": 8, "predictions": preds}
    r.update(extra)
    return r


class StatsTest(unittest.TestCase):
    def test_unknown_outcome_is_not_scored(self):
        # came_true null (can't tell) or missing must be skipped, not counted as false.
        out = stats([decision([
            {"claim": "a", "p": 0.4, "came_true": None},
            {"claim": "b", "p": 0.5},
            {"claim": "c", "p": 0.9, "came_true": True},
        ])])
        self.assertIn("Predictions: 1 |", out)
        self.assertIn("actually true 100%", out)

    def test_only_unknown_outcomes_prints_no_calibration(self):
        out = stats([decision([{"claim": "a", "p": 0.4, "came_true": None}])])
        self.assertNotIn("Predictions:", out)
        self.assertNotIn("overconfident", out)

    def test_true_and_false_still_scored(self):
        out = stats([decision([
            {"claim": "a", "p": 0.5, "came_true": False},
            {"claim": "b", "p": 0.5, "came_true": True},
        ])])
        self.assertIn("Predictions: 2 |", out)
        self.assertIn("Brier score 0.250", out)

    def test_no_actual_cost_is_not_a_cost_gap(self):
        out = stats([decision([], actual_cost=None)])
        self.assertNotIn("Cost estimates", out)


class UpdateTest(unittest.TestCase):
    def test_null_actual_cost_clears_old_delta(self):
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "journal.jsonl")
            with open(path, "w", encoding="utf-8") as f:
                f.write(json.dumps({"kind": "decision", "id": "d1", "expected_cost": 8, "actual_cost": 6, "delta": 2}) + "\n")
            env = dict(os.environ, THINKING_JOURNAL=path)
            run = lambda body: json.loads(subprocess.run([sys.executable, SCRIPT, "update", "d1"], input=json.dumps(body),
                                                         env=env, capture_output=True, text=True, check=True).stdout)
            self.assertNotIn("delta", run({"actual_cost": None}))
            self.assertEqual(run({"actual_cost": 5})["delta"], 3.0)


if __name__ == "__main__":
    unittest.main()
