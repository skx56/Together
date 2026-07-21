"use client";

import { ClerkLoading, SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  BarChart3,
  Check,
  ChevronRight,
  CircleCheck,
  Clipboard,
  Command,
  FileText,
  Heart,
  Menu,
  MessageCircle,
  Send,
  Plus,
  RotateCw,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BrandMark } from "./brand-mark";
import WorkspaceApp from "./workspace";

type View = "plan" | "today" | "calendar" | "chat" | "sources" | "handoff" | "insights" | "continuity" | "settings";
type AnalyzeState = "idle" | "listening" | "sorting" | "checking" | "ready";
type EvidenceKey = "appointment" | "plumber" | "prescription" | "insurance";
type Source = { kind: string; title: string; detail: string; time: string; tone: string; author: string };
type Activity = { actor: string; label: string; time: string };
type SpaceDetails = { name: string; description: string };
type SpaceMember = { id: string; name: string; initials: string; role: string };
type CalendarEvent = { id: string; day: string; time: string; title: string; detail: string; tone: "sage" | "amber" | "blue" };
type ChatMessage = { id: string; author: string; initials: string; text: string; time: string; tone: "sage" | "blue" | "amber" };

const initialSources: Source[] = [
  {
    kind: "Family chat",
    title: "The family group chat",
    detail: "Tue appointment? I thought it was Wednesday. Also plumber is coming Tuesday afternoon.",
    time: "Added 8:42 AM",
    tone: "sage",
    author: "Priya",
  },
  {
    kind: "Clinic instructions",
    title: "Appointment details",
    detail: "Please bring Mom's insurance card. Appointment: Tuesday, 10:30 AM.",
    time: "Added yesterday",
    tone: "amber",
    author: "Clinic",
  },
  {
    kind: "Voice transcript",
    title: "Rohan's message",
    detail: "I can pick up the prescription, but I need to know what time works.",
    time: "Added yesterday",
    tone: "blue",
    author: "Rohan",
  },
];

const initialActivities: Activity[] = [
  { actor: "P", label: "Priya created the shared plan", time: "Today" },
  { actor: "R", label: "Rohan added a voice transcript", time: "Yesterday" },
  { actor: "C", label: "Clinic instructions were attached", time: "Yesterday" },
];

const initialEvents: CalendarEvent[] = [
  { id: "clinic", day: "Tue 14 Oct", time: "10:30 AM", title: "Mom's clinic appointment", detail: "Bring insurance card · Priya", tone: "sage" },
  { id: "demo", day: "Tue 14 Oct", time: "3:00 PM", title: "Client demo", detail: "Launch Crew · Maya + Dev", tone: "blue" },
  { id: "dinner", day: "Tue 14 Oct", time: "6:00 PM", title: "Birthday dinner", detail: "Waiting on Sam and Noor", tone: "amber" },
  { id: "school", day: "Wed 15 Oct", time: "8:00 AM", title: "School pickup", detail: "Rohan owns ride", tone: "sage" },
];

const initialMessages: ChatMessage[] = [
  { id: "m1", author: "Priya", initials: "P", text: "Clinic confirmed Tuesday at 10:30. I can bring the insurance card.", time: "9:14 AM", tone: "sage" },
  { id: "m2", author: "Rohan", initials: "R", text: "I can pick up the prescription — what time should I go?", time: "9:22 AM", tone: "blue" },
  { id: "m3", author: "Maya", initials: "M", text: "I added the demo notes. Dev, can you send the recap after the call?", time: "9:37 AM", tone: "amber" },
];

const initialMembers: SpaceMember[] = [
  { id: "priya", name: "Priya", initials: "P", role: "Owner" },
  { id: "rohan", name: "Rohan", initials: "R", role: "Member" },
  { id: "maya", name: "Maya", initials: "M", role: "Member" },
];

const evidenceMap: Record<EvidenceKey, { title: string; summary: string; sources: number[] }> = {
  appointment: {
    title: "Appointment is Tuesday at 10:30",
    summary: "The clinic source is the strongest evidence. The family chat created a conflict because one person remembered Wednesday.",
    sources: [1, 0],
  },
  plumber: {
    title: "Plumber arrival needs a time",
    summary: "The family chat only says Tuesday afternoon. There is no owner or exact arrival window yet.",
    sources: [0],
  },
  prescription: {
    title: "Prescription pickup needs a timing decision",
    summary: "Rohan volunteered, but he is blocked until the group gives him a pickup time.",
    sources: [2],
  },
  insurance: {
    title: "Insurance card should go in Mom's bag",
    summary: "The clinic instructions explicitly ask for the insurance card, so Together turned it into a ready task.",
    sources: [1],
  },
};

const storageKey = "together-demo-state-v2";
const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
const defaultSpace: SpaceDetails = {
  name: "Mom's Week",
  description: "Shared logistics for appointments, errands, and the week around them.",
};

export default function Home() {
  const [started, setStarted] = useState(false);
  const [menu, setMenu] = useState(false);
  const startPreview = () => setStarted(true);

  return (
    <main className="site-shell">
      {clerkConfigured ? (
        <>
          <SignedIn>
            <WorkspaceApp />
          </SignedIn>
          <SignedOut>
            <nav className="landing-nav">
              <a className="wordmark" href="#top"><BrandMark className="wordmark-mark" size={22} />Together</a>
              <div className="nav-links"><a href="/personal">Personal</a><a href="/small-business">Small business</a><a href="/family">Family</a><a href="/teams-and-friends">Teams and friends</a></div>
              <div className="auth-nav-actions"><a className="quiet-button" href="/sign-in">Sign in</a><a className="nav-cta" href="/sign-up">Start a space <ArrowRight size={16} /></a></div>
              <button className="menu-button" onClick={() => setMenu(!menu)} aria-label="Open menu"><Menu size={20}/></button>
            </nav>
            {menu && <div className="mobile-menu"><a href="/personal">Personal</a><a href="/small-business">Small business</a><a href="/family">Family</a><a href="/teams-and-friends">Teams and friends</a></div>}
            <ClerkLoading><LandingContent onStart={startPreview} authEnabled /></ClerkLoading>
            <LandingContent onStart={startPreview} authEnabled />
            <footer><a className="wordmark" href="#top"><BrandMark className="wordmark-mark" size={22} />Together</a><span>Shared memory for life together.</span><span>© 2026</span></footer>
          </SignedOut>
        </>
      ) : (
        <>
          <nav className="landing-nav">
            <a className="wordmark" href="#top"><BrandMark className="wordmark-mark" size={22} />Together</a>
            <div className="nav-links"><a href="/personal">Personal</a><a href="/small-business">Small business</a><a href="/family">Family</a><a href="/teams-and-friends">Teams and friends</a></div>
            <button className="nav-cta" onClick={startPreview}>Start a space <ArrowRight size={16} /></button>
            <button className="menu-button" onClick={() => setMenu(!menu)} aria-label="Open menu"><Menu size={20}/></button>
          </nav>
          {menu && <div className="mobile-menu"><a href="/personal">Personal</a><a href="/small-business">Small business</a><a href="/family">Family</a><a href="/teams-and-friends">Teams and friends</a></div>}
          {!started ? (
            <>
              <LandingContent onStart={startPreview} authEnabled={false} />
              <footer><a className="wordmark" href="#top"><BrandMark className="wordmark-mark" size={22} />Together</a><span>Shared memory for life together.</span><span>© 2026</span></footer>
            </>
          ) : (
            <DemoApp demoMode onBack={() => setStarted(false)} />
          )}
        </>
      )}
    </main>
  );
}

