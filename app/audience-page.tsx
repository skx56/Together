"use client";

import { ArrowRight, CalendarDays, Check, Clipboard, FileText, MessageCircle, Search, ShieldCheck, Sparkles, Users } from "lucide-react";
import { BrandMark } from "./brand-mark";

export type AudienceKey = "personal" | "small-business" | "family" | "teams-and-friends";

const audienceContent = {
  personal: {
    label: "PERSONAL",
    title: "Handle life admin without juggling five tools.",
    intro: "Keep your tasks, plans, notes, reminders, and important details in one calm place that helps you decide what matters next.",
    cards: [
      ["Daily life", "Turn loose reminders, errands, and follow-ups into a plan you can actually finish."],
      ["Personal context", "Keep notes, documents, recurring tasks, and decisions attached to the thing they belong to."],
      ["Less mental load", "See what is due, what is waiting, and what needs your attention without searching across apps."],
    ],
    workflowTitle: "Your day, with the useful context attached.",
    workflow: "Capture a thought, organize it into a task, add the source, and keep the next step visible until it is done.",
    examples: ["Renew insurance", "Book dentist appointment", "Pack for weekend trip", "Follow up on application"],
  },
  "small-business": {
    label: "SMALL BUSINESS",
    title: "Run the work without a patchwork stack.",
    intro: "Projects, task management, team messaging, meeting notes, and schedules stay connected so your business can move with less follow-up friction.",
    cards: [
      ["Projects", "Keep the brief, owners, decisions, and next actions together from kickoff to handoff."],
      ["Team coordination", "Give every update a home and make the person responsible obvious."],
      ["Client-ready handoffs", "Turn scattered meeting notes into a concise brief anyone on the team can pick up."],
    ],
    workflowTitle: "A shared operating layer for the work.",
    workflow: "Bring in the call notes, attach the source files, assign the next steps, and keep the team aligned around one current plan.",
    examples: ["Send client recap", "Review launch numbers", "Assign design feedback", "Prepare Friday demo"],
  },
  family: {
    label: "FAMILY & CARE",
    title: "Bring the moving parts of family life together.",
    intro: "Appointments, chores, school notes, care instructions, documents, routines, and handoffs stay visible to the right people.",
    cards: [
      ["Care coordination", "Keep appointment details, instructions, medication notes, and ride ownership in one shared plan."],
      ["Home routines", "Coordinate chores, pickups, groceries, reminders, and recurring responsibilities without repeated messages."],
      ["Important dates", "Make birthdays, renewals, school events, and follow-ups easy to see before they slip."],
    ],
    workflowTitle: "Everyone sees the same family picture.",
    workflow: "Capture an update from a chat or voice note, preserve the source, assign the owner, and leave a clean handoff for whoever steps in next.",
    examples: ["Clinic appointment", "School pickup", "Prescription collection", "Confirm birthday headcount"],
  },
  "teams-and-friends": {
    label: "TEAMS & FRIENDS",
    title: "Keep group plans in sync without noisy chaos.",
    intro: "Trips, clubs, shared projects, events, expenses, and conversations point back to one source of truth everyone can follow.",
    cards: [
      ["Shared plans", "Turn a group chat into a clear plan with owners, dates, decisions, and a visible next step."],
      ["Events and trips", "Keep bookings, headcounts, budgets, and logistics together instead of scattering them across threads."],
      ["Clubs and crews", "Give recurring events and shared responsibilities a lightweight home that stays easy to use."],
    ],
    workflowTitle: "From group chat to a plan everyone can follow.",
    workflow: "Bring the conversation in, surface the decisions, assign the open pieces, and let the group see what is settled and what is still waiting.",
    examples: ["Choose the venue", "Book accommodation", "Collect team availability", "Share the final itinerary"],
  },
} satisfies Record<AudienceKey, { label: string; title: string; intro: string; cards: string[][]; workflowTitle: string; workflow: string; examples: string[] }>;

const navItems: Array<{ href: string; label: string }> = [
  { href: "/personal", label: "Personal" },
  { href: "/small-business", label: "Small business" },
  { href: "/family", label: "Family" },
  { href: "/teams-and-friends", label: "Teams and friends" },
];

