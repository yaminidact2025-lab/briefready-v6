import type { Category, Status } from "@/lib/schema";

// Labels written by hand from the PDF's rules. Checked categories only.
export interface Labelled { text: string; expect: Partial<Record<Category, Status>> }

const C: Status = "CONFIRMED";
const U: Status = "UNCLEAR";
const M: Status = "MISSING";

export const LABELLED: Labelled[] = [
  { text: "Need an app like Uber. Make it pop. Need it by Friday. Budget is around 5k.", expect: { budget: C, timeline: U, deliverables: U, visual_style: U, acceptance_criteria: M, content_ownership: M, tech_stack: M } },
  { text: "Hi, can you build a 5-page website in WordPress? Budget is $2,000. Deliver on 2026-05-01. We will provide all copy and images. Acceptance criteria: client signs off on the design.", expect: { budget: C, timeline: C, deliverables: C, acceptance_criteria: C, content_ownership: C, tech_stack: C } },
  { text: "Logo for my bakery. Something clean and modern. Budget 300 USD. Need it in 2 weeks.", expect: { budget: C, timeline: U, deliverables: U, visual_style: U, acceptance_criteria: M, tech_stack: M } },
  { text: "Can you make me a landing page? I'll send the copy later. Deadline 15/06/2026. Budget ~ 800 euros.", expect: { timeline: C, deliverables: U, content_ownership: C, budget: C } },
  { text: "Need a mobile app for iOS and Android to track gym sessions. Should be fast and user-friendly. We'll discuss the budget later. Must be done by next month.", expect: { timeline: U, deliverables: U, visual_style: U, tech_stack: C, budget: U, acceptance_criteria: M } },
  { text: "Online store with checkout, product pages and a blog. Client is responsible for product photos. We host on Shopify. Launch 1 June 2026. Acceptance: we test checkout on mobile before go-live.", expect: { deliverables: C, content_ownership: C, tech_stack: C, timeline: C, acceptance_criteria: C } },
  { text: "We need a dashboard that shows sales by region. Design should be simple. Budget unknown. No deadline yet.", expect: { deliverables: U, visual_style: U, budget: U, timeline: M } },
  { text: "Please fix the bug on the login page and make the site faster. We use React and Node.js on AWS. Urgent!", expect: { deliverables: C, tech_stack: C, timeline: U } },
  { text: "Build me a WhatsApp-style chat app. Budget: 10,000 INR. Deliver by 31 March 2027. Done when the app passes QA on Android and iOS.", expect: { budget: C, timeline: C, deliverables: U, acceptance_criteria: C, tech_stack: C } },
  { text: "Hi! Quick question: can we do a simple portfolio website? Budget tbd. Timeline flexible.", expect: { deliverables: U, budget: U, timeline: U } },
  { text: "Need the new brand identity: logo, business cards and a style guide. Budget is 1.5k. Need it asap. We will supply the brand copy.", expect: { deliverables: C, budget: C, timeline: U, content_ownership: C } },
  { text: "Make a website like Airbnb but for dog walkers. Mobile-first and responsive. Client will not provide content.", expect: { deliverables: U, content_ownership: U, visual_style: U } },
  { text: "Redesign our 12 screens in Figma. We want it to look premium. Launch in Q3 2026.", expect: { deliverables: C, visual_style: U, tech_stack: C, timeline: U } },
  { text: "Need a chatbot for our clinic website. Budget up to 3000 USD. Deliver within 3 weeks. Client provides FAQ content.", expect: { deliverables: C, budget: C, timeline: U, content_ownership: C } },
  { text: "Need a SaaS dashboard for HR teams. Must be scalable and secure. Hosting on Vercel. Acceptance tests must pass before launch.", expect: { deliverables: U, visual_style: U, tech_stack: C, acceptance_criteria: C } },
  { text: "Website needed for our bakery. Budget TBD. Need it soon, no rush. Content will come from the owner.", expect: { budget: U, timeline: U, content_ownership: C, deliverables: U } },
  { text: "Chrome extension to save articles. Budget: 500 dollars. Ship by 2026-07-15. Designs in Figma are attached. Hosting not decided.", expect: { deliverables: U, budget: C, timeline: C } },
  { text: "I need an e-commerce site with 20 pages. Should look modern. Budget around 8k. We'll finish by end of quarter. Acceptance = client approves each page.", expect: { deliverables: C, visual_style: U, budget: C, timeline: U, acceptance_criteria: C } },
  { text: "Need a small tool that converts CSV to Excel. Runs in the browser, no login. Budget $0-$200. Deadline: none.", expect: { budget: C, timeline: M } },
  { text: "Build a 10 screen mobile app in React Native. Launch on Google Play and App Store. Content: we provide. Budget 12000 GBP. Deliver 2026-09-30. Accepted when client signs off the QA report.", expect: { deliverables: C, tech_stack: C, budget: C, timeline: C, acceptance_criteria: C, content_ownership: C } },
];
