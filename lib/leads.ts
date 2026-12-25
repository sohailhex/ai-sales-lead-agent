import { query } from './db';
import { scoreLead, type Tier } from './scoring';

export type Lead = {
  id: string;
  conversation_id: string;
  name: string | null;
  email: string | null;
  company: string | null;
  need: string | null;
  service: string | null;
  budget_usd: number | null;
  timeline_weeks: number | null;
  score: number;
  tier: Tier;
  score_reasons: string;
  replied: boolean;
  created_at: Date;
};

export type Email = {
  id: string;
  lead_id: string;
  kind: 'first' | 'follow_up';
  subject: string;
  body: string;
  status: 'draft' | 'sending' | 'sent' | 'simulated';
  sent_at: Date | null;
};

export type LeadInput = Partial<
  Pick<Lead, 'name' | 'email' | 'company' | 'need' | 'service' | 'budget_usd' | 'timeline_weeks'>
>;

const FIELDS = ['name', 'email', 'company', 'need', 'service', 'budget_usd', 'timeline_weeks'] as const;

/** Create or update the lead for one conversation. Empty values never erase saved ones. */
export async function saveLead(conversationId: string, input: LeadInput): Promise<Lead> {
  const values = FIELDS.map((f) => input[f] ?? null);
  const columns = FIELDS.join(', ');
  const placeholders = FIELDS.map((_, i) => `$${i + 2}`).join(', ');
  const updates = FIELDS.map((f) => `${f} = coalesce(excluded.${f}, leads.${f})`).join(', ');
  const [row] = await query<Lead>(
    `insert into leads (conversation_id, ${columns}) values ($1, ${placeholders})
     on conflict (conversation_id) do update set ${updates} returning *`,
    [conversationId, ...values],
  );
  const { score, tier, reasons } = scoreLead(row);
  const [scored] = await query<Lead>(
    'update leads set score = $2, tier = $3, score_reasons = $4 where id = $1 returning *',
    [row.id, score, tier, reasons.join('\n')],
  );
  return scored;
}

export const listLeads = () =>
  query<Lead & { email_status: string | null }>(
    `select l.*, (select status from emails e where e.lead_id = l.id order by created_at desc limit 1) as email_status
     from leads l order by l.created_at desc limit 200`,
  );

const isUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

export async function getLead(id: string): Promise<Lead | undefined> {
  if (!isUuid(id)) return undefined;
  return (await query<Lead>('select * from leads where id = $1', [id]))[0];
}

export async function getLeadByConversation(conversationId: string): Promise<Lead | undefined> {
  return (await query<Lead>('select * from leads where conversation_id = $1', [conversationId]))[0];
}

export const getEmails = (leadId: string) =>
  query<Email>('select * from emails where lead_id = $1 order by created_at', [leadId]);

export const getMessages = (conversationId: string) =>
  query<{ role: string; content: string }>(
    'select role, content from messages where conversation_id = $1 order by id',
    [conversationId],
  );

export const addMessage = (conversationId: string, role: 'user' | 'assistant', content: string) =>
  query('insert into messages (conversation_id, role, content) values ($1, $2, $3)', [
    conversationId,
    role,
    content,
  ]);
