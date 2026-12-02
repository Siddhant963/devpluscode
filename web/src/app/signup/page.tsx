import { AuthForm } from "@/components/AuthForm";
export const metadata = { title: "Join", robots: { index: false, follow: false } };
export default function Page() { return <AuthForm mode="signup" />; }
