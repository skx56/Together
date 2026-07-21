import { SignIn } from "@clerk/nextjs";
import Link from "next/link";
import { BrandMark } from "../../brand-mark";
import { clerkAppearance } from "../../clerk-appearance";

export default function SignInPage() {
  const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  return (
    <main className="auth-page">
      <AuthAside />
      <section className="auth-panel">
        {clerkConfigured ? (
          <SignIn
            appearance={clerkAppearance}
            path="/sign-in"
            routing="path"
            signUpUrl="/sign-up"
            afterSignInUrl="/"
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
        <p className="eyebrow">Welcome back</p>
        <h1>Jump back into the plan without asking what changed.</h1>
        <p>Sign in with Google or email, then open your shared spaces for family, friends, teammates, or any group that needs the same picture.</p>
        <div className="auth-proof-grid">
          <span>Saved sources</span>
          <span>Shared decisions</span>
          <span>Clear handoffs</span>
        </div>
      </div>
      <div className="auth-mini-space" aria-label="Together workspace preview">
        <div className="mini-space-header">
          <span>Team launch</span>
          <strong>2 updates since yesterday</strong>
        </div>
        <div className="mini-space-row done"><span className="status-dot now"/>Demo moved to 3 PM</div>
        <div className="mini-space-row"><span className="status-dot later"/>Owner needed for recap</div>
        <div className="mini-space-row"><span className="status-dot later"/>Invite link ready for design</div>
      </div>
    </section>
  );
}

function MissingClerkKeys() {
  return (
    <div className="auth-missing">
      <p className="eyebrow">Clerk setup needed</p>
      <h2>Google login is wired. Add Clerk keys to turn it on.</h2>
      <p>Set <code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and <code>CLERK_SECRET_KEY</code> in <code>.env.local</code>, then enable Google as a social provider in Clerk.</p>
      <Link className="primary-button" href="/">Preview Together locally</Link>
    </div>
  );
}
