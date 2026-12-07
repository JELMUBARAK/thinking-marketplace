"""The plugin's card writes each scene's data element, and a hostile label stays text (14h)."""
import json
import os
import subprocess
import sys
import tempfile
import unittest

SCRIPT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "render_card.py")
# Closes the script element, opens a new one, and carries the two line separators.
EVIL = "</script><script>window.pwned=1</script>&" + chr(0x2028) + chr(0x2029)


def render(concept, mapping, machine="a kitchen sink with a drain"):
    record = {
        "input": {"concept": concept},
        "result": {"outcome": "pass", "picked": "A"},
        "rules": [{"id": "R1", "rule": "Matter orbits faster closer in."}],
        "candidates": [{"id": "A", "machine": machine, "mapping": mapping}],
    }
    with tempfile.TemporaryDirectory() as d:
        with open(os.path.join(d, "t.json"), "w", encoding="utf-8") as f:
            json.dump(record, f)
        subprocess.run([sys.executable, SCRIPT, d, "t"], check=True, capture_output=True)
        with open(os.path.join(d, "t.card.html"), encoding="utf-8") as f:
            return f.read()


def data_of(page):
    start = page.index('<script type="application/json" id="sink-data">')
    start = page.index(">", start) + 1
    return page[start:page.index("</script>", start)]


class SceneDataTest(unittest.TestCase):
    def test_writes_the_data_before_the_scene(self):
        page = render("black hole", [{"rule": "R1", "source": "Water circles", "target": "Gas orbits", "part": "swirl"},
                                     {"rule": "R1", "source": "x", "target": "y", "part": "not-a-part"}])
        self.assertLess(page.index('id="sink-data"'), page.index('<div id="sink">'))
        self.assertEqual(json.loads(data_of(page)), {
            "concept": "black hole", "drawn": True,
            "parts": [{"part": "swirl", "everyday": "Water circles", "real": "Gas orbits", "holds": True}]})

    def test_a_hostile_label_stays_text(self):
        page = render(EVIL, [{"rule": "R1", "source": EVIL, "target": "t", "part": "swirl"}])
        raw = data_of(page)
        for ch in ("<", ">", "&", chr(0x2028), chr(0x2029)):
            self.assertNotIn(ch, raw)
        self.assertNotIn("<script>window.pwned", page)
        self.assertIn("window.pwned=1", json.loads(raw)["parts"][0]["everyday"])

    def test_no_scene_no_data(self):
        self.assertNotIn("application/json", render("black hole", [], machine="a spinning top"))


if __name__ == "__main__":
    unittest.main()
