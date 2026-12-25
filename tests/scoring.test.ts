import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scoreLead } from '../lib/scoring';

test('a ready buyer is hot', () => {
  const result = scoreLead({ email: 'a@b.com', company: 'Acme', service: 'seo', budget_usd: 2000, timeline_weeks: 2 });
  assert.deepEqual([result.score, result.tier], [100, 'hot']);
});

test('a smaller, later project is warm', () => {
  const result = scoreLead({ email: 'a@b.com', service: 'seo', budget_usd: 500, timeline_weeks: 12 });
  assert.deepEqual([result.score, result.tier], [55, 'warm']);
});

test('no details is cold', () => {
  assert.deepEqual(scoreLead({}), { score: 0, tier: 'cold', reasons: [] });
});

test('budget boundaries', () => {
  assert.equal(scoreLead({ budget_usd: 399 }).score, 0);
  assert.equal(scoreLead({ budget_usd: 400 }).score, 15);
  assert.equal(scoreLead({ budget_usd: 800 }).score, 30);
  assert.equal(scoreLead({ budget_usd: 1500 }).score, 40);
});
