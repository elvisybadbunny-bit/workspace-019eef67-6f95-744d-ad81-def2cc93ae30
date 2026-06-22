"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Keyboard, X, Navigation2 } from "lucide-react";
import { SHORTCUTS } from "@/lib/core/commands";

// Map single letters to routes
const HOTKEY_MAP: Record<string, { route: string; label: string }> = {
  d: { route: "/dashboard", label: "Dashboard" },
  m: { route: "/messages", label: "Messages" },
  s: { route: "/students", label: "Students" },
  f: { route: "/finance", label: "Finance" },
  a: { route: "/academics", label: "Academics" },
  h: { route: "/hostel", label: "Hostel" },
  l: { route: "/library", label: "Library" },
  t: { route: "/transport", label: "Transport" },
  c: { route: "/cbc", label: "CBC Management" },
  b: { route: "/bundi", label: "Bundi Mascot" },
  p: { route: "/payroll", label: "Payroll / Staff" },
  i: { route: "/inventory", label: "Inventory" },
  k: { route: "/cafeteria", label: "Cafeteria" },
  x: { route: "/exams", label: "Exams" },
  v: { route: "/reception", label: "Reception" },
  g: { route: "/gate", label: "Security Gate" },
  e: { route: "/admissions", label: "Admissions" },
  u: { route: "/settings", label: "Settings" },
  o: { route: "/founder", label: "NEYO Ops" },
};

/**
 * Help / keyboard shortcuts overlay (G.4). Opens when the user presses "?"
 * (outside an input) or via the "neyo:open-help" event.
 * Also handles global single-letter hotkey navigation (e.g. "D" -> Dashboard).
 */
export function HelpOverlay() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const typing =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;
      
      if (typing) return;

      // Handle help popup trigger
      if (e.key === "?") {
        e.preventDefault();
        setOpen(true);
      }

      if (e.key === "Escape") {
        setOpen(false);
      }

      // Handle single-letter navigation keys (ignores modifiers like Command, Control, Alt)
      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        const key = e.key.toLowerCase();
        if (HOTKEY_MAP[key]) {
          e.preventDefault();
          router.push(HOTKEY_MAP[key].route);
        }
      }
    }

    function onOpen() {
      setOpen(true);
    }

    document.addEventListener("keydown", onKey);
    window.addEventListener("neyo:open-help", onOpen);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("neyo:open-help", onOpen);
    };
  }, [router]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div
        className="absolute inset-0 bg-navy-950/40 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />
      <div className="relative w-full max-w-md animate-fade-in rounded-2xl border border-navy-100 bg-white p-6 shadow-pop dark:border-navy-700 dark:bg-navy-900">
        <div className="mb-4 flex items-center justify-between border-b border-navy-50 pb-3 dark:border-navy-800">
          <div className="flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-green-600" />
            <h2 className="text-base font-semibold text-navy-900 dark:text-navy-50">
              NEYO Keyboard Shortcuts
            </h2>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="text-navy-400 hover:text-navy-700 dark:hover:text-navy-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
          {/* Section 1: System controls */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-400 dark:text-navy-500 mb-2">
              System Operations
            </h3>
            <ul className="space-y-2">
              {SHORTCUTS.map((s) => (
                <li key={s.description} className="flex items-center justify-between">
                  <span className="text-sm text-navy-600 dark:text-navy-300">
                    {s.description}
                  </span>
                  <kbd className="rounded-md border border-navy-200 bg-navy-50 px-2 py-0.5 text-xs font-semibold text-navy-700 dark:border-navy-700 dark:bg-navy-800 dark:text-navy-200">
                    {s.keys}
                  </kbd>
                </li>
              ))}
            </ul>
          </div>

          {/* Section 2: Single-key navigation hotkeys */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Navigation2 className="h-3.5 w-3.5 text-green-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-navy-400 dark:text-navy-500">
                1-Key Quick Navigation
              </h3>
            </div>
            <p className="text-[11px] text-navy-400 mb-2.5">
              Press any of these letters when you are not actively typing to navigate instantly:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(HOTKEY_MAP).map(([key, info]) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-xl border border-navy-50 bg-navy-50/40 p-2.5 hover:border-green-100 dark:border-navy-800 dark:bg-navy-950/40"
                >
                  <span className="text-xs text-navy-600 dark:text-navy-300 truncate font-medium">
                    {info.label}
                  </span>
                  <kbd className="h-5 w-5 flex items-center justify-center rounded border border-navy-200 bg-white text-xs font-bold uppercase text-green-700 shadow-sm dark:border-navy-700 dark:bg-navy-800 dark:text-green-400">
                    {key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
