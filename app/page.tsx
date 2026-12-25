import { Chat } from '@/components/chat/chat';
import { isMock } from '@/lib/ai/model';

export const dynamic = 'force-dynamic';

export default function Home() {
  return (
    <main>
      <h1>Grow your business with BrightPath</h1>
      <p className="muted">
        SEO, ads, social media and email marketing. This is a demo with a fictional company, so please do not enter
        real personal details.
      </p>
      {isMock() && <p className="tag warm">Test mode: replies are scripted, not real AI</p>}
      <Chat />
    </main>
  );
}