function LandingContent({ onStart, authEnabled }: { onStart: () => void; authEnabled: boolean }) {
  const [reviewApproved, setReviewApproved] = useState(false);
  return (
    <>
      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot"/>Shared context for real groups</p>
          <h1>One living plan for family, friends, and teams.</h1>
          <p className="hero-sub">Together turns scattered chats, notes, screenshots, and voice updates into a shared workspace with tasks, decisions, sources, and handoffs everyone can trust.</p>
          <div className="hero-actions">
            {authEnabled ? (
              <>
                <a className="primary-button large" href="/sign-up">Start with Google <ArrowRight size={18}/></a>
                <a className="quiet-button large-quiet" href="/sign-in">I already have an account</a>
              </>
            ) : <button className="primary-button large" onClick={onStart}>Preview sample space <ArrowRight size={18}/></button>}
          </div>
          <div className="audience-pills" aria-label="Groups Together supports">
            <span><Users size={15}/> Family</span>
            <span><Heart size={15}/> Friends</span>
            <span><Command size={15}/> Work groups</span>
            <span><Sparkles size={15}/> Clubs</span>
          </div>
          <p className="fine-print"><ShieldCheck size={14}/> {authEnabled ? "Google and email auth powered by Clerk." : "Local preview mode. Add Clerk keys for real auth."}</p>
        </div>
        <div className="hero-scene product-preview app-showcase" aria-label="Together product preview">
          <div className="showcase-desktop">
            <aside className="showcase-rail">
              <div className="rail-plus">+</div>
              <span className="rail-item active"><Clipboard size={17}/>Home</span>
              <span className="rail-item"><CalendarDays size={17}/>Calendar</span>
              <span className="rail-item"><Users size={17}/>Chat</span>
              <span className="rail-item"><Search size={17}/>AI/Search</span>
              <span className="rail-item"><Sparkles size={17}/>Insights</span>
            </aside>
            <section className="showcase-list">
              <div className="showcase-status"><span>16:56</span><b>Tue 19 May</b></div>
              <div className="showcase-title">
                <strong>Together</strong>
                <div className="avatar-strip"><i>P</i><i>M</i><i>D</i><i>+2</i></div>
              </div>
              <div className="day-block">
                <p>Today</p>
                <div className="rich-task">
                  <div><span className="tag family">Family</span><span className="tag health">Healthcare</span></div>
                  <h4>Clinic check up</h4>
                  <small>Priya owns ride · Tue 10:30 · insurance card attached</small>
                  <b>10:30</b>
                </div>
              </div>
              <div className="day-block">
                <p>Tomorrow</p>
                <div className="rich-task active">
                  <div><span className="tag work">Launch</span><span className="tag waiting">Owner needed</span></div>
                  <h4>Client recap after demo</h4>
                  <small>2 source notes · decision needed before 4 PM</small>
                  <b>15:00</b>
                </div>
                <div className="rich-task">
                  <div><span className="tag friends">Friends</span><span className="tag expense">Dinner</span></div>
                  <h4>Confirm birthday headcount</h4>
                  <small>Waiting on Sam and Noor</small>
                  <b>18:00</b>
                </div>
              </div>
            </section>
            <section className="showcase-notes">
              <div className="notes-toolbar"><span>Aa</span><span>☑</span><span>B</span><span>@</span><span>📎</span></div>
              <p className="panel-kicker">Notes for client recap</p>
              <div className="attachment-grid"><span>Launch brief</span><span>Call transcript</span></div>
              <h4>Open questions</h4>
              <ul>
                <li>Does Maya have the final numbers?</li>
                <li>Should Dev send the customer-facing recap?</li>
                <li>Attach recording before handoff.</li>
              </ul>
              <div className="mention-card"><i>M</i><span><b>Maya</b><small>@maya · source owner</small></span></div>
              <div className="mention-card second"><i>D</i><span><b>Dev</b><small>@dev · suggested owner</small></span></div>
            </section>
          </div>
          <div className="showcase-phone">
            <div className="phone-bezel"/>
            <div className="phone-head">
              <span>17:15</span>
              <b>Task: client recap</b>
              <em>•••</em>
            </div>
            <div className="phone-tags"><span>Today</span><span>Work</span><span>Decision</span></div>
            <div className="phone-assigned"><i>D</i><span>Assigned to Dev</span></div>
            <div className="chat-thread">
              <div className="agent-msg"><b>Together</b><span>Flagged owner conflict from Slack and notes.</span></div>
              <div className="agent-msg"><b>Together</b><span>Drafted a handoff with 2 source links.</span></div>
              <div className="person-msg">I can send it after Maya adds final numbers.</div>
              <div className="reply-msg">Great — assigning Dev and waiting on Maya.</div>
            </div>
            <div className="phone-input"><span/>Message or approve</div>
          </div>
        </div>
      </section>
      <section className="trust-row" id="trust">
        <span>For the work that happens between messages</span>
        <div><span><Users size={16}/> Families</span><span><Heart size={16}/> Friends</span><span><Command size={16}/> Work groups</span><span><Sparkles size={16}/> Clubs</span></div>
      </section>
      <section className="audience-section" id="audiences">
        <div className="center-intro">
          <p className="eyebrow">Who it's for</p>
          <h2>The same product, shaped for every group that carries context.</h2>
          <p>Whether it is your family, friend circle, project team, care group, club, or household, Together gives everyone one calm place instead of a pile of disconnected apps.</p>
        </div>
        <div className="audience-grid">
          <article><span>Personal</span><h3>Handle life admin without juggling five tools</h3><p>Keep errands, appointments, follow-ups, reminders, and private notes connected to the people they affect.</p></article>
          <article><span>Family & care</span><h3>Bring the moving parts of family life together</h3><p>Appointments, chores, school notes, medicine instructions, documents, and handoffs stay visible to the right people.</p></article>
          <article><span>Work groups</span><h3>Run small-team coordination without a patchwork stack</h3><p>Decisions, source material, owners, meeting notes, and next actions live beside the conversations that created them.</p></article>
          <article><span>Friends & clubs</span><h3>Keep shared plans in sync without noisy chaos</h3><p>Trips, events, birthdays, expenses, playlists, and responsibilities all point back to the same shared truth.</p></article>
        </div>
      </section>
      <section className="workspace-story" id="workspace">
        <div className="story-copy">
          <p className="eyebrow">One connected workspace</p>
          <h2>Stop scattering your group across separate tools.</h2>
          <p>Tasks, notes, messages, schedules, decisions, and handoff briefs stay connected. You can zoom into today or step back and see the whole group plan.</p>
          <div className="story-points">
            <span><CircleCheck size={16}/> Every task has context</span>
            <span><CircleCheck size={16}/> Every decision keeps sources</span>
            <span><CircleCheck size={16}/> Every handoff has a summary</span>
          </div>
        </div>
        <div className="device-cluster pro-device workspace-composite" aria-label="Together workspace across desktop and phone">
          <div className="workspace-window">
            <div className="window-rail">
              <b>+</b>
              <span className="selected"><Clipboard size={15}/>Plan</span>
              <span><CalendarDays size={15}/>Calendar</span>
              <span><FileText size={15}/>Sources</span>
              <span><Share2 size={15}/>Handoff</span>
            </div>
            <div className="window-main">
              <div className="window-header">
                <div><strong>Family + Launch week</strong><small>12 details captured · 3 decisions open</small></div>
                <div className="avatar-strip"><i>P</i><i>M</i><i>D</i><i>+2</i></div>
              </div>
              <div className="workspace-columns">
                <section>
                  <p className="panel-kicker">Today</p>
                  <div className="rich-task compact"><div><span className="tag health">Healthcare</span></div><h4>Clinic visit</h4><small>Priya drives · insurance card attached</small><b>10:30</b></div>
                  <div className="rich-task active compact"><div><span className="tag work">Launch</span><span className="tag waiting">Decision</span></div><h4>Client recap</h4><small>Choose owner before 4 PM</small><b>15:00</b></div>
                </section>
                <section>
                  <p className="panel-kicker">Context saved</p>
                  <div className="source-chip"><b>WhatsApp</b><span>Appointment thread and conflicting date</span></div>
                  <div className="source-chip"><b>Transcript</b><span>Launch call notes and owner discussion</span></div>
                  <div className="source-chip"><b>Calendar</b><span>Friday demo moved to 3 PM</span></div>
                </section>
                <section>
                  <p className="panel-kicker">Handoff brief</p>
                  <div className="brief-card"><strong>Anyone joining late can see:</strong><span>3 decisions</span><span>5 tasks</span><span>6 source links</span></div>
                </section>
              </div>
            </div>
          </div>
          <div className="workspace-phone">
            <div className="phone-bezel"/>
            <strong>Quick capture</strong>
            <div className="phone-message">“Noor can bring dessert. Ask Sam about allergies.”</div>
            <div className="phone-result">Added to Dinner plan</div>
            <div className="mini-task-list"><span>Task · Ask Sam</span><span>Owner · You</span><span>Source · Voice note</span></div>
          </div>
        </div>
      </section>
      <section className="story-band ai-band">
        <div className="ai-review-board">
          <div className="ai-board-header"><Sparkles size={18}/><strong>Together AI review</strong><span>Human approval required</span></div>
          <div className="ai-review-grid">
            <div className="ai-source-card"><span>Raw input</span><p>“Move Friday demo to 3 and ask Dev to send recap after Maya adds notes.”</p></div>
            <div className="ai-arrow">→</div>
            <div className="ai-output-stack">
              <div className="ai-card"><span>Captured</span><p>Friday demo moved to 3 PM</p></div>
              <div className="ai-card warning"><span>Needs human</span><p>Confirm owner for client recap</p></div>
              <div className="ai-card done"><span>Drafted</span><p>Handoff brief with two source links</p></div>
            </div>
          </div>
          <div className="approval-row"><button type="button" onClick={() => setReviewApproved(true)} disabled={reviewApproved}>{reviewApproved ? <><Check size={15}/> Updates approved</> : "Approve updates"}</button><small>{reviewApproved ? "The group confirmed the captured updates." : "Nothing changes until your group confirms."}</small></div>
        </div>
        <div className="story-copy">
          <p className="eyebrow">Human-controlled AI</p>
          <h2>Let AI organize the busy steps without taking over.</h2>
          <p>Together can read messy context, extract useful details, surface conflicts, and draft handoffs — but the group still confirms decisions before anything important changes.</p>
          <div className="story-points">
            <span><ShieldCheck size={16}/> Clear evidence links</span>
            <span><ShieldCheck size={16}/> Human approval for decisions</span>
            <span><ShieldCheck size={16}/> Built for private shared spaces</span>
          </div>
        </div>
      </section>
      <section className="product-tour" id="product-tour">
        <div className="center-intro">
          <p className="eyebrow">Product tour</p>
          <h2>Clear tools customers instantly understand.</h2>
          <p>Together is not just a pretty shared note. It gives groups the missing operating pieces: timed tasks, contextual chat, source-backed notes, AI capture, calendar planning, and fast search.</p>
        </div>
        <div className="tour-grid">
          <article className="tour-card wide">
            <div className="tour-copy">
              <span>Smart shared task lists</span>
              <h3>Everything important is grouped by when it needs attention.</h3>
              <p>Today, tomorrow, next week, and “waiting on someone” views make the plan easy to scan. Owners, tags, sources, and due times stay visible without opening five apps.</p>
            </div>
            <div className="tour-screen task-screen">
              <div className="screen-top"><b>Today</b><small>Launch Crew</small></div>
              <div className="task-row urgent"><b>3:00 PM</b><span>Send client recap</span><small>Dev · Work · 2 sources</small></div>
              <div className="task-row"><b>6:00 PM</b><span>Confirm dinner count</span><small>Noor · Friends · waiting</small></div>
              <div className="task-row calm"><b>Tue</b><span>Clinic visit</span><small>Priya · Family · PDF saved</small></div>
            </div>
          </article>
          <article className="tour-card">
            <div className="tour-copy">
              <span>Natural AI capture</span>
              <h3>Say it messy. Together turns it into structure.</h3>
              <p>Drop in a voice note, pasted chat, or rough thought. Together extracts the date, owner, category, source, and unresolved questions.</p>
            </div>
            <div className="tour-screen capture-screen">
              <div className="voice-pill">Voice note · 0:18</div>
              <p>“Move demo to Friday at 3 and ask Maya for final notes.”</p>
              <div className="capture-result">Task created · Owner suggested · Conflict flagged</div>
            </div>
          </article>
          <article className="tour-card">
            <div className="tour-copy">
              <span>Calendar built into the work</span>
              <h3>See the week without separating it from the plan.</h3>
              <p>Daily and weekly views keep appointments, deadlines, group availability, and shared commitments attached to the original context.</p>
            </div>
            <div className="tour-screen calendar-screen">
              <div className="week-row"><b>Mon</b><span/></div>
              <div className="week-row active"><b>Tue</b><span>Clinic · 10:30</span></div>
              <div className="week-row"><b>Fri</b><span>Demo · 3:00</span></div>
              <div className="week-row"><b>Sun</b><span>Dinner · 6:00</span></div>
            </div>
          </article>
          <article className="tour-card">
            <div className="tour-copy">
              <span>Contextual chat</span>
              <h3>Talk where the decision lives.</h3>
              <p>Each task or decision can hold its own thread so updates, questions, and final calls do not disappear into a general group chat.</p>
            </div>
            <div className="tour-screen chat-screen">
              <div className="bubble left">Can Dev send the recap?</div>
              <div className="bubble right">Yes, once Maya adds notes.</div>
              <div className="bubble system">Together linked this to “Client recap”.</div>
            </div>
          </article>
          <article className="tour-card">
            <div className="tour-copy">
              <span>Rich notes and attachments</span>
              <h3>Lists, documents, links, and source notes stay useful.</h3>
              <p>Use notes for meeting agendas, groceries, care instructions, trip plans, and handoff briefs — with the related tasks beside them.</p>
            </div>
            <div className="tour-screen note-screen">
              <div className="note-toolbar"><i>Aa</i><i>✓</i><i>@</i><i>📎</i></div>
              <p>Insurance card attached</p>
              <p>Questions for doctor</p>
              <p>@Rohan picks up prescription</p>
            </div>
          </article>
          <article className="tour-card wide">
            <div className="tour-copy">
              <span>Insights, search, and tags</span>
              <h3>Find anything and see what is slipping.</h3>
              <p>Search across spaces, people, notes, tasks, and source material. Tags and simple insights show which areas are overloaded or missing owners.</p>
            </div>
            <div className="tour-screen insight-screen">
              <div className="search-bar"><Search size={14}/> Search “insurance card”</div>
              <div className="insight-bars"><span/><span/><span/><span/></div>
              <div className="tag-row"><em>Family</em><em>Work</em><em>Waiting</em><em>Important</em></div>
            </div>
          </article>
        </div>
      </section>
      <section className="onboarding-section">
        <div className="onboarding-card">
          <p className="eyebrow">Get started fast</p>
          <h2>A gentle start with ready-made spaces.</h2>
          <p>New users can begin from sample spaces for family care, friend trips, household chores, launch projects, club planning, or a blank workspace.</p>
          <div className="template-row">
            <span>Family care</span>
            <span>Friend trip</span>
            <span>Launch project</span>
            <span>Household</span>
            <span>Club event</span>
          </div>
        </div>
      </section>
      <section className="how-section" id="how">
        <div className="section-intro"><p className="eyebrow">From scattered to shared</p><h2>A proper operating system for group context.</h2></div>
        <div className="feature-grid">
          <div><span className="feature-number">01</span><h3>Bring the context</h3><p>Paste a chat, add a note, or upload a transcript. Your group keeps the useful parts close.</p></div>
          <div><span className="feature-number">02</span><h3>Find the thread</h3><p>Together sorts dates, owners, decisions, open questions, and details that need a human call.</p></div>
          <div><span className="feature-number">03</span><h3>Pass it on</h3><p>A clear plan and handoff brief mean anyone can step in without asking, "What did I miss?"</p></div>
        </div>
      </section>
      <section className="comes-together">
        <div className="center-intro">
          <p className="eyebrow">What comes together</p>
          <h2>More than a task app: one evolving memory layer.</h2>
        </div>
        <div className="capability-grid">
          <article><div className="mini-visual notes-visual pro-mini"><div className="note-toolbar"><span>Aa</span><span>✓</span><span>@</span></div><p>@Maya brings the deck</p><p>@Dev sends recap after notes</p><small>Linked to launch call transcript</small></div><h3>Notes that keep their source</h3><p>Capture ideas, lists, screenshots, and meeting notes without losing who said what or why it matters.</p></article>
          <article><div className="mini-visual roles-visual pro-mini"><div className="role-row"><b>P</b><span>Priya</span><small>Ride owner</small></div><div className="role-row"><b>D</b><span>Dev</span><small>Recap owner</small></div><div className="role-row"><b>M</b><span>Maya</span><small>Source owner</small></div></div><h3>People, roles, and responsibilities</h3><p>Make owners visible across families, friend groups, care teams, and work crews.</p></article>
          <article><div className="mini-visual dates-visual pro-mini"><div className="calendar-card"><strong>28</strong><span>May 2026</span></div><div className="date-row">Birthday reminder</div><div className="date-row">Renewal follow-up</div></div><h3>Dates that do not slip</h3><p>Birthdays, deadlines, appointments, and special dates live with the relevant plan.</p></article>
          <article><div className="mini-visual integration-visual pro-mini"><div className="integration-orbit"><span>Mail</span><span>Calendar</span><span>Docs</span><span>Chat</span><b>+</b></div><small>Imported without losing the thread</small></div><h3>Integrations without more chaos</h3><p>Bring the outside tools into one memory layer while Together stays the source of truth.</p></article>
        </div>
      </section>
      <section className="platform-section">
        <div className="center-intro">
          <p className="eyebrow">Everywhere you need it</p>
          <h2>One product experience across phone, tablet, and web.</h2>
          <p>The same shared memory follows your people from quick mobile capture to deeper planning on desktop.</p>
        </div>
        <div className="platform-grid">
          <article><span>iOS</span><h3>iPhone & iPad</h3><p>Capture updates, review today, and respond to group decisions from the device already in your hand.</p></article>
          <article><span>Android</span><h3>Android</h3><p>Keep the same connected workflow for reminders, shared plans, sources, and lightweight collaboration.</p></article>
          <article><span>Web</span><h3>Web app</h3><p>Open Together in the browser for larger workspace planning, reviewing, and organizing.</p></article>
        </div>
      </section>
      <section className="final-cta">
        <div>
          <p className="eyebrow">Ready to try it?</p>
          <h2>Bring your plans, people, and moving parts into one calm system.</h2>
          <p>Start a shared space, invite your people, and let Together turn scattered context into something everyone can act on.</p>
        </div>
        <div className="hero-actions">
          {authEnabled ? (
            <>
              <a className="primary-button large" href="/sign-up">Start with Google <ArrowRight size={18}/></a>
              <a className="quiet-button large-quiet" href="/sign-in">Sign in</a>
            </>
          ) : <button className="primary-button large" onClick={onStart}>Preview sample space <ArrowRight size={18}/></button>}
        </div>
      </section>
    </>
  );
}

