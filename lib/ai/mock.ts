// A scripted fake AI for testing without an API key (MOCK_AI=1).
// It is NOT intelligent: it reads "key: value" details from the message and calls the tools.
import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';

type Part = { type: string; text?: string; toolName?: string };
type Message = { role: string; content: string | Part[] };

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
};

function nextStep(prompt: Message[]) {
  const lastUser = prompt.map((m) => m.role).lastIndexOf('user');
  const content = prompt[lastUser]?.content;
  const text = Array.isArray(content) ? content.map((p) => p.text ?? '').join(' ') : String(content);
  const done = prompt
    .slice(lastUser + 1)
    .flatMap((m) => (Array.isArray(m.content) ? m.content : []))
    .filter((p) => p.type === 'tool-result')
    .map((p) => p.toolName);
  const field = (key: string) => text.match(new RegExp(`${key}:\\s*([^,\\n]+)`, 'i'))?.[1].trim();

  if (field('email')) {
    if (!done.includes('saveLead')) {
      return {
        tool: 'saveLead',
        input: {
          name: field('name'),
          email: field('email'),
          company: field('company'),
          need: field('need'),
          service: field('service'),
          budgetUsd: Number(field('budget')) || undefined,
          timelineWeeks: Number(field('weeks')) || undefined,
        },
      };
    }
    if (!done.includes('draftEmail')) return { tool: 'draftEmail', input: {} };
    return { text: 'Thank you. Our team will review your details and email you soon.' };
  }
  if (!done.includes('searchDocs')) return { tool: 'searchDocs', input: { question: text } };
  return { text: '(Test mode) I searched our documents. Send "name: Sara, email: sara@example.com, company: Acme, service: seo, budget: 1000, weeks: 3" to create a lead.' };
}

export function mockModel() {
  return new MockLanguageModelV4({
    // Used by the email writer.
    doGenerate: async () => ({
      content: [
        {
          type: 'text' as const,
          text: 'Subject: Your BrightPath enquiry\n\nHi,\n\nThank you for getting in touch. Would you like to book a free 30 minute consultation?\n\nBest regards,\nBrightPath',
        },
      ],
      finishReason: { unified: 'stop' as const, raw: undefined },
      usage,
      warnings: [],
    }),
    // Used by the chat.
    doStream: async ({ prompt }) => {
      const step = nextStep(prompt as unknown as Message[]);
      const chunks =
        'tool' in step
          ? [{ type: 'tool-call' as const, toolCallId: crypto.randomUUID(), toolName: step.tool!, input: JSON.stringify(step.input) }]
          : [
              { type: 'text-start' as const, id: '1' },
              { type: 'text-delta' as const, id: '1', delta: step.text! },
              { type: 'text-end' as const, id: '1' },
            ];
      return {
        stream: simulateReadableStream({
          chunks: [
            ...chunks,
            { type: 'finish' as const, finishReason: { unified: 'tool' in step ? ('tool-calls' as const) : ('stop' as const), raw: undefined }, usage },
          ],
        }),
      };
    },
  });
}
