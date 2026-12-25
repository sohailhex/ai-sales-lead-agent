import { isStepCount, streamText, type ModelMessage } from 'ai';
import { addMessage } from '../leads';
import { getModel } from './model';
import { AGENT_INSTRUCTIONS } from './prompts';
import { createTools } from './tools';

export function runAgent(conversationId: string, messages: ModelMessage[]) {
  return streamText({
    model: getModel(),
    instructions: AGENT_INSTRUCTIONS,
    messages,
    tools: createTools(conversationId),
    stopWhen: isStepCount(6), // limits how many steps (and how much cost) one message can use
    maxOutputTokens: 2000,
    onError: ({ error }) => console.error('Agent error:', error),
    onEnd: async ({ steps }) => {
      const reply = steps.map((s) => s.text).join('').trim();
      if (reply) await addMessage(conversationId, 'assistant', reply);
    },
  });
}
