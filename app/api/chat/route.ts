import { createUIMessageStreamResponse, toUIMessageStream, type ModelMessage } from 'ai';
import { z } from 'zod';
import { runAgent } from '@/lib/ai/agent';
import { addMessage, getMessages } from '@/lib/leads';
import { allowRequest } from '@/lib/rate-limit';

export const maxDuration = 60;

const bodySchema = z.object({
  id: z.string().min(8).max(100),
  messages: z
    .array(z.object({ role: z.string(), parts: z.array(z.object({ type: z.string(), text: z.string().optional() })) }))
    .min(1),
});

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  if (!allowRequest(ip)) return new Response('Too many messages. Please try again later.', { status: 429 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response('Invalid request', { status: 400 });

  // Only take the newest user message from the browser. History comes from our database,
  // so a visitor cannot fake earlier replies or tool results.
  const { id, messages } = parsed.data;
  const last = messages.at(-1)!;
  const text = last.parts.map((p) => (p.type === 'text' ? p.text ?? '' : '')).join('').trim();
  if (last.role !== 'user' || !text || text.length > 1000) {
    return new Response('Messages must be between 1 and 1000 characters.', { status: 400 });
  }

  const history = await getMessages(id);
  if (history.length >= 40) return new Response('This chat is full. Please refresh the page.', { status: 400 });
  await addMessage(id, 'user', text);

  const result = runAgent(id, [...history, { role: 'user', content: text }] as ModelMessage[]);
  result.consumeStream(); // finish and save even if the visitor closes the tab
  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
}
