import { Resend } from 'resend';
import { query } from './db';
import type { Email, Lead } from './leads';

/**
 * Sends one approved draft. Safe by default:
 *  - no RESEND_API_KEY: simulated
 *  - EMAIL_TEST_RECIPIENT set: goes to you, not the lead
 *  - emails to real leads only when ALLOW_REAL_EMAILS=true
 */
export async function sendEmail(emailId: string, subject: string, body: string) {
  // Claim the draft first, so a double click cannot send twice.
  const [email] = await query<Email>(
    `update emails set status = 'sending', subject = $2, body = $3 where id = $1 and status = 'draft' returning *`,
    [emailId, subject, body],
  );
  if (!email) throw new Error('This email was already sent or does not exist.');

  try {
    const [lead] = await query<Lead>('select * from leads where id = $1', [email.lead_id]);
    const { RESEND_API_KEY, EMAIL_TEST_RECIPIENT, ALLOW_REAL_EMAILS, EMAIL_FROM } = process.env;
    const to = EMAIL_TEST_RECIPIENT || (ALLOW_REAL_EMAILS === 'true' ? lead.email : null);
    let status: Email['status'] = 'simulated';

    if (RESEND_API_KEY && to) {
      const { error } = await new Resend(RESEND_API_KEY).emails.send({
        from: EMAIL_FROM || 'BrightPath <onboarding@resend.dev>',
        to,
        subject: email.subject,
        text: `${email.body}\n\nIf you would rather not hear from us, reply "unsubscribe".`,
      });
      if (error) throw new Error(error.message);
      status = 'sent';
    }

    await query('update emails set status = $2, sent_at = now() where id = $1', [emailId, status]);
    return status;
  } catch (error) {
    await query(`update emails set status = 'draft' where id = $1`, [emailId]);
    throw error;
  }
}