function CreateSpaceView({ onCreate }: { onCreate: (details: SpaceDetails, token: string) => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const create = () => {
    if (!name.trim()) { setError("Give your space a name first."); return; }
    const token = `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Math.random().toString(36).slice(2, 7)}`;
    onCreate({ name: name.trim(), description: description.trim() || "A shared place for the people, plans, and details that matter here." }, token);
  };
  return <main className="create-space-shell"><div className="create-space-card"><a className="wordmark" href="/"><BrandMark className="wordmark-mark" size={22} />Together</a><div className="create-space-copy"><p className="eyebrow">YOUR FIRST SPACE</p><h1>Start with a place that belongs to your group.</h1><p>Name the space, describe what it is for, then invite the people who should be part of it.</p></div><div className="create-space-form"><label>Space name<input autoFocus value={name} onChange={e => { setName(e.target.value); setError(""); }} placeholder="e.g. Product launch, Flatmates, Family care" /></label><label>Description <span>Optional</span><textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} placeholder="What will this space help everyone coordinate?" /></label>{error && <p className="form-error">{error}</p>}<button className="primary-button large" onClick={create}>Create space <ArrowRight size={18}/></button></div><div className="create-space-note"><Users size={17}/><span>After creating it, you’ll get a private invite link to share with your people.</span></div></div></main>;
}

