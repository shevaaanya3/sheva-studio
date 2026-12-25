import type { Metadata } from "next";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/bricolage-grotesque/latin-700.css";
import "@fontsource/bricolage-grotesque/latin-800.css";
import "./globals.css";
import { siteUrl } from "@/lib/config";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Sheva Meazza — Playful Editorial",
    template: "%s · Sheva Meazza",
  },
  description:
    "Visual identities, digital products and personal experiments by Sheva Meazza.",
  openGraph: {
    type: "website",
    siteName: "Sheva Meazza",
    images: ["/art/field-notes.webp"],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body id="top">
        <a className="skip" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
