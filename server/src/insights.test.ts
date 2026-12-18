/** Test express du moteur : npx tsx server/src/insights.test.ts */
import assert from 'node:assert/strict';
import { computeInsights } from './insights';
import { getKnowledge, matchConcepts, normalize } from './knowledge';

const kb = getKnowledge('article29');

assert.equal(normalize('  Quelle DIFFÉRENCE   entre risque physique ?'), 'quelle difference entre risque physique');
assert.deepEqual(matchConcepts('quelle différence entre risque physique et transition ?', 15, kb).sort(), ['risque_physique', 'risque_transition']);

const insights = computeInsights(
  {
    currentSlide: 15,
    signals: [
      { slide: 15, level: 'lost' },
      { slide: 15, level: 'lost' },
      { slide: 15, level: 'unsure' },
      { slide: 15, level: 'ok' },
    ],
    questions: [
      { slide: 15, text: 'Quelle différence entre risque physique et transition ?', answered: false },
      { slide: 15, text: 'Une sécheresse, c’est quel risque ?', answered: false },
    ],
    quizRuns: [{ quizId: 'q15_1', slide: 15, answers: ['b', 'b', 'b', 'a'] }],
  },
  kb
);

const clarify = insights.find((i) => i.type === 'clarify');
assert.ok(clarify, 'un insight « clarify » est attendu');
assert.equal(clarify.misconceptionId, 'physique_vs_transition');
assert.equal(clarify.confidence, 'élevée');
assert.equal(clarify.relatedQuizId, 'q15_1');
assert.equal(insights[0].id, '15:clarify:physique_vs_transition');

// Sans données : aucun insight.
assert.equal(computeInsights({ currentSlide: 15, signals: [], questions: [], quizRuns: [] }, kb).length, 0);

console.log('✓ insights.test.ts — OK');
for (const e of clarify.evidence) console.log('  ·', e.text);
