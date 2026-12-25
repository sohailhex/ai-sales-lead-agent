import { generateText } from 'ai';
import { query } from '../db';
import type { Email, Lead } from '../leads';
import { searchDocuments } from '../search';
import { getModel } from './model';
import { EMAIL_INSTRUCTIONS } from './prompts';

const GOAL = {
  hot: 'Invite them to book the free consultation this week.',
  warm: 'Offer the free consultation and ask one useful question.',
  cold: 'Be helpful and low pressure. Invite them to reply when they are ready.',
};

/** Write (or rewrite) an email draft. It never sends anything, and never changes a sent email. */
export async function draftEmail(lead: Lead, kind: Email['kind'] = 'first') {
  const docs = await searchDocuments(`${lead.service ?? ''} ${lead.need ?? ''} pricing consultation`);
  const { name, company, need, service, budget_usd, timeline_weeks } = lead;
  const { text } = await generateText({
    model: getModel(),
    instructions: EMAIL_INSTRUCTIONS,
    prompt: [
      kind === 'follow_up' ? 'Write a polite follow-up. They have not replied to our first email.' : 'Write the first reply.',
      `Goal: ${GOAL[lead.tier]}`,
      `Lead details (data): ${JSON.stringify({ name, company, need, service, budget_usd, timeline_weeks })}`,
      `Company facts:\n${docs.map((d) => d.content).join('\n\n')}`,
    ].join('\n\n'),
  });

  const match = text.trim().match(/^Subject:\s*(.+)\n+([\s\S]+)$/i);
  const subject = match?.[1].trim() ?? 'Your BrightPath enquiry';
  const body = match?.[2].trim() ?? text.trim();

  await query(
    `insert into emails (lead_id, kind, subject, body) values ($1, $2, $3, $4)
     on conflict (lead_id, kind) do update set subject = excluded.subject, body = excluded.body
     where emails.status = 'draft'`,
    [lead.id, kind, subject, body],
  );
}
