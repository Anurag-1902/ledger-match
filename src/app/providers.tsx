"use client";

import { ThemeProvider } from "next-themes";
import { Navbar } from "@/components/navbar";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryProvider } from "./query-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <QueryProvider>
        <TooltipProvider>
          <Toaster />
          <Navbar />
          <main id="main">{children}</main>
        </TooltipProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