function DemoApp({ onBack, demoMode }: { onBack: () => void; demoMode: boolean }) {
  const [view, setView] = useState<View>("plan");
  const [done, setDone] = useState<string[]>([]);
  const [resolved, setResolved] = useState(false);
  const [sources, setSources] = useState<Source[]>(demoMode ? initialSources : []);
  const [activities, setActivities] = useState<Activity[]>(demoMode ? initialActivities : []);
  const [backup, setBackup] = useState(false);
  const [space, setSpace] = useState<SpaceDetails>(demoMode ? defaultSpace : { name: "", description: "" });
  const [spaceCreated, setSpaceCreated] = useState(demoMode);
  const [members, setMembers] = useState<SpaceMember[]>(demoMode ? initialMembers : [{ id: "me", name: "You", initials: "Y", role: "Owner" }]);
  const [inviteToken, setInviteToken] = useState(demoMode ? "moms-week-72q" : "");
  const [events, setEvents] = useState<CalendarEvent[]>(demoMode ? initialEvents : []);
  const [messages, setMessages] = useState<ChatMessage[]>(demoMode ? initialMessages : []);
  const [drawer, setDrawer] = useState<EvidenceKey | null>(null);
  const [palette, setPalette] = useState(false);
  const [analyzeState, setAnalyzeState] = useState<AnalyzeState>("ready");
  const unresolvedCount = demoMode && !resolved ? 1 : 0;

  useEffect(() => {
    const saved = localStorage.getItem(demoMode ? storageKey : "together-user-state-v1");
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved) as {
        done?: string[];
        resolved?: boolean;
        sources?: Source[];
        activities?: Activity[];
        backup?: boolean;
        space?: SpaceDetails;
        events?: CalendarEvent[];
        messages?: ChatMessage[];
        spaceCreated?: boolean;
        members?: SpaceMember[];
        inviteToken?: string;
      };
      if (parsed.done) setDone(parsed.done);
      if (typeof parsed.resolved === "boolean") setResolved(parsed.resolved);
      if (parsed.sources) setSources(parsed.sources);
      if (parsed.activities) setActivities(parsed.activities);
      if (typeof parsed.backup === "boolean") setBackup(parsed.backup);
      if (parsed.space) setSpace(parsed.space);
      if (parsed.events) setEvents(parsed.events);
      if (parsed.messages) setMessages(parsed.messages);
      if (typeof parsed.spaceCreated === "boolean") setSpaceCreated(parsed.spaceCreated);
      if (parsed.members) setMembers(parsed.members);
      if (parsed.inviteToken) setInviteToken(parsed.inviteToken);
    } catch {
      localStorage.removeItem(demoMode ? storageKey : "together-user-state-v1");
    }
  }, [demoMode]);

  useEffect(() => {
    localStorage.setItem(demoMode ? storageKey : "together-user-state-v1", JSON.stringify({ done, resolved, sources, activities, backup, space, events, messages, spaceCreated, members, inviteToken }));
  }, [demoMode, done, resolved, sources, activities, backup, space, events, messages, spaceCreated, members, inviteToken]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPalette(true);
      }
      if (event.key === "Escape") {
        setPalette(false);
        setDrawer(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const addActivity = (label: string, actor = "P") => {
    setActivities([{ actor, label, time: "Just now" }, ...activities].slice(0, 5));
  };

  const runAnalyze = () => {
    setAnalyzeState("listening");
    window.setTimeout(() => setAnalyzeState("sorting"), 520);
    window.setTimeout(() => setAnalyzeState("checking"), 1180);
    window.setTimeout(() => {
      setAnalyzeState("ready");
      addActivity("Plan refreshed from current sources");
    }, 1880);
  };

  const navItems: { view: View; label: string; icon: React.ReactNode }[] = [
    { view: "plan", label: "Shared plan", icon: <Command size={17}/> },
    { view: "calendar", label: "Calendar", icon: <CalendarDays size={17}/> },
    { view: "chat", label: "Chat", icon: <MessageCircle size={17}/> },
    { view: "sources", label: "Context", icon: <FileText size={17}/> },
    { view: "settings", label: "Settings", icon: <Settings size={17}/> },
  ];

  if (!demoMode && !spaceCreated) {
    return <CreateSpaceView onCreate={(details, token) => { setSpace(details); setInviteToken(token); setSpaceCreated(true); setMembers([{ id: "me", name: "You", initials: "Y", role: "Owner" }]); }} />;
  }

  return (
    <section className="app-frame">
      <aside className="app-sidebar">
        <div>
          <a className="wordmark" href="#top" onClick={(event) => { event.preventDefault(); setView("plan"); onBack(); }}><BrandMark className="wordmark-mark" size={22} />Together</a>
          <p className="sidebar-label">Your spaces</p>
          <button className="space-switcher" onClick={() => setView("settings")}>
            <span className="space-avatar">M</span>
            <span><strong>{space.name}</strong><small>{members.length} {members.length === 1 ? "person" : "people"} · {unresolvedCount} open decision</small></span>
            <ChevronRight size={16}/>
          </button>
          <p className="sidebar-label">Workspace</p>
          {navItems.map(item => (
            <button key={item.view} className={view === item.view ? "side-link active" : "side-link"} onClick={() => setView(item.view)}>
              {item.icon}{item.label}{item.view === "sources" && <span className="side-count">{sources.length}</span>}
            </button>
          ))}
        </div>
        <div className="sidebar-bottom">
          {clerkConfigured ? <UserButton afterSignOutUrl="/" /> : <div className="user-avatar">P</div>}
          <span>{clerkConfigured ? "Account" : "Priya"}</span>
          <button className="icon-button" onClick={() => setPalette(true)} aria-label="Open command palette"><Command size={17}/></button>
        </div>
      </aside>
      <div className="app-content">
        <header className="app-header">
          <div>
            <p className="breadcrumb">{space.name} <span>/</span> {viewLabel(view)}</p>
            <h1>{headlineFor(view, demoMode)}</h1>
          </div>
          <div className="header-actions">
            <button className="quiet-button palette-button" onClick={() => setPalette(true)}><Search size={15}/> Cmd K</button>
            {demoMode && <button className="quiet-button" onClick={() => setView("handoff")}>Handoff brief <ArrowRight size={15}/></button>}
            <div className="avatar-stack">{demoMode ? <><span className="avatar sage-avatar">P</span><span className="avatar blue-avatar">R</span><span className="avatar add-avatar">+</span></> : <span className="avatar add-avatar">+</span>}</div>
            {clerkConfigured && <UserButton afterSignOutUrl="/" />}
          </div>
        </header>
        {view === "sources" ? (
          <SourcesView sources={sources} setSources={setSources} author={demoMode ? "Priya" : "You"} addActivity={addActivity}/>
        ) : view === "calendar" ? (
          <CalendarView events={events} setEvents={setEvents} addActivity={addActivity}/>
        ) : view === "chat" ? (
          <ChatView messages={messages} setMessages={setMessages} members={members} spaceName={space.name} addActivity={addActivity}/>
        ) : view === "insights" ? (
          <InsightsView done={done} resolved={resolved} sourcesCount={sources.length} backup={backup} setView={setView}/>
        ) : view === "handoff" ? (
          demoMode ? <HandoffView resolved={resolved} backup={backup}/> : <EmptyPlanView setView={setView}/>
        ) : view === "today" ? (
          <TodayView done={done} setDone={setDone} setView={setView} setDrawer={setDrawer}/>
        ) : view === "continuity" ? (
          <ContinuityView backup={backup} setBackup={setBackup} addActivity={addActivity}/>
        ) : view === "settings" ? (
          <SettingsView space={space} setSpace={setSpace} members={members} setMembers={setMembers} inviteToken={inviteToken} setInviteToken={setInviteToken} addActivity={addActivity}/>
        ) : (
          <PlanView
            empty={!demoMode}
            done={done}
            setDone={setDone}
            resolved={resolved}
            setResolved={setResolved}
            setView={setView}
            setDrawer={setDrawer}
            sourcesCount={sources.length}
            activities={activities}
            analyzeState={analyzeState}
            runAnalyze={runAnalyze}
            addActivity={addActivity}
            backup={backup}
          />
        )}
      </div>
      {drawer && <EvidenceDrawer evidenceKey={drawer} sources={sources} onClose={() => setDrawer(null)}/>}
      {palette && <CommandPalette onClose={() => setPalette(false)} setView={setView} runAnalyze={runAnalyze}/>}
    </section>
  );
}

function viewLabel(view: View) {
  return view === "plan" ? "Shared plan" : view === "today" ? "Today" : view === "calendar" ? "Calendar" : view === "chat" ? "Chat" : view === "sources" ? "Context" : view === "handoff" ? "Handoff" : view === "insights" ? "Insights" : view === "continuity" ? "Continuity" : "Settings";
}

function headlineFor(view: View, demoMode = true) {
  return view === "plan" ? (demoMode ? "Good morning, Priya." : "Welcome to your shared space.") : view === "today" ? "Only what needs you today." : view === "calendar" ? "Your shared week, attached to the work." : view === "chat" ? "The conversation behind the plan." : view === "sources" ? "The context behind the plan." : view === "handoff" ? "A brief for whoever steps in." : view === "insights" ? "See where the group needs help." : view === "continuity" ? "Make the plan resilient." : "A few details about this space.";
}

function EmptyPlanView({ setView }: { setView: (v: View) => void }) {
  return (
    <div className="empty-workspace">
      <div className="empty-workspace-main">
        <p className="eyebrow">Your space is ready</p>
        <h2>Start with the first thing your group needs to keep together.</h2>
        <p>Bring in a note, message, transcript, or plan. Together will keep the useful details organized as your space grows.</p>
        <div className="empty-actions"><button className="primary-button" onClick={() => setView("sources")}><Plus size={16}/> Add your first context</button><button className="quiet-button" onClick={() => setView("settings")}><Settings size={15}/> Name your space</button></div>
      </div>
      <div className="empty-workspace-grid"><button onClick={() => setView("sources")}><FileText size={20}/><strong>Add a note or conversation</strong><span>Paste the details your group wants to remember.</span></button><button onClick={() => setView("calendar")}><CalendarDays size={20}/><strong>Add a shared event</strong><span>Put the first appointment, deadline, or plan on the week.</span></button><button onClick={() => setView("chat")}><MessageCircle size={20}/><strong>Start the conversation</strong><span>Give your people one place to coordinate.</span></button></div>
    </div>
  );
}

function PlanView({
  empty,
  done,
  setDone,
  resolved,
  setResolved,
  setView,
  setDrawer,
  sourcesCount,
  activities,
  analyzeState,
  runAnalyze,
  addActivity,
  backup,
}: {
  empty: boolean;
  done: string[];
  setDone: (v: string[]) => void;
  resolved: boolean;
  setResolved: (v: boolean) => void;
  setView: (v: View) => void;
  setDrawer: (v: EvidenceKey) => void;
  sourcesCount: number;
  activities: Activity[];
  analyzeState: AnalyzeState;
  runAnalyze: () => void;
  addActivity: (label: string, actor?: string) => void;
  backup: boolean;
}) {
  if (empty) return <EmptyPlanView setView={setView}/>;
  const toggle = (id: string) => setDone(done.includes(id) ? done.filter(x => x !== id) : [...done, id]);
  const resolve = (note: string) => {
    setResolved(true);
    addActivity(note);
  };

  return (
    <div className="plan-layout">
      <div className="main-column">
        <div className="plan-banner">
          <div><span className="status-dot"/> Plan is ready <span className="demo-label">Demo plan · based on {sourcesCount} sources · saved offline</span></div>
          <AnalyzeButton state={analyzeState} onClick={runAnalyze}/>
        </div>
        <section className="summary plan-materialize">
          <p className="eyebrow">Tuesday, 14 October</p>
          <h2>Keep Mom's week moving gently.</h2>
          <p>There are two things to confirm, one appointment to prepare for, and a prescription waiting on a time.</p>
          <div className="summary-actions">
            <button className="quiet-button" onClick={() => setView("today")}><CalendarDays size={15}/> Today's focus</button>
            <button className="quiet-button" onClick={() => setView("handoff")}><Share2 size={15}/> Share handoff</button>
          </div>
        </section>
        <div className="section-heading"><h3>Timeline</h3><span>Today · Asia/Kolkata</span></div>
        <div className="timeline">
          <TimelineItem time="10:30 AM" title="Mom's clinic appointment" detail="Bring her insurance card" owner="Priya" status="confirmed" onEvidence={() => setDrawer("appointment")}/>
          <TimelineItem time="Afternoon" title="Plumber visit" detail="Time still needs confirming" owner="Unassigned" status="attention" onEvidence={() => setDrawer("plumber")}/>
        </div>
        <div className="section-heading"><h3>Tasks to move forward</h3><span>{2 - done.length} open · {done.includes("rx") ? 0 : 1} blocked</span></div>
        <div className="task-list">
          <Task done={done.includes("insurance")} onClick={() => toggle("insurance")} onEvidence={() => setDrawer("insurance")} title="Put Mom's insurance card in her bag" owner="Priya" tone="sage"/>
          <Task done={done.includes("rx")} onClick={() => toggle("rx")} onEvidence={() => setDrawer("prescription")} title="Confirm when Rohan can pick up the prescription" owner="Rohan" tone="blue" blocked/>
        </div>
      </div>
      <aside className="decision-desk">
        <div className="desk-heading">
          <div><p className="eyebrow">Needs a human</p><h3>Decision desk</h3></div>
          <span className="attention-badge">{resolved ? 0 : 1}</span>
        </div>
        {!resolved ? (
          <div className="conflict-card">
            <div className="conflict-icon">!</div>
            <p className="conflict-kicker">Date conflict · urgent</p>
            <h4>Is the appointment Tuesday or Wednesday?</h4>
            <p>Clinic instructions say Tuesday at 10:30. The family chat mentions Wednesday.</p>
            <div className="choice-row">
              <button onClick={() => resolve("Priya resolved the appointment date")}>Tuesday · 10:30</button>
              <button onClick={() => resolve("Priya resolved the appointment date")}>Wednesday</button>
            </div>
            <button className="evidence-link" onClick={() => setDrawer("appointment")}>Why this exists <ChevronRight size={14}/></button>
          </div>
        ) : (
          <div className="resolved-card">
            <div className="check-circle"><Check size={17}/></div>
            <p className="conflict-kicker">Resolved just now</p>
            <h4>Appointment is Tuesday at 10:30</h4>
            <p>Added by Priya · from Clinic instructions</p>
          </div>
        )}
        <div className="continuity-card">
          <div className="continuity-top"><span>Continuity</span><strong>{backup ? 82 : 68}</strong></div>
          <div className="meter"><span style={{ width: backup ? "82%" : "68%" }}/></div>
          <p>{backup ? "Rohan can cover the key gaps if Priya is offline." : "If Priya is offline, 3 things have no backup."}</p>
          <button className="text-button" onClick={() => setView("continuity")}>See continuity check <ArrowRight size={14}/></button>
        </div>
        <div className="activity">
          <p className="eyebrow">Activity whisper</p>
          {activities.map((item, index) => (
            <p key={`${item.label}-${index}`}><span className="mini-avatar">{item.actor}</span> {item.label} <small>{item.time}</small></p>
          ))}
        </div>
      </aside>
    </div>
  );
}

function AnalyzeButton({ state, onClick }: { state: AnalyzeState; onClick: () => void }) {
  const labels: Record<AnalyzeState, string> = {
    idle: "Refresh plan",
    listening: "Listening",
    sorting: "Sorting",
    checking: "Checking conflicts",
    ready: "Refresh plan",
  };
  const active = state !== "idle" && state !== "ready";
  return <button className={active ? "text-button analyze-button active" : "text-button analyze-button"} onClick={onClick} disabled={active}>{active ? <span className="spinner"/> : <RotateCw size={14}/>} {labels[state]}</button>;
}

function TimelineItem({ time, title, detail, owner, status, onEvidence }: { time: string; title: string; detail: string; owner: string; status: string; onEvidence: () => void }) {
  return (
    <div className="timeline-item materialize-item">
      <div className="time">{time}</div>
      <div className="timeline-stem"><span/></div>
      <div className="event-body">
        <div className="event-title"><h4>{title}</h4><span className={status === "confirmed" ? "status-chip ready" : "status-chip attention"}>{status === "confirmed" ? "Ready" : "Attention"}</span></div>
        <p>{detail}</p>
        <small><span className="owner-dot">{owner[0]}</span>{owner}</small>
        <button className="evidence-link inline-evidence" onClick={onEvidence}>Evidence <ChevronRight size={14}/></button>
      </div>
    </div>
  );
}

function Task({ title, owner, tone, done, blocked, onClick, onEvidence }: { title: string; owner: string; tone: string; done: boolean; blocked?: boolean; onClick: () => void; onEvidence: () => void }) {
  return (
    <div className={done ? "task done task-with-evidence" : "task task-with-evidence"}>
      <button className="task-main" onClick={onClick}>
        <span className="task-check">{done && <Check size={14}/>}</span>
        <span className="task-copy"><strong>{title}</strong><small><span className={`owner-dot ${tone}`}>{owner[0]}</span>{owner} {blocked && <em>Blocked</em>}</small></span>
      </button>
      <button className="icon-evidence" onClick={onEvidence} aria-label={`Show evidence for ${title}`}><FileText size={16}/></button>
    </div>
  );
}

function CalendarView({ events, setEvents, addActivity }: { events: CalendarEvent[]; setEvents: (v: CalendarEvent[]) => void; addActivity: (label: string, actor?: string) => void }) {
  const [adding, setAdding] = useState(false);
  const [mode, setMode] = useState<"month" | "week" | "agenda">("month");
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("4:00 PM");
  const [detail, setDetail] = useState("");
  const addEvent = () => {
    if (!title.trim()) return;
    const date = new Date();
    const event: CalendarEvent = { id: `${Date.now()}`, day: date.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" }), time: time.trim() || "Any time", title: title.trim(), detail: detail.trim() || "Shared event · You", tone: "sage" };
    setEvents([...events, event]);
    addActivity(`Priya added "${event.title}" to the calendar`);
    setTitle(""); setTime("4:00 PM"); setDetail(""); setAdding(false);
  };
  const now = new Date();
  const monthTitle = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const start = new Date(first); start.setDate(first.getDate() - first.getDay());
  const calendarDays = Array.from({ length: 42 }, (_, index) => { const date = new Date(start); date.setDate(start.getDate() + index); return date; });
  const dayNumber = (event: CalendarEvent) => Number(event.day.match(/\d+/)?.[0] || -1);
  const removeEvent = (event: CalendarEvent) => { setEvents(events.filter(item => item.id !== event.id)); addActivity(`Removed "${event.title}" from the calendar`); };
  return (
    <div className="calendar-view">
      <div className="calendar-intro"><div><p className="eyebrow">Shared timing</p><h2>Keep the group’s month, week, and next steps together.</h2><p>Appointments, deadlines, group plans, and availability live beside the context that explains them.</p></div><button className="primary-button" onClick={() => setAdding(true)}><Plus size={16}/> Add event</button></div>
      {adding && <div className="calendar-composer"><div><p className="eyebrow">New shared event</p><h3>What needs a place on the week?</h3></div><input value={title} onChange={e => setTitle(e.target.value)} placeholder="Event title"/><div className="calendar-form-row"><input value={time} onChange={e => setTime(e.target.value)} placeholder="Time"/><input value={detail} onChange={e => setDetail(e.target.value)} placeholder="Owner or context"/></div><div className="composer-actions"><button className="quiet-button" onClick={() => setAdding(false)}>Cancel</button><button className="primary-button" onClick={addEvent}>Add to calendar <ArrowRight size={15}/></button></div></div>}
      <div className="calendar-toolbar"><div className="calendar-mode-switch">{(["month", "week", "agenda"] as const).map(item => <button className={mode === item ? "active" : ""} onClick={() => setMode(item)} key={item}>{item[0].toUpperCase() + item.slice(1)}</button>)}</div><strong>{mode === "month" ? monthTitle : mode === "week" ? "This week" : "Upcoming"}</strong></div>
      {mode === "month" && <div className="month-calendar"><div className="month-weekdays">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => <span key={day}>{day}</span>)}</div><div className="month-grid">{calendarDays.map(date => { const matching = events.filter(event => dayNumber(event) === date.getDate()); return <div className={`month-cell ${date.getMonth() !== now.getMonth() ? "muted" : ""}`} key={date.toISOString()}><span>{date.getDate()}</span>{matching.map(event => <button className={`month-event ${event.tone}`} key={event.id} onClick={() => removeEvent(event)}>{event.title}</button>)}</div>; })}</div></div>}
      {mode === "week" && <div className="calendar-board">{calendarDays.slice(0, 7).map(day => { const label = day.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" }); const matching = events.filter(event => dayNumber(event) === day.getDate()); return <section className="calendar-day" key={label}><div className="calendar-day-heading"><strong>{day.toLocaleDateString("en-US", { weekday: "short" })}</strong><span>{day.getDate()}</span></div>{matching.map(event => <article className={`calendar-event ${event.tone}`} key={event.id}><span>{event.time}</span><div><strong>{event.title}</strong><small>{event.detail}</small></div><button className="icon-button" onClick={() => removeEvent(event)} aria-label={`Remove ${event.title}`}><X size={15}/></button></article>)}{!matching.length && <p className="empty-day">No shared items yet</p>}</section>; })}</div>}
      {mode === "agenda" && <div className="agenda-list">{events.length ? events.map(event => <article className={`calendar-event ${event.tone}`} key={event.id}><span>{event.day}<br/>{event.time}</span><div><strong>{event.title}</strong><small>{event.detail}</small></div><button className="icon-button" onClick={() => removeEvent(event)} aria-label={`Remove ${event.title}`}><X size={15}/></button></article>) : <div className="empty-state"><CalendarDays size={22}/><strong>No upcoming events</strong><span>Add an appointment, deadline, or group plan to see it here.</span></div>}</div>}
      <div className="calendar-footer-card"><CalendarDays size={19}/><div><strong>Availability is part of the plan</strong><p>When a task is assigned, its timing and people remain visible together — so plans are easier to coordinate.</p></div></div>
    </div>
  );
}

function ChatView({ messages, setMessages, members, spaceName, addActivity }: { messages: ChatMessage[]; setMessages: (v: ChatMessage[]) => void; members: SpaceMember[]; spaceName: string; addActivity: (label: string, actor?: string) => void }) {
  const [draft, setDraft] = useState("");
  const sendMessage = () => {
    if (!draft.trim()) return;
    const author = members[0]?.name || "You";
    const message: ChatMessage = { id: `${Date.now()}`, author, initials: members[0]?.initials || "Y", text: draft.trim(), time: "Just now", tone: "sage" };
    setMessages([...messages, message]); addActivity(`${author} sent a message`); setDraft("");
  };
  return (
    <div className="chat-view"><div className="chat-intro"><div><p className="eyebrow">Shared conversation</p><h2>Talk where the work is happening.</h2><p>Messages remain connected to this space, so important decisions do not disappear into a separate thread.</p></div><span className="status-chip ready">{members.length} {members.length === 1 ? "person" : "people"} here</span></div><div className="chat-shell"><div className="chat-members">{members.slice(0, 3).map((member, index) => <span className={`avatar ${index % 2 ? "blue-avatar" : "sage-avatar"}`} key={member.id}>{member.initials}</span>)}<span className="avatar add-avatar">+</span><small>{spaceName}</small></div><div className="message-list">{messages.length ? messages.map(message => <article className={`chat-message ${message.tone === "sage" ? "mine" : ""}`} key={message.id}><span className={`avatar ${message.tone === "blue" ? "blue-avatar" : message.tone === "amber" ? "amber-avatar" : "sage-avatar"}`}>{message.initials}</span><div><div className="message-meta"><strong>{message.author}</strong><small>{message.time}</small></div><p>{message.text}</p><button className="message-link" onClick={() => addActivity(`${message.author}'s message was linked to the plan`)}><FileText size={13}/> Link to plan</button></div></article>) : <div className="empty-state"><MessageCircle size={22}/><strong>No messages yet</strong><span>Send the first update to everyone in {spaceName}.</span></div>}</div><div className="chat-compose"><input value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === "Enter") sendMessage(); }} placeholder="Write an update or ask the group..."/><button className="primary-button" onClick={sendMessage} aria-label="Send message"><Send size={16}/></button></div></div></div>
  );
}

function InsightsView({ done, resolved, sourcesCount, backup, setView }: { done: string[]; resolved: boolean; sourcesCount: number; backup: boolean; setView: (v: View) => void }) {
  const completed = done.length;
  const stats = [{ label: "Useful details captured", value: sourcesCount + 8, tone: "sage" }, { label: "Open decisions", value: resolved ? 0 : 1, tone: "amber" }, { label: "Tasks completed", value: completed, tone: "blue" }, { label: "Continuity coverage", value: `${backup ? 82 : 68}%`, tone: "sage" }];
  return <div className="insights-view"><div className="insights-intro"><div><p className="eyebrow">Shared insights</p><h2>See the friction before it becomes a fire drill.</h2><p>Together surfaces the small signals that help a group decide what to clarify, assign, or hand off next.</p></div><button className="quiet-button" onClick={() => setView("continuity")}><CircleCheck size={15}/> Check coverage</button></div><div className="insight-stat-grid">{stats.map(stat => <article className={`insight-stat ${stat.tone}`} key={stat.label}><strong>{stat.value}</strong><span>{stat.label}</span></article>)}</div><div className="insights-panels"><section className="insight-panel"><div className="panel-title"><AlertTriangle size={18}/><h3>Needs attention</h3></div><div className="insight-row"><span className="insight-dot amber"/><div><strong>{resolved ? "No unresolved date conflicts" : "1 date conflict needs a decision"}</strong><small>{resolved ? "The clinic source is now the accepted evidence." : "Family chat and clinic instructions disagree."}</small></div><button className="text-button" onClick={() => setView("plan")}>Review <ArrowRight size={14}/></button></div><div className="insight-row"><span className="insight-dot blue"/><div><strong>{backup ? "Backup coverage is assigned" : "3 responsibilities have no backup"}</strong><small>{backup ? "Rohan can cover key gaps." : "One person is carrying too much of the week."}</small></div><button className="text-button" onClick={() => setView("continuity")}>Open <ArrowRight size={14}/></button></div></section><section className="insight-panel"><div className="panel-title"><BarChart3 size={18}/><h3>Where context comes from</h3></div><div className="source-bars"><span><b>Chat</b><i style={{width:"86%"}}/></span><span><b>Notes</b><i style={{width:"64%"}}/></span><span><b>Calendar</b><i style={{width:"48%"}}/></span><span><b>Voice</b><i style={{width:"32%"}}/></span></div><p className="panel-caption">Every insight keeps the source trail visible for the people making the call.</p></section></div></div>;
}

function SourcesView({ sources, setSources, author, addActivity }: { sources: Source[]; setSources: (v: Source[]) => void; author: string; addActivity: (label: string, actor?: string) => void }) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const addSource = () => {
    if (!title.trim() || !detail.trim()) return;
    const source = { kind: "Note", title: title.trim(), detail: detail.trim(), time: "Added just now", tone: "sage", author };
    setSources([source, ...sources]);
    addActivity(`Priya added "${source.title}"`);
    setTitle("");
    setDetail("");
    setAdding(false);
  };

  return (
    <div className="sources-view">
      <div className="source-intro">
        <div><p className="eyebrow">Source library</p><h2>Everything in one place.</h2><p>Plans stay grounded in the words your group already shared.</p></div>
        <button className="primary-button" onClick={() => setAdding(true)}><Plus size={16}/> Add context</button>
      </div>
      {adding && (
        <div className="source-composer">
          <div className="composer-heading"><div><p className="eyebrow">New context</p><h3>What should the group remember?</h3></div><button className="icon-button" onClick={() => setAdding(false)} aria-label="Close"><X size={18}/></button></div>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="A short title, like School pickup"/>
          <textarea value={detail} onChange={e => setDetail(e.target.value)} placeholder="Paste a note, message, or transcript fragment..." rows={4}/>
          <div className="composer-actions"><button className="quiet-button" onClick={() => setAdding(false)}>Cancel</button><button className="primary-button" onClick={addSource}>Add to space <ArrowRight size={15}/></button></div>
        </div>
      )}
      <div className="source-grid">{sources.map((source, index) => <SourceCard key={`${source.title}-${index}`} source={source}/>)}</div>
      <button className="add-source" onClick={() => setAdding(true)}><Sparkles size={18}/><div><strong>Have a conversation to add?</strong><p>Paste a chat or note and Together will find the useful thread.</p></div><ArrowRight size={17}/></button>
    </div>
  );
}

