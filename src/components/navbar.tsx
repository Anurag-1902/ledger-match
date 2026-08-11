"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { useAuth } from "@/hooks/use-auth";
import { User, LogOut, Sun, Moon, ArrowRight, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const MARKETING_LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#benefits", label: "Benefits" },
  { href: "#reviews", label: "Reviews" },
];

export function Navbar() {
  const pathname = usePathname();
  const { session, isLoading, signOut } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [lifted, setLifted] = useState(false);

  const isLanding = pathname === "/";

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!isLanding) return;

    // Passive listener + rAF coalescing: the scroll handler never blocks the
    // compositor, so the header state change costs nothing at 60fps.
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        setLifted(window.scrollY > 16);
        frame = 0;
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [isLanding]);

  const user = session?.user;

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-colors duration-300",
        isLanding && !lifted
          ? "border-b border-transparent bg-transparent"
          : "border-b border-border bg-background/85 backdrop-blur-md"
      )}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Scale className="size-4" strokeWidth={2.25} />
          </span>
          <span className="display text-xl tracking-tight">
            Ledger<span className="italic text-primary">Match</span>
          </span>
        </Link>

        {isLanding && (
          <div className="hidden items-center gap-8 md:flex">
            {MARKETING_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="cursor-pointer rounded-sm text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
              >
                {link.label}
              </a>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle colour theme"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="size-9 cursor-pointer text-muted-foreground hover:text-foreground"
          >
            {mounted && resolvedTheme === "dark" ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
          </Button>

          {isLoading ? (
            <div className="size-8 animate-pulse rounded-full bg-muted" />
          ) : session ? (
            <div className="flex items-center gap-2">
              {isLanding && (
                <Button
                  render={<Link href="/app" />}
                  className="group hidden cursor-pointer rounded-full sm:inline-flex"
                >
                  Open app
                  <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      aria-label="Account menu"
                      className="relative size-8 cursor-pointer rounded-full"
                    />
                  }
                >
                  <div className="flex size-full items-center justify-center rounded-full bg-muted">
                    <User className="size-4" />
                  </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-normal">
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none">
                          {user?.name || "User"}
                        </p>
                        <p className="text-xs leading-none text-muted-foreground">
                          {user?.email}
                        </p>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="cursor-pointer"
                      render={<Link href="/app" />}
                    >
                      Open app
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="cursor-pointer"
                      onClick={() => signOut()}
                    >
                      <LogOut className="mr-2 size-4" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <>
              <Button
                variant="ghost"
                render={<Link href="/sign-in" />}
                className="cursor-pointer"
              >
                Sign in
              </Button>
              <Button
                render={<Link href="/sign-up" />}
                className="group cursor-pointer rounded-full"
              >
                Get started
                <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
