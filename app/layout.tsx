import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkAppearance } from "./clerk-appearance";
import ServiceWorkerRegister from "./service-worker-register";
import "./globals.css";

export const metadata: Metadata = {
  title: "Together — Shared memory for life together",
  description: "Turn the conversations, notes, and plans you share into a clear next step.",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  return (
    <html lang="en">
      <body>
        {clerkConfigured ? (
          <ClerkProvider
            appearance={clerkAppearance}
            signInUrl="/sign-in"
            signUpUrl="/sign-up"
            afterSignInUrl="/"
            afterSignUpUrl="/"
          >
            {children}
          </ClerkProvider>
        ) : children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
