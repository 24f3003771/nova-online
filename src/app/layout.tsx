import type { Metadata } from "next";
import { Montserrat, Teko, Yatra_One } from "next/font/google";
import "./globals.css";
import { GlobalNavigation } from "@/components/layout/GlobalNavigation";
import { PerfGuard } from "@/components/layout/PerfGuard";
import { LITE_BOOT } from "@/lib/lite";
import { pageMeta, SITE_URL } from "@/lib/site";

const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", display: "swap" });

const teko = Teko({ subsets: ["latin"], variable: "--font-teko", display: "swap", weight: "700" });

const yatra = Yatra_One({ subsets: ["latin"], variable: "--font-yatra", display: "swap", weight: "400" });

const title = "Nova Online 2026 | IIM Bangalore BBA DBE Fest";
const description = "Nova Online 2026 is the student fest of the BBA DBE programme at IIM Bangalore (IIMB). See the events and timeline, register and take part online from anywhere.";

export const metadata: Metadata = {
  ...pageMeta("/", title, description),
  // Each page sets its own canonical address. One set here would be inherited by every page that does not.
  alternates: undefined,
  metadataBase: new URL(SITE_URL),
  applicationName: "Nova Online",
  keywords: [
    "Nova Online", "Nova Online 2026", "Nova Online 26", "Nova Unplugged", "Nova fest", "Nova IIMB", "Nova IIM Bangalore",
    "Nova BBA DBE fest", "BBA DBE", "BBA DBE fest", "BBA DBE IIM Bangalore", "IIM Bangalore BBA DBE fest", "IIMB BBA DBE fest",
    "IIM Bangalore fest", "IIMB fest", "IIM Bangalore student fest", "IIM Bangalore online fest", "IIM Banglore fest", "IIM Banglore BBA DBE fest",
    "BBA in Digital Business and Entrepreneurship", "online college fest", "college fest Bangalore", "college fest 2026",
  ],
  authors: [{ name: "Ishaan Jha", url: "https://www.linkedin.com/in/ishaan-jha-2b6977340/" }, { name: "Madhwendra Shukla", url: "https://www.linkedin.com/in/madhwendra-shukla-77a13920b/" }],
  creator: "Ishaan Jha",
  category: "education",
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${montserrat.variable} ${teko.variable} ${yatra.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LITE_BOOT }} />
      </head>
      <body className="font-sans antialiased">
        <GlobalNavigation />
        <PerfGuard />
        {children}
      </body>
    </html>
  );
}
