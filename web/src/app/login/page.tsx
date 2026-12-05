/**
 * Public /login page.
 * Scope: Form behaviour lives in AuthForm; noindex.
 */
import { AuthForm } from "@/components/AuthForm";
export const metadata = { title: "Log in", robots: { index: false, follow: false } };
/** Login page. */
export default function Page() { return <AuthForm mode="login" />; }
