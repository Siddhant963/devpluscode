import { AuthForm } from "@/components/AuthForm";
export const metadata = { title: "Log in", robots: { index: false, follow: false } };
export default function Page() { return <AuthForm mode="login" />; }
