import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionButton, EmailEditor } from '@/components/dashboard/email-actions';
import { getEmails, getLead, getMessages } from '@/lib/leads';

export const dynamic = 'force-dynamic';

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const lead = await getLead((await params).id);
  if (!lead) notFound();
  const [emails, messages] = await Promise.all([getEmails(lead.id), getMessages(lead.conversation_id)]);
  const first = emails.find((e) => e.kind === 'first');
  const followUp = emails.find((e) => e.kind === 'follow_up');
  const firstSent = first && first.status !== 'draft';

  const details = [
    ['Email', lead.email],
    ['Company', lead.company],
    ['Need', lead.need],
    ['Service', lead.service],
    ['Monthly budget', lead.budget_usd != null ? `$${lead.budget_usd}` : null],
    ['Start in', lead.timeline_weeks != null ? `${lead.timeline_weeks} weeks` : null],
  ];

  return (
    <main>
      <p><Link href="/dashboard">← All leads</Link></p>
      <h1>{lead.name || 'Unknown'}</h1>
      <span className={`tag ${lead.tier}`}>{lead.tier} · {lead.score}/100</span>

      <section className="card">
        <dl>
          {details.map(([label, value]) => (
            <div key={label} style={{ display: 'contents' }}>
              <dt className="muted">{label}</dt><dd>{value || '-'}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card">
        <h2>Why this score</h2>
        <div style={{ whiteSpace: 'pre-line' }}>{lead.score_reasons || 'No points yet.'}</div>
      </section>

      {emails.map((email) => (
        <EmailEditor key={`${email.id}-${email.subject}-${email.body}`} email={{ id: email.id, kind: email.kind, subject: email.subject, body: email.body, status: email.status }} />
      ))}

      <div className="row">
        {!firstSent && lead.email && (
          <ActionButton label={first ? 'Rewrite draft' : 'Draft email'} payload={{ action: 'draft', leadId: lead.id, kind: 'first' }} />
        )}
        {firstSent && !followUp && !lead.replied && (
          <ActionButton label="Draft follow-up" payload={{ action: 'draft', leadId: lead.id, kind: 'follow_up' }} />
        )}
        {firstSent && !lead.replied && <ActionButton label="Mark as replied" payload={{ action: 'replied', leadId: lead.id }} />}
      </div>

      <section className="card">
        <h2>Chat history</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {messages.map((m, i) => (
            <div key={i} className={`bubble ${m.role}`}>{m.content}</div>
          ))}
        </div>
      </section>
    </main>
  );
}
