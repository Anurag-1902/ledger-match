import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";
import { Fira_Sans, Fira_Code, Instrument_Serif } from "next/font/google";
import { cn } from "@/lib/utils";

const firaSans = Fira_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const firaCode = Fira_Code({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono-figures",
  display: "swap",
});

/*
  Display face. Fira Sans stays the workhorse for UI and body copy — it is the
  right voice for dense financial tables — but it has no editorial register at
  96px. Instrument Serif supplies the high-contrast headline voice and pairs
  cleanly with Fira's humanist skeleton.
*/
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export const metadata: Metadata = {
  title: "LedgerMatch — Financial Reconciliation",
  description:
    "Match your ledger against your bank statement in minutes. LedgerMatch parses both files, maps the columns for you, and shows you exactly what reconciles and what does not — with a full audit trail.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "font-sans",
        firaSans.variable,
        firaCode.variable,
        instrumentSerif.variable
      )}
    >
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