function SourceCard({ source }: { source: Source }) {
  return (
    <article className="source-card">
      <div className={`source-icon ${source.tone}`}><FileText size={18}/></div>
      <span className="source-kind">{source.kind}</span>
      <h3>{source.title}</h3>
      <p>"{source.detail}"</p>
      <small>{source.time} · {source.author}</small>
    </article>
  );
}

function TodayView({ done, setDone, setView, setDrawer }: { done: string[]; setDone: (v: string[]) => void; setView: (v: View) => void; setDrawer: (v: EvidenceKey) => void }) {
  const toggle = (id: string) => setDone(done.includes(id) ? done.filter(x => x !== id) : [...done, id]);
  return (
    <div className="today-view">
      <div className="today-intro"><p className="eyebrow">Tuesday · 14 October · Asia/Kolkata</p><h2>A short list for a full day.</h2><p>Three moments are worth keeping in view. Everything else can wait.</p></div>
      <div className="today-card"><div className="today-time">10:30 AM</div><div><span className="status-chip ready">Confirmed</span><h3>Mom's clinic appointment</h3><p>Bring the insurance card. Priya owns this.</p><button className="evidence-link" onClick={() => setDrawer("appointment")}>View evidence <ArrowRight size={14}/></button></div></div>
      <div className="today-card attention-card"><div className="today-time">Before afternoon</div><div><span className="status-chip attention">Needs attention</span><h3>Confirm the plumber's arrival</h3><p>The family chat says Tuesday afternoon, but there is no exact time or owner.</p><button className="evidence-link" onClick={() => setView("plan")}>Open decision desk <ArrowRight size={14}/></button></div></div>
      <div className="today-card"><div className="today-time">Whenever you can</div><div><span className="status-chip attention">Blocked</span><h3>Give Rohan a pickup time</h3><p>He can collect the prescription once the timing is clear.</p><button className={done.includes("rx") ? "task today-task done" : "task today-task"} onClick={() => toggle("rx")}><span className="task-check">{done.includes("rx") && <Check size={14}/>}</span><span className="task-copy"><strong>{done.includes("rx") ? "Marked done" : "Mark as done"}</strong></span></button></div></div>
    </div>
  );
}

