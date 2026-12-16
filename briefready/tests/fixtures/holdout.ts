import type { Category, Status } from "@/lib/schema";

// HOLDOUT set. Written and labelled BEFORE the heuristic was changed in this round.
// Do not tune the heuristic against these results; add new cases to tuning instead.
export interface Labelled { text: string; expect: Partial<Record<Category, Status>> }

const C: Status = "CONFIRMED";
const U: Status = "UNCLEAR";
const M: Status = "MISSING";

export const HOLDOUT: Labelled[] = [
  { text: "Hi team, we need a booking website for our salon. Price is $900 max. We will supply photos. Go live by 2026-08-01.", expect: { budget: C, timeline: C, deliverables: U, content_ownership: C } },
  { text: "Can you build something like Notion? No budget yet. Ideally in a month.", expect: { deliverables: U, budget: U, timeline: U } },
  { text: "Need a logo and favicon for our startup. Budget 150 euros. Deliver next Monday.", expect: { deliverables: U, budget: C, timeline: U } },
  { text: "Ecommerce store with 8 pages. Client will provide product photos and descriptions. Budget is 4000 GBP. Needs to be done by March 3, 2027.", expect: { deliverables: C, content_ownership: C, budget: C, timeline: C } },
  { text: "Build an internal HR tool. Should be simple and secure. Hosting on AWS. No deadline.", expect: { deliverables: U, visual_style: U, tech_stack: C, timeline: M } },
  { text: "Make me a mobile app. Features: login, chat and push notifications. Android and iOS. Budget TBD. Acceptance: we test on two phones.", expect: { deliverables: C, tech_stack: C, budget: U, acceptance_criteria: C } },
  { text: "We want a portfolio site. Designs are attached. Budget ~ $600. Timeline: 3 weeks from signing.", expect: { budget: C, timeline: U } },
  { text: "Sorry for the delay. Need the app fixed before our launch on 12/09/2026. Budget is flexible. Content is ready.", expect: { timeline: C, budget: U, deliverables: U, content_ownership: U } },
  { text: "Rebuild our website in React with a blog and a shop. Use Vercel. Deliver end of month.", expect: { tech_stack: C, timeline: U, deliverables: U } },
  { text: "Need a landing page. Budget 500 usd. Designs and copy from our marketing team. Go live asap.", expect: { budget: C, timeline: U, deliverables: U, content_ownership: C } },
  { text: "Mobile app for food delivery, like Swiggy. Must be fast. Launch in June 2026. Budget around 20k INR. Acceptance: passes app store review.", expect: { deliverables: U, visual_style: U, timeline: U, budget: C, acceptance_criteria: C } },
  { text: "Need help with our WordPress site: fix the checkout and add a contact form. Budget $300. Due Friday.", expect: { tech_stack: C, budget: C, timeline: U } },
  { text: "Quick one: can you build a dashboard for our 3 screens with charts? Budget unknown. Timeline unknown.", expect: { deliverables: C, budget: U, timeline: M } },
  { text: "We want a CRM integration with Salesforce. Budget: 10000 USD. Deadline 2026-10-10. Client will test and approve each release.", expect: { budget: C, timeline: C, tech_stack: C, acceptance_criteria: C, deliverables: U } },
];
