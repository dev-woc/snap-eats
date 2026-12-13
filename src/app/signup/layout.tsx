import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign up — snap-eats",
  description: "Optional email sign-up for snap-eats. We only store your email address.",
};

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return children;
}
