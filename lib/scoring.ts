// Lead scoring uses fixed rules, not the AI, so every score can be explained.
// Change these numbers to match each client's business.
export const SERVICES = ['seo', 'paid_ads', 'social_media', 'email_marketing', 'other'] as const;
export type Service = (typeof SERVICES)[number];

export type LeadFacts = {
  email?: string | null;
  company?: string | null;
  service?: string | null;
  budget_usd?: number | null;
  timeline_weeks?: number | null;
};

export type Tier = 'hot' | 'warm' | 'cold';

export function scoreLead(lead: LeadFacts): { score: number; tier: Tier; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];
  const add = (points: number, reason: string) => {
    score += points;
    reasons.push(`+${points} ${reason}`);
  };

  const budget = lead.budget_usd;
  if (budget != null) {
    if (budget >= 1500) add(40, 'budget of $1,500+ per month');
    else if (budget >= 800) add(30, 'budget of $800+ per month');
    else if (budget >= 400) add(15, 'budget covers the smallest package');
  }

  const weeks = lead.timeline_weeks;
  if (weeks != null) {
    if (weeks <= 4) add(30, 'wants to start within 4 weeks');
    else if (weeks <= 12) add(20, 'wants to start within 3 months');
    else add(5, 'start date is more than 3 months away');
  }

  if (lead.service && lead.service !== 'other') add(15, 'needs a service we offer');
  if (lead.company) add(10, 'has a company');
  if (lead.email) add(5, 'left an email address');

  const tier: Tier = score >= 70 ? 'hot' : score >= 40 ? 'warm' : 'cold';
  return { score, tier, reasons };
}
