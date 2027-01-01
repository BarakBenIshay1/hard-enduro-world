"use client";

import {
  Tx,
  LocalizedElement,
  LocalizedLink,
  useLanguage,
} from "@/components/i18n/language-provider";
import { AnimatePresence, motion } from "framer-motion";
import { LockKeyhole, Menu, Search, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { logout } from "@/app/logout/actions";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { NavigationItem } from "@/components/ui/navigation-item";
import { allNavigationItems, primaryNavigation } from "@/config/navigation";
import type { PublicAdminShortcut } from "@/lib/admin/public-menu";
import { cn } from "@/lib/cn";

export function SiteHeader({
  hasLiveRace = false,
  adminShortcut = null,
}: {
  hasLiveRace?: boolean;
  adminShortcut?: PublicAdminShortcut | null;
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const pathname = usePathname();
  const { t } = useLanguage();

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isMobileOpen) return;

    const originalBodyOverflow = document.body.style.overflow;
    const originalDocumentOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalDocumentOverflow;
    };
  }, [isMobileOpen]);

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition duration-300",
        isScrolled || pathname === "/events"
          ? "border-b border-border bg-surface/[0.92] text-foreground shadow-[0_18px_70px_hsl(0_0%_0%/0.18)] backdrop-blur-xl"
          : "border-b border-white/10 bg-black/[0.14] text-white backdrop-blur-sm",
      )}
    >
      <Container className="flex h-20 items-center justify-between gap-3 xl:gap-5">
        <div className="shrink-0">
          <Logo />
        </div>

        <LocalizedElement
          as="nav"
          aria-label="Primary navigation"
          className="hidden min-w-0 flex-1 items-center justify-center gap-0 lg:flex"
        >
          {primaryNavigation.map((item) => (
            <NavigationItem
              key={item.href}
              href={item.href}
              label={item.label}
              showLiveIndicator={hasLiveRace && item.href === "/future-events"}
            />
          ))}
        </LocalizedElement>

        <div className="hidden shrink-0 items-center gap-2 2xl:flex">
          <LanguageSwitcher />
          <LocalizedLink
            href="/search"
            aria-label="Search"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface/70 text-current transition hover:border-accent hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Search className="h-4 w-4" />
          </LocalizedLink>
          <ThemeToggle />
          <AdminShortcutMenu adminShortcut={adminShortcut} />
          <ButtonLink href="/future-events" className="h-10">
            <Tx text={"Race Live Center"} />
          </ButtonLink>
        </div>

        <div className="hidden shrink-0 items-center gap-2 lg:flex 2xl:hidden">
          <LanguageSwitcher />
          <LocalizedLink
            href="/search"
            aria-label="Search"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface/70 hover:text-accent"
          >
            <Search className="h-4 w-4" />
          </LocalizedLink>
          <AdminShortcutMenu adminShortcut={adminShortcut} />
        </div>

        <div className="flex shrink-0 items-center gap-2 lg:hidden">
          <LanguageSwitcher />
          <LocalizedElement
            as="button"
            type="button"
            onClick={() => setIsMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={isMobileOpen}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-surface/70 text-current lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </LocalizedElement>
        </div>
      </Container>

      {typeof document !== "undefined"
        ? createPortal(
            <AnimatePresence>
              {isMobileOpen ? (
                <motion.div
                  className="fixed inset-0 z-[9999] flex h-dvh flex-col overflow-hidden bg-[#06080d] text-white shadow-[inset_0_1px_0_hsl(0_0%_100%/0.08)] isolate lg:hidden"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                >
                  <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-5">
                    <Logo />
                    <div className="flex items-center gap-2">
                      <LanguageSwitcher />
                      <LocalizedElement
                        as="button"
                        type="button"
                        onClick={() => setIsMobileOpen(false)}
                        aria-label="Close navigation menu"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-white/[0.04]"
                      >
                        <X className="h-5 w-5" />
                      </LocalizedElement>
                    </div>
                  </div>
                  <motion.nav
                    aria-label={t("Mobile navigation")}
                    className="grid flex-1 content-start gap-1 overflow-y-auto overscroll-contain px-5 py-6"
                    initial="closed"
                    animate="open"
                    variants={{
                      open: { transition: { staggerChildren: 0.025 } },
                      closed: {},
                    }}
                  >
                    <Link
                      href="/search"
                      onClick={() => setIsMobileOpen(false)}
                      className="flex items-center gap-2 rounded-md border border-white/15 px-3 py-3 font-semibold"
                    >
                      <Search className="h-4 w-4" />
                      <Tx text={" Search archive"} />
                    </Link>
                    {allNavigationItems.map((item) => (
                      <motion.div
                        key={item.href}
                        variants={{
                          open: { opacity: 1, x: 0 },
                          closed: { opacity: 0, x: -12 },
                        }}
                      >
                        <NavigationItem
                          href={item.href}
                          label={item.label}
                          onClick={() => setIsMobileOpen(false)}
                          showLiveIndicator={
                            hasLiveRace && item.href === "/future-events"
                          }
                        />
                      </motion.div>
                    ))}
                    <div className="mt-5 grid grid-cols-[1fr_auto] gap-3">
                      <ButtonLink href="/future-events">
                        <Tx text={"Race Live Center"} />
                      </ButtonLink>
                      <ThemeToggle />
                    </div>
                    <MobileAdminShortcut adminShortcut={adminShortcut} />
                  </motion.nav>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </header>
  );
}

function AdminShortcutMenu({
  adminShortcut,
}: {
  adminShortcut: PublicAdminShortcut | null;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    function onPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [isOpen]);

  if (!adminShortcut) {
    return null;
  }

  return (
    <div ref={menuRef} className="relative">
      <LocalizedElement
        as="button"
        type="button"
        aria-label="Open admin menu"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
        className="inline-flex h-10 items-center gap-2 rounded-md border border-border bg-surface/70 px-3 text-sm font-semibold text-current transition hover:border-accent hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
        <span className="sr-only">
          <Tx text={"Admin menu"} />
        </span>
        <span aria-hidden="true">{adminShortcut.initials}</span>
      </LocalizedElement>

      <AnimatePresence>
        {isOpen ? (
          <motion.div
            role="menu"
            aria-label="Admin menu"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.14 }}
            className="absolute end-0 top-12 z-50 w-60 overflow-hidden rounded-md border border-border bg-surface text-foreground shadow-2xl shadow-black/30"
          >
            <div className="border-b border-border px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                <Tx text={"Admin"} />
              </p>
              <p className="mt-1 text-xs capitalize text-foreground/[0.58]">
                {adminShortcut.role}
              </p>
            </div>
            <div className="grid p-2">
              {adminShortcut.items.map((item) => (
                <a
                  key={item.href}
                  role="menuitem"
                  href={item.href}
                  className="rounded-md px-3 py-2 text-sm font-semibold transition hover:bg-card hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <Tx text={item.label} />
                </a>
              ))}
              <form action={logout}>
                <button
                  type="submit"
                  role="menuitem"
                  className="mt-1 inline-flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-semibold text-foreground/[0.72] transition hover:bg-card hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                  <Tx text={"Logout"} />
                </button>
              </form>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function MobileAdminShortcut({
  adminShortcut,
}: {
  adminShortcut: PublicAdminShortcut | null;
}) {
  if (!adminShortcut) {
    return null;
  }

  return (
    <div className="mt-5 rounded-md border border-border bg-card p-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            <Tx text={"Admin"} />
          </p>
        </div>
        <span className="text-xs capitalize text-foreground/[0.58]">
          {adminShortcut.role}
        </span>
      </div>
      <div className="grid gap-1">
        {adminShortcut.items.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="rounded-md px-3 py-2 text-sm font-semibold transition hover:bg-surface-muted hover:text-accent"
          >
            <Tx text={item.label} />
          </a>
        ))}
        <form action={logout}>
          <button
            type="submit"
            className="mt-1 inline-flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-semibold transition hover:bg-surface-muted hover:text-accent"
          >
            <LockKeyhole className="h-4 w-4" aria-hidden="true" />
            <Tx text={"Logout"} />
          </button>
        </form>
      </div>
    </div>
  );
}
