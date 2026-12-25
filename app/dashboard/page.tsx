import Link from 'next/link';
import { listLeads } from '@/lib/leads';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const leads = await listLeads();
  return (
    <main>
      <h1>Leads</h1>
      <p className="muted">
        {leads.length} total, {leads.filter((l) => l.tier === 'hot').length} hot. <Link href="/">Open the chat</Link>
      </p>
      <section className="card scroll">
        {leads.length === 0 ? (
          <p>No leads yet. Start a chat to create one.</p>
        ) : (
          <table>
            <thead>
              <tr><th>Name</th><th>Company</th><th>Score</th><th>Email status</th></tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead.id}>
                  <td><Link href={`/dashboard/${lead.id}`}>{lead.name || 'Unknown'}</Link></td>
                  <td>{lead.company || '-'}</td>
                  <td><span className={`tag ${lead.tier}`}>{lead.tier} · {lead.score}</span></td>
                  <td>{lead.replied ? 'replied' : lead.email_status || 'no draft'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
