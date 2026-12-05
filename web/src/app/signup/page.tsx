/**
 * Public /signup page.
 * Scope: Form behaviour lives in AuthForm; noindex.
 */
import { AuthForm } from "@/components/AuthForm";
export const metadata = { title: "Join", robots: { index: false, follow: false } };
/** Signup page. */
export default function Page() { return <AuthForm mode="signup" />; }
