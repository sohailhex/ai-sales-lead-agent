// End-to-end logic test using the fake AI and an in-memory database.
import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.MOCK_AI = '1';
process.env.PGLITE_DIR = 'memory://';
delete process.env.DATABASE_URL;
delete process.env.RESEND_API_KEY;

const { runAgent } = await import('../lib/ai/agent');
const leads = await import('../lib/leads');
const { searchDocuments } = await import('../lib/search');
const { sendEmail } = await import('../lib/email');

test('search finds the pricing document', async () => {
  const results = await searchDocuments('What is the minimum contract?');
  assert.ok(results.some((r) => r.content.includes('three months')));
});

test('a chat creates a scored lead and a draft, and sends only once', async () => {
  const message = 'name: Sara, email: sara@example.com, company: Acme, need: more traffic, service: seo, budget: 1000, weeks: 3';
  const result = runAgent('test-conversation', [{ role: 'user', content: message }]);
  await result.consumeStream();
  assert.match((await result.text), /review your details/);

  const lead = await leads.getLeadByConversation('test-conversation');
  assert.ok(lead);
  assert.deepEqual([lead.name, lead.tier, lead.score], ['Sara', 'hot', 90]);

  const [email] = await leads.getEmails(lead.id);
  assert.equal(email.status, 'draft');
  assert.equal(await sendEmail(email.id, email.subject, email.body), 'simulated');
  await assert.rejects(sendEmail(email.id, email.subject, email.body), /already sent/);
});

test('later details do not erase saved ones', async () => {
  await leads.saveLead('merge', { name: 'Ali', budget_usd: 900 });
  const lead = await leads.saveLead('merge', { company: 'Shop' });
  assert.deepEqual([lead.name, lead.budget_usd, lead.company], ['Ali', 900, 'Shop']);
});
