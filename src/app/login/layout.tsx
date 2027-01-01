import type { Metadata } from 'next';

// The sign-in page is a client component, so its title lives here. Nothing on it is for a search engine.
export const metadata: Metadata = { title: 'Log in', robots: { index: false } };

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