export default function AudiencePage({ audience }: { audience: AudienceKey }) {
  const content = audienceContent[audience];
  return (
    <main className="audience-page">
      <nav className="audience-nav">
        <a className="wordmark" href="/"><BrandMark className="wordmark-mark" size={22} />Together</a>
        <div className="audience-nav-links">{navItems.map((item) => <a className={item.href.slice(1) === audience ? "active" : ""} href={item.href} key={item.href}>{item.label}</a>)}</div>
        <div className="audience-nav-actions"><a className="quiet-button" href="/sign-in">Sign in</a><a className="nav-cta" href="/sign-up">Start a space <ArrowRight size={16}/></a></div>
      </nav>

      <section className="audience-hero">
        <div className="audience-hero-copy">
          <p className="eyebrow">{content.label}</p>
          <h1>{content.title}</h1>
          <p>{content.intro}</p>
          <div className="hero-actions"><a className="primary-button large" href="/sign-up">Start with Google <ArrowRight size={18}/></a><a className="quiet-button large-quiet" href="/sign-in">I already have an account</a></div>
          <span className="fine-print"><ShieldCheck size={14}/> Shared spaces with human-controlled AI.</span>
        </div>
        <div className="audience-hero-visual">
          <div className="audience-window">
            <div className="audience-window-top"><span>Today</span><b>Together</b><i>•••</i></div>
            <div className="audience-avatars"><i>P</i><i>M</i><i>D</i><i>+2</i></div>
            <div className="audience-task featured"><span className="task-time">10:30</span><div><b>{content.examples[0]}</b><small>Owner needed · source attached</small></div></div>
            <div className="audience-task"><span className="task-time">15:00</span><div><b>{content.examples[1]}</b><small>Next step · shared with the group</small></div></div>
            <div className="audience-task"><span className="task-time">18:00</span><div><b>{content.examples[2]}</b><small>Waiting on a reply</small></div></div>
            <div className="audience-window-footer"><span><Clipboard size={14}/> Plan</span><span><CalendarDays size={14}/> Calendar</span><span><MessageCircle size={14}/> Chat</span><span><Search size={14}/> Find</span></div>
          </div>
          <div className="audience-note"><Sparkles size={15}/><span><b>Context saved</b><small>3 details linked to this plan</small></span></div>
        </div>
      </section>

      <section className="audience-benefits">
        <div className="center-intro"><p className="eyebrow">BUILT FOR {content.label.toLowerCase()}</p><h2>One connected workspace for the things you actually need to coordinate.</h2><p>{content.intro}</p></div>
        <div className="audience-benefit-grid">{content.cards.map(([kicker, title]) => <article key={kicker}><span>{kicker}</span><h3>{title}</h3><p>Keep the useful details close to the people and decisions they affect.</p></article>)}</div>
      </section>

      <section className="audience-workflow">
        <div className="audience-workflow-copy"><p className="eyebrow">ONE CONNECTED WORKSPACE</p><h2>{content.workflowTitle}</h2><p>{content.workflow}</p><div className="story-points"><span><Check size={16}/> Every task keeps its context</span><span><Check size={16}/> Every owner is visible</span><span><Check size={16}/> Every handoff is understandable</span></div></div>
        <div className="audience-workflow-board"><div className="workflow-board-head"><span>Shared plan</span><b>Live</b></div><div className="workflow-board-grid"><div><p className="panel-kicker">Sources</p><div className="workflow-source"><FileText size={15}/><span>Chat update<small>Added 8:42 AM</small></span></div><div className="workflow-source"><FileText size={15}/><span>Meeting note<small>Added yesterday</small></span></div><div className="workflow-source"><FileText size={15}/><span>Calendar event<small>Updated today</small></span></div></div><div><p className="panel-kicker">Next up</p>{content.examples.map((example, index) => <div className={`workflow-next tone-${index}`} key={example}><span>{index + 1}</span><b>{example}</b></div>)}</div></div></div>
      </section>

      <section className="audience-capabilities"><div className="center-intro"><p className="eyebrow">WHAT COMES TOGETHER</p><h2>Everything stays close to the work, the people, and the reason behind it.</h2></div><div className="audience-capability-grid"><article><CalendarDays size={20}/><h3>Tasks and timing</h3><p>See what is due today, what is waiting, and what is coming next.</p></article><article><MessageCircle size={20}/><h3>Contextual conversation</h3><p>Keep the discussion beside the plan instead of losing it in a noisy thread.</p></article><article><Users size={20}/><h3>People and ownership</h3><p>Make responsibilities and availability clear without extra follow-up.</p></article><article><Sparkles size={20}/><h3>Human-controlled AI</h3><p>Turn messy updates into structure while people approve important changes.</p></article></div></section>

      <section className="audience-platform"><div className="center-intro"><p className="eyebrow">EVERYWHERE YOU NEED IT</p><h2>One shared source of truth across web and mobile.</h2><p>Capture quickly from your phone, then plan and review in the browser when the group needs more room.</p></div><div className="platform-grid"><article><span>WEB</span><h3>Web workspace</h3><p>Plan, review, search, and hand off from a larger screen.</p></article><article><span>MOBILE</span><h3>Quick capture</h3><p>Bring in a thought, message, or voice update from wherever you are.</p></article><article><span>SHARED</span><h3>One current plan</h3><p>Everyone sees the same owners, dates, sources, and open questions.</p></article></div></section>

      <section className="audience-cta"><div><p className="eyebrow">READY TO TRY IT?</p><h2>Bring your {audience === "personal" ? "day" : "people and moving parts"} into one calm system.</h2><p>Start a shared space, invite your people, and make the next step obvious.</p></div><a className="primary-button large" href="/sign-up">Create your space <ArrowRight size={18}/></a></section>
      <footer><a className="wordmark" href="/"><BrandMark className="wordmark-mark" size={22} />Together</a><span>Shared memory for life together.</span><span>© 2026</span></footer>
    </main>
  );
}