function ContinuityView({ backup, setBackup, addActivity }: { backup: boolean; setBackup: (v: boolean) => void; addActivity: (label: string, actor?: string) => void }) {
  const assign = () => {
    setBackup(!backup);
    addActivity(!backup ? "Rohan was assigned as backup" : "Backup assignment was removed");
  };
  return (
    <div className="continuity-view">
      <div className="continuity-hero"><div><p className="eyebrow">Continuity check</p><h2>Could someone else pick this up?</h2><p>Continuity is less about perfect plans and more about making the next person feel welcome.</p></div><div className="big-score"><strong>{backup ? 82 : 68}</strong><span>{backup ? "stronger coverage" : "steady, with gaps"}</span></div></div>
      <div className="continuity-grid">
        <div className="continuity-panel"><div className="panel-title"><AlertTriangle size={18}/><h3>Responsibilities without a backup</h3></div><p>These are the things that currently depend on Priya being available.</p><div className="orphan-row"><span className="orphan-icon">P</span><div><strong>Bring Mom's insurance card</strong><small>Primary: Priya · {backup ? "Backup: Rohan" : "No backup assigned"}</small></div><button className="quiet-button" onClick={assign}>{backup ? "Remove backup" : "Assign Rohan"}</button></div><div className="orphan-row"><span className="orphan-icon">P</span><div><strong>Confirm plumber arrival</strong><small>Primary: Priya · {backup ? "Backup: Rohan" : "No backup assigned"}</small></div><button className="quiet-button" onClick={assign}>{backup ? "Remove backup" : "Assign Rohan"}</button></div></div>
        <div className="continuity-panel score-panel"><p className="eyebrow">How the score works</p><div className="score-line"><span>Owners are clear</span><strong>4 / 5</strong></div><div className="score-line"><span>Urgent conflicts open</span><strong>1</strong></div><div className="score-line"><span>Single points of failure</span><strong>{backup ? 1 : 3}</strong></div><p className="score-caption">{backup ? "A little more of the week can move without one person holding it all." : "Assigning backups is the fastest way to make this week more resilient."}</p></div>
      </div>
    </div>
  );
}

