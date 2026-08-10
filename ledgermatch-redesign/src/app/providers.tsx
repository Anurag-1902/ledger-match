"use client";

import { ThemeProvider } from "next-themes";
import { Navbar } from "@/components/navbar";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SmoothScroll } from "@/components/smooth-scroll";
import { QueryProvider } from "./query-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <QueryProvider>
        <TooltipProvider>
          <Toaster />
          <SmoothScroll>
            <Navbar />
            {children}
          </SmoothScroll>
        </TooltipProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
