'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(payload: object) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/dashboard/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) setError((await response.json().catch(() => ({}))).error || 'Request failed');
      router.refresh();
    } catch {
      setError('Network error');
    } finally {
      setBusy(false);
    }
  }
  return { run, busy, error };
}

export function ActionButton({ label, payload }: { label: string; payload: object }) {
  const { run, busy, error } = useAction();
  return (
    <>
      <button className="secondary" disabled={busy} onClick={() => run(payload)}>{busy ? 'Working…' : label}</button>
      {error && <span className="error">{error}</span>}
    </>
  );
}

type Props = { email: { id: string; kind: string; subject: string; body: string; status: string } };

export function EmailEditor({ email }: Props) {
  const { run, busy, error } = useAction();
  const [subject, setSubject] = useState(email.subject);
  const [body, setBody] = useState(email.body);
  const draft = email.status === 'draft';

  return (
    <section className="card">
      <h2>{email.kind === 'follow_up' ? 'Follow-up email' : 'First email'} <span className="tag">{email.status}</span></h2>
      <input value={subject} onChange={(e) => setSubject(e.target.value)} disabled={!draft} aria-label="Subject" />
      <div style={{ height: 8 }} />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} disabled={!draft} aria-label="Email body" />
      {draft && (
        <div className="row">
          <button disabled={busy} onClick={() => run({ action: 'send', emailId: email.id, subject, body })}>
            {busy ? 'Sending…' : 'Approve and send'}
          </button>
        </div>
      )}
      {error && <p className="error">{error}</p>}
    </section>
  );
}