function SettingsView({ space, setSpace, members, setMembers, inviteToken, setInviteToken, addActivity }: { space: SpaceDetails; setSpace: (space: SpaceDetails) => void; members: SpaceMember[]; setMembers: (members: SpaceMember[]) => void; inviteToken: string; setInviteToken: (token: string) => void; addActivity: (label: string, actor?: string) => void }) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [draftName, setDraftName] = useState(space.name);
  const [draftDescription, setDraftDescription] = useState(space.description);
  const invite = `${typeof window !== "undefined" ? window.location.origin : "https://together.local"}/invite/${inviteToken || "new-space"}`;
  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(invite);
    } catch {}
    setCopied(true);
    addActivity("Priya copied an invite link");
    window.setTimeout(() => setCopied(false), 1600);
  };
  const save = () => {
    setSpace({ name: draftName.trim() || "Untitled space", description: draftDescription.trim() || "A shared place for your group." });
    addActivity("Space details were updated");
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };
  return (
    <div className="settings-view">
      <div className="settings-card"><div className="settings-heading"><div className="space-avatar large">{space.name[0] || "T"}</div><div><p className="eyebrow">Space details</p><h2>{space.name}</h2><p>{space.description}</p></div></div><label>Space name<input value={draftName} onChange={event => setDraftName(event.target.value)}/></label><label>Description<textarea value={draftDescription} onChange={event => setDraftDescription(event.target.value)} rows={3}/></label><div className="settings-save"><span>{saved ? "Saved locally just now." : "Changes are saved locally in this demo."}</span><button className="primary-button" onClick={save}>{saved ? "Saved" : "Save changes"} <Check size={15}/></button></div></div>
      <div className="settings-card"><div className="panel-title"><Users size={18}/><h3>People in this space</h3></div>{members.map((member, index) => <div className="member-row" key={member.id}><span className={`avatar ${index % 2 ? "blue-avatar" : "sage-avatar"}`}>{member.initials}</span><div><strong>{member.name}</strong><small>{member.role}</small></div><span className="member-role">{index === 0 ? "You" : "Member"}</span></div>)}<div className="invite-panel"><div><strong>Invite people with a link</strong><small>Anyone with this link can request to join this space.</small></div><div className="invite-link-row"><input readOnly value={invite}/><button className="quiet-button" onClick={copyInvite}>{copied ? "Copied" : "Copy link"}</button></div></div><button className="add-member" onClick={() => { copyInvite(); setMembers([...members]); }}><Plus size={15}/> Copy invite link</button></div>
    </div>
  );
}

