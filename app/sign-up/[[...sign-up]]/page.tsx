import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { BrandMark } from "../../brand-mark";
import { clerkAppearance } from "../../clerk-appearance";

export default function SignUpPage() {
  const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  return (
    <main className="auth-page">
      <AuthAside />
      <section className="auth-panel">
        {clerkConfigured ? (
          <SignUp
            appearance={clerkAppearance}
            path="/sign-up"
            routing="path"
            signInUrl="/sign-in"
            afterSignUpUrl="/"
          />
        ) : <MissingClerkKeys />}
      </section>
    </main>
  );
}

function AuthAside() {
  return (
    <section className="auth-aside">
      <Link className="wordmark" href="/"><BrandMark className="wordmark-mark" size={22} />Together</Link>
      <div>
        <p className="eyebrow">Create your space</p>
        <h1>Start with a shared space that already feels organized.</h1>
        <p>Use Google or email, then invite friends, teammates, family, or any group that needs one trusted place for context.</p>
        <div className="auth-proof-grid">
          <span>Google sign-up</span>
          <span>Email fallback</span>
          <span>Invite-ready spaces</span>
        </div>
      </div>
      <div className="auth-mini-space" aria-label="Together workspace preview">
        <div className="mini-space-header">
          <span>Tonight’s dinner</span>
          <strong>4 people aligned</strong>
        </div>
        <div className="mini-space-row done"><span className="status-dot now"/>Venue confirmed from chat</div>
        <div className="mini-space-row"><span className="status-dot later"/>Waiting on Sam’s plus-one</div>
        <div className="mini-space-row"><span className="status-dot later"/>Handoff brief ready for the group</div>
      </div>
    </section>
  );
}

function MissingClerkKeys() {
  return (
    <div className="auth-missing">
      <p className="eyebrow">Clerk setup needed</p>
      <h2>Google signup is wired. Add Clerk keys to turn it on.</h2>
      <p>Set <code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and <code>CLERK_SECRET_KEY</code> in <code>.env.local</code>, then enable Google as a social provider in Clerk.</p>
      <Link className="primary-button" href="/">Preview Together locally</Link>
    </div>
  );
}
