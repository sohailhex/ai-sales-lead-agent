import { z } from 'zod';
import { draftEmail } from '@/lib/ai/draft';
import { isAuthorized } from '@/lib/auth';
import { query } from '@/lib/db';
import { sendEmail } from '@/lib/email';
import { getEmails, getLead } from '@/lib/leads';

const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('send'), emailId: z.uuid(), subject: z.string().min(1).max(200), body: z.string().min(1).max(5000) }),
  z.object({ action: z.literal('draft'), leadId: z.uuid(), kind: z.enum(['first', 'follow_up']) }),
  z.object({ action: z.literal('replied'), leadId: z.uuid() }),
]);

export async function POST(req: Request) {
  if (!isAuthorized(req.headers.get('authorization'))) return new Response('Unauthorized', { status: 401 });
  // Refuse requests coming from other websites (CSRF protection).
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== req.headers.get('host')) return new Response('Forbidden', { status: 403 });
  if (!req.headers.get('content-type')?.includes('application/json')) return new Response('Expected JSON', { status: 415 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'Invalid request' }, { status: 400 });
  const input = parsed.data;

  try {
    if (input.action === 'send') {
      return Response.json({ status: await sendEmail(input.emailId, input.subject, input.body) });
    }
    const lead = await getLead(input.leadId);
    if (!lead) return Response.json({ error: 'Lead not found' }, { status: 404 });
    if (input.action === 'replied') {
      await query('update leads set replied = true where id = $1', [lead.id]);
    } else {
      if (!lead.email) return Response.json({ error: 'This lead has no email address.' }, { status: 400 });
      if (input.kind === 'follow_up') {
        const first = (await getEmails(lead.id)).find((e) => e.kind === 'first');
        if (!first || first.status === 'draft' || lead.replied) {
          return Response.json({ error: 'Follow up only after the first email, with no reply.' }, { status: 400 });
        }
      }
      await draftEmail(lead, input.kind);
    }
    return Response.json({ status: 'ok' });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error instanceof Error ? error.message : 'Something went wrong' }, { status: 500 });
  }
}
