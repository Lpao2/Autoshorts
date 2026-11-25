import copy
import json
from pathlib import Path
import unittest

from planner import TRANSITIONS, adapter_preview, build, validate

ROOT = Path(__file__).resolve().parent


class PlannerTests(unittest.TestCase):
    def setUp(self):
        self.fixture = json.loads((ROOT / 'fixtures.json').read_text())
        self.policy = json.loads((ROOT / 'pause-policy.json').read_text())
        self.originals = [b['text'] for b in self.fixture['blocks']]
        self.plan = build(self.fixture, self.policy)

    def test_preserves_clauses_commas_and_question(self):
        for block, original in zip(self.plan['blocks'], self.originals):
            self.assertEqual(block['segmentation']['segments'], [original])
        self.assertTrue(self.plan['blocks'][0]['original_text'].endswith('?'))

    def test_integrity_rejects_words_numbers_negation_and_technical_changes(self):
        for original, changed in [('Nao sao 12 Nm.', 'Sao 12 Nm.'),
                                  ('Nao sao 12 Nm.', 'Nao sao 13 Nm.'),
                                  ('Nao sao 12 Nm.', 'Nao sao 12 N.'),
                                  (self.originals[2], self.originals[2].replace('maior', 'menor'))]:
            rows = copy.deepcopy(self.fixture)
            rows['blocks'] = [rows['blocks'][-1]]
            rows['blocks'][0].update(text=original, emphasis=original)
            plan = build(rows, self.policy)
            plan['original_text'] = changed
            # Even recomputing an entire valid plan cannot bypass trusted originals.
            rows['blocks'][0].update(text=changed, emphasis=changed)
            changed_plan = build(rows, self.policy)
            with self.assertRaises(ValueError):
                validate(changed_plan, [original])

    def test_segments_cannot_insert_spoken_markup_or_caption_text(self):
        self.plan['blocks'][0]['segmentation']['segments'] = ['<emphasis>interrompeu</emphasis>']
        with self.assertRaises(ValueError):
            validate(self.plan, self.originals)

    def test_emphasis_offsets_and_exact_span(self):
        for field, value in [('text', 'TORQUE'), ('start', -1), ('end', True)]:
            plan = copy.deepcopy(self.plan)
            plan['blocks'][2]['emphasis'][field] = value
            with self.assertRaises(ValueError):
                validate(plan, self.originals)

    def test_every_semantic_transition_and_configurable_pause(self):
        ranges = set()
        for kind in TRANSITIONS:
            fixture = copy.deepcopy(self.fixture)
            fixture['blocks'][0]['transition'] = kind
            fixture['blocks'][0]['pause_rationale'] = 'Hipotese contextual curada para teste.'
            plan = build(fixture, self.policy)
            ranges.add(tuple(plan['blocks'][0]['next_transition']['candidate_range_ms']))
            self.assertEqual(plan['blocks'][0]['next_transition']['application'], 'nao_aplicada')
        self.assertEqual(len(ranges), len(TRANSITIONS))
        policy = copy.deepcopy(self.policy)
        policy['pergunta_resposta'] = [500, 850]
        fixture['blocks'][0]['transition'] = 'pergunta_resposta'
        fixture['blocks'][1]['text'] = 'Uma barreira interrompeu a enxurrada.'
        fixture['blocks'][1]['emphasis'] = 'Uma barreira'
        plan = build(fixture, policy)
        self.assertEqual(plan['blocks'][0]['next_transition']['candidate_range_ms'], [500, 850])
        self.assertEqual(plan['blocks'][0]['segmentation']['segments'], [self.originals[0]])

    def test_invalid_policy(self):
        for limits in ([400, 100], [True, 500], [-1, 500], [0, 3001]):
            policy = copy.deepcopy(self.policy)
            policy['continuidade'] = limits
            with self.assertRaises(ValueError):
                build(self.fixture, policy)

    def test_compatibility_keeps_emphasis_out_of_speech_and_captions(self):
        report = adapter_preview(self.plan, self.originals)
        self.assertFalse(report['executable'])
        self.assertFalse(report['word_emphasis_supported'])
        self.assertEqual(report['spoken_texts'], self.originals)
        self.assertEqual(report['captions'], self.originals)
        self.assertEqual(report['applied_controls'], [])
        with self.assertRaises(ValueError):
            adapter_preview(self.plan, self.originals, 'unknown')

    def test_versions_fields_review_and_final_transition(self):
        for mutate in (lambda p: p.update(schema_version='0.3'),
                       lambda p: p.update(unexpected=True),
                       lambda p: p['blocks'][0]['human_review'].update(status='aprovado'),
                       lambda p: p['blocks'][-1].update(next_transition={}),
                       lambda p: p['blocks'][0].update(original_sha256='0' * 64)):
            plan = copy.deepcopy(self.plan)
            mutate(plan)
            with self.assertRaises(ValueError):
                validate(plan, self.originals)


if __name__ == '__main__':
    unittest.main()