function HandoffView({ resolved, backup }: { resolved: boolean; backup: boolean }) {
  const message = `Mom's Week - Tuesday

10:30 AM: Mom's clinic appointment. Priya is bringing the insurance card.

Still to decide: confirm the plumber's Tuesday afternoon arrival and give Rohan a prescription pickup time.

${resolved ? "Appointment is confirmed for Tuesday at 10:30 AM based on the clinic instructions." : "Decision still open: family chat mentioned Wednesday, clinic says Tuesday at 10:30 AM."}

Continuity: ${backup ? "Rohan is assigned as backup." : "Priya is still the single point of failure for 3 things."}`;
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
    } catch {}
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  const share = async () => {
    if (!navigator.share) {
      await copy();
      return;
    }
    try {
      await navigator.share({ title: "Mom's Week handoff", text: message });
    } catch {}
  };
  return (
    <div className="handoff-view">
      <div className="handoff-actions"><span className="status-chip ready">Ready to share</span><div className="handoff-button-row"><button className="quiet-button" onClick={copy}>{copied ? <><Check size={15}/> Copied</> : <><Clipboard size={15}/> Copy as message</>}</button><button className="quiet-button" onClick={share}><Share2 size={15}/> Share</button></div></div>
      <article className="handoff-sheet paper-settle"><p className="eyebrow">Mom's Week · Tuesday, 14 October</p><h2>Here's what's moving today.</h2><p className="handoff-lead">A short brief so you can step in without needing the whole story.</p><div className="handoff-block"><h3>Today</h3><p><strong>10:30 AM · Mom's clinic appointment</strong><br/>Priya is bringing the insurance card.</p></div><div className="handoff-block"><h3>Still to decide</h3><p>Confirm whether the plumber is coming Tuesday afternoon. Rohan needs a time for the prescription pickup.</p></div><div className="handoff-block"><h3>One thing to know</h3><p>{resolved ? "The appointment is confirmed for Tuesday at 10:30 AM, based on the clinic instructions." : "The appointment date is still awaiting Priya's decision."}</p></div><div className="handoff-block"><h3>Continuity</h3><p>{backup ? "Rohan has been assigned as backup for Priya's key responsibilities." : "If Priya is offline, three pieces of the day still need backup coverage."}</p></div><div className="handoff-signoff"><BrandMark className="wordmark-mark" size={18} /><span>Together makes the invisible work visible.</span></div></article>
    </div>
  );
}

function EvidenceDrawer({ evidenceKey, sources, onClose }: { evidenceKey: EvidenceKey; sources: Source[]; onClose: () => void }) {
  const evidence = evidenceMap[evidenceKey];
  const citedSources = evidence.sources.map(index => sources[index]).filter(Boolean);
  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true" aria-label="Evidence drawer">
      <aside className="evidence-drawer">
        <div className="drawer-header"><div><p className="eyebrow">Why this exists</p><h2>{evidence.title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close evidence drawer"><X size={20}/></button></div>
        <p className="drawer-summary">{evidence.summary}</p>
        <div className="evidence-list">{citedSources.map((source, index) => <SourceCard source={source} key={`${source.title}-${index}`}/>)}</div>
      </aside>
    </div>
  );
}

function CommandPalette({ onClose, setView, runAnalyze }: { onClose: () => void; setView: (v: View) => void; runAnalyze: () => void }) {
  const [query, setQuery] = useState("");
  const commands = useMemo(() => [
    { label: "Open shared plan", helper: "Timeline, tasks, decisions", action: () => setView("plan") },
    { label: "Open today", helper: "Only the urgent list", action: () => setView("today") },
    { label: "Add context", helper: "Paste a note or transcript", action: () => setView("sources") },
    { label: "Create handoff", helper: "Copy or share a brief", action: () => setView("handoff") },
    { label: "Check continuity", helper: "Assign backups", action: () => setView("continuity") },
    { label: "Refresh plan", helper: "Run seed analysis", action: runAnalyze },
    { label: "Invite people", helper: "Copy invite link", action: () => setView("settings") },
  ], [runAnalyze, setView]);
  const filtered = commands.filter(command => command.label.toLowerCase().includes(query.toLowerCase()) || command.helper.toLowerCase().includes(query.toLowerCase()));
  const choose = (action: () => void) => {
    action();
    onClose();
  };
  return (
    <div className="palette-backdrop" role="dialog" aria-modal="true" aria-label="Command palette">
      <div className="command-palette">
        <div className="palette-search"><Search size={18}/><input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search actions"/></div>
        <div className="palette-list">{filtered.map(command => <button key={command.label} onClick={() => choose(command.action)}><span>{command.label}<small>{command.helper}</small></span><ArrowRight size={15}/></button>)}</div>
        <div className="palette-footer"><span><Command size={13}/> K</span><span>Esc closes</span></div>
      </div>
    </div>
  );
}
