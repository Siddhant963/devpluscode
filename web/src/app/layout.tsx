/**
 * Root layout: fonts, theme bootstrap, navbar, footer, analytics and global SEO metadata.
 * Scope: Holds no page-specific content.
 */
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Cursor } from "@/components/anim/Cursor";
import { ScrollProgress } from "@/components/anim/ScrollProgress";
import Script from "next/script";
import { JsonLd } from "@/components/JsonLd";
import { DEFAULT_OG, indexingAllowed, organizationLd, siteUrl, websiteLd } from "@/lib/seo";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

/** Site-wide default metadata (title template, OG, icons). */
export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: "Dev+ Code | Developer Community, Tech Events & Workshops in Jabalpur", template: "%s | Dev+ Code" },
    description: "Join Dev+ Code, a technology and developer community from Jabalpur, MP. Explore AI workshops, automation, hackathons, coding events, and opportunities for students and developers.",
    robots: indexingAllowed() ? { index: true, follow: true } : { index: false, follow: false },
    verification: { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION || undefined, other: process.env.NEXT_PUBLIC_BING_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_VERIFICATION } : undefined },
    openGraph: { siteName: "Dev+ Code", type: "website", locale: "en_IN", images: [DEFAULT_OG] },
  };
}
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
// Google Tag Manager container. Production builds only, so local dev doesn't pollute analytics.
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || "GTM-MLJ78NHT";
const GTM_ON = process.env.NODE_ENV === "production" && !!GTM_ID;

// Runs before first paint so the saved/system theme is applied with no flash.
const THEME_SCRIPT = `(function(){try{var p=localStorage.getItem("theme")||"system";var d=p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light"}catch(e){document.documentElement.dataset.theme="dark"}})()`;

/** Root layout: fonts, theme bootstrap, navbar, footer and global JSON-LD. @param children the page. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body className="min-h-screen antialiased">
        {GTM_ON && (
          <noscript><iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" /></noscript>
        )}
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-100 focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-fg">Skip to content</a>
        <ScrollProgress />
        <Navbar />
        <main id="main">{children}</main>
        <Footer />
        <Cursor />
        <JsonLd data={[organizationLd(), websiteLd()]} />
        {GTM_ON && (
          <>
            <Script id="gtm-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];window.dataLayer.push({"gtm.start":new Date().getTime(),event:"gtm.js"});`}</Script>
            <Script src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`} strategy="afterInteractive" />
          </>
        )}
        {GA_ID && indexingAllowed() && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
            <Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","${GA_ID}",{anonymize_ip:true});`}</Script>
          </>
        )}
      </body>
    </html>
  );
}
