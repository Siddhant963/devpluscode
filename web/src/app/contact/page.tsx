/**
 * Public /contact page hosting the contact form.
 * Scope: Submission logic lives in ContactForm and /api/contact.
 */
import { ContactForm } from "@/components/ContactForm";
import { SITE } from "@/lib/site";
import { buildMetadata } from "@/lib/seo";
export const metadata = buildMetadata({ title: "Contact Dev+ Code", path: "/contact", description: "Reach Dev+ Code for collaboration, college partnerships, sponsorship or volunteering. Based in Jabalpur, Madhya Pradesh, India." });
/** Contact page wrapping ContactForm. */
export default function Page() {
  return (
    <div className="mx-auto grid max-w-4xl gap-8 px-4 py-12 md:grid-cols-2">
      <div>
        <h1 className="text-3xl font-bold">Get in touch</h1>
        <p className="mt-3 text-muted">Collaboration, college partnerships, sponsorship or volunteering: tell us how we can work together.</p>
        <p className="mt-4 text-sm text-muted">Jabalpur, Madhya Pradesh, India</p>
        <p className="mt-2 text-sm"><a className="text-accent hover:underline" href={SITE.instagram} target="_blank" rel="noopener noreferrer">Instagram</a> · <a className="text-accent hover:underline" href={SITE.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></p>
      </div>
      <ContactForm />
    </div>
  );
}
