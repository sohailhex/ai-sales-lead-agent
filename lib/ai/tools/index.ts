import { tool } from 'ai';
import { z } from 'zod';
import { getLeadByConversation, saveLead } from '../../leads';
import { SERVICES } from '../../scoring';
import { searchDocuments } from '../../search';
import { draftEmail } from '../draft';

// Tool results are visible in the visitor's browser, so they never include scores or email text.
export function createTools(conversationId: string) {
  return {
    searchDocs: tool({
      description: 'Search company documents about services, pricing and terms.',
      inputSchema: z.object({ question: z.string().max(500) }),
      execute: async ({ question }) => ({ results: await searchDocuments(question) }),
    }),

    saveLead: tool({
      description: 'Save details the visitor has given about themselves. Only include what they actually said.',
      inputSchema: z.object({
        name: z.string().max(100).optional(),
        email: z.email().max(200).optional(),
        company: z.string().max(100).optional(),
        need: z.string().max(500).optional(),
        service: z.enum(SERVICES).optional(),
        budgetUsd: z.number().int().min(0).max(1_000_000).optional().describe('Monthly budget in US dollars'),
        timelineWeeks: z.number().int().min(0).max(520).optional().describe('Weeks until they want to start'),
      }),
      execute: async ({ budgetUsd, timelineWeeks, ...rest }) => {
        await saveLead(conversationId, { ...rest, budget_usd: budgetUsd, timeline_weeks: timelineWeeks });
        return { saved: true };
      },
    }),

    draftEmail: tool({
      description: 'Prepare a follow-up email for the sales team to review. Call once you have name, email and need.',
      inputSchema: z.object({}),
      execute: async () => {
        const lead = await getLeadByConversation(conversationId);
        if (!lead?.name || !lead.email || !lead.need) {
          return { prepared: false, reason: 'Save the name, email and need first.' };
        }
        await draftEmail(lead);
        return { prepared: true };
      },
    }),
  };
}
