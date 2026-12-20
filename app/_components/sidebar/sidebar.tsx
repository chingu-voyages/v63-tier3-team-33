"use client";

import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { Icon } from "../ui/icon";
import { SidebarLogo } from "./sidebar-logo";
import { SidebarNavigation } from "./sidebar-navigation";

function SidebarContents({
  onNavigate,
  signOutControl,
  role,
  showLogo = true,
}: {
  onNavigate?: () => void;
  signOutControl: ReactNode;
  role: "admin" | "manager" | "guest";
  showLogo?: boolean;
}) {
  return (
    <>
      {showLogo && <header><SidebarLogo onClick={onNavigate} /></header>}

      <SidebarNavigation onNavigate={onNavigate} role={role} />

      <div className="mt-auto border-t border-sidebar-stroke pt-4 [&_button]:text-white/75 [&_button]:hover:text-white">
        {signOutControl}
      </div>
    </>
  );
}

export function Sidebar({ signOutControl, role }: { signOutControl: ReactNode; role: "admin" | "manager" | "guest" }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  function closeMobileMenu() {
    menuButtonRef.current?.focus();
    setMobileOpen(false);
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 w-full shrink-0 items-center justify-between bg-sidebar px-4 md:hidden">
        <SidebarLogo />
        <button
          ref={menuButtonRef}
          type="button"
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-sidebar"
          onClick={() => (mobileOpen ? closeMobileMenu() : setMobileOpen(true))}
          className="grid size-10 place-items-center rounded-xl text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
        >
          <Icon name="menu" />
        </button>
      </header>

      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-sidebar-stroke bg-sidebar px-5 py-6 md:flex">
        <SidebarContents role={role} signOutControl={signOutControl} />
      </aside>

      <div
        className={`fixed inset-0 z-40 overflow-hidden md:hidden ${mobileOpen ? "pointer-events-auto" : "pointer-events-none"}`}
      >
        <button
          type="button"
          aria-label="Close navigation"
          aria-hidden={!mobileOpen}
          tabIndex={mobileOpen ? 0 : -1}
          onClick={closeMobileMenu}
          className={`absolute inset-0 bg-slate-950/45 transition-opacity duration-300 ease-in-out ${mobileOpen ? "opacity-100" : "opacity-0"}`}
        />
        <aside
          id="mobile-sidebar"
          aria-label="Mobile navigation"
          aria-hidden={!mobileOpen}
          inert={!mobileOpen}
          className={`relative flex h-full w-[min(20rem,85vw)] flex-col bg-sidebar px-5 py-6 transition-transform duration-300 ease-in-out ${
            mobileOpen
              ? "visible translate-x-0 border-r border-sidebar-stroke shadow-2xl"
              : "translate-x-[-105%] shadow-none"
          }`}
        >
          <div className="flex items-center justify-between">
            <SidebarLogo onClick={closeMobileMenu} />
            <button
              type="button"
              aria-label="Close navigation"
              onClick={closeMobileMenu}
              className="grid size-10 place-items-center rounded-xl text-white/80 hover:bg-white/10"
            >
              <Icon name="close" />
            </button>
          </div>
          <SidebarContents
            onNavigate={closeMobileMenu}
            role={role}
            signOutControl={signOutControl}
            showLogo={false}
          />
        </aside>
      </div>
    </>
  );
}
