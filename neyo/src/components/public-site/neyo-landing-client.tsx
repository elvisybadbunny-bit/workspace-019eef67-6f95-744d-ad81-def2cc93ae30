"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ShieldCheck,
  CheckCircle,
  Database,
  Cpu,
  Layers,
  ChevronRight,
  Sparkles,
  Loader2,
  Lock,
  FileText,
  Smartphone,
  Globe2,
  Mail,
  Zap,
  Download,
} from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

interface LandingClientProps {
  customLogoUrl?: string | null;
  brandPrimary?: string;
  brandAccent?: string;
}

export function NeyoLandingClient({
  customLogoUrl,
  brandPrimary = "#121a2e",
  brandAccent = "#1f9d5f",
}: LandingClientProps) {
  const { toast } = useToast();
  const router = useRouter();

  // Unified login & waitlist states
  const [modalOpen, setModalOpen] = React.useState(false);
  const [modalType, setModalType] = React.useState<"select" | "waitlist">("select");
  const [selectedOs, setSelectedOs] = React.useState<"school_os_demo" | "farm_os" | "business_os" | "creator_os">("school_os_demo");
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  // PWA Install Prompt State
  const [pwaPrompt, setPwaPrompt] = React.useState<any>(null);

  React.useEffect(() => {
    function handleBeforeInstall(e: any) {
      e.preventDefault();
      setPwaPrompt(e);
    }
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);

  async function handlePwaInstall() {
    if (!pwaPrompt) {
      toast({
        title: "PWA already installed",
        description: "NEYO School OS is already running locally on your device!",
        tone: "info",
      });
      return;
    }
    pwaPrompt.prompt();
    const choice = await pwaPrompt.userChoice;
    if (choice.outcome === "accepted") {
      toast({ title: "Welcome to NEYO!", description: "App successfully installed to your Home Screen.", tone: "success" });
      setPwaPrompt(null);
    }
  }

  // Handle Waitlist Submit
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !email) return;

    setLoading(true);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, os: selectedOs }),
      });
      const json = await res.json();

      if (json.ok) {
        toast({
          title: "Joined the waiting list!",
          description: "We have queued your registration. You will receive an approval link shortly.",
          tone: "success",
        });
        setModalOpen(false);
        setName("");
        setEmail("");
        setPhone("");
      } else {
        toast({
          title: json.error?.message || "Could not register.",
          tone: "error",
        });
      }
    } catch {
      toast({
        title: "Network problem during waitlist signup.",
        tone: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  function handleOsSelect(os: "school_os_demo" | "farm_os" | "business_os" | "creator_os") {
    setSelectedOs(os);
    setModalType("waitlist");
  }

  return (
    <div className="min-h-screen bg-white text-navy-950 font-sans selection:bg-green-500/10 antialiased overflow-x-hidden">
      
      {/* 1. GLOBAL STICKY NAVIGATION */}
      <nav className="sticky top-0 z-40 border-b border-navy-100 bg-white/95 backdrop-blur-md px-6 py-4">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => router.push("/")}>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-950 font-black text-white text-base">
              {customLogoUrl ? (
                <img src={customLogoUrl} alt="Neyo" className="h-full w-full object-contain rounded-xl" />
              ) : (
                "N"
              )}
            </div>
            <span className="text-xl font-extrabold tracking-tight" style={{ color: brandPrimary }}>
              Neyo
            </span>
          </div>

          {/* Links */}
          <div className="hidden lg:flex items-center gap-8 text-[13px] font-medium text-navy-500">
            <a href="#products" className="hover:text-navy-950 transition">Products</a>
            <a href="#flow" className="hover:text-navy-950 transition">Solutions</a>
            <a href="#industries" className="hover:text-navy-950 transition">Industries</a>
            <a href="#why" className="hover:text-navy-950 transition">Why Neyo</a>
            <a href="#security" className="hover:text-navy-950 transition">Security</a>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={handlePwaInstall}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-navy-200 bg-navy-50/50 hover:bg-navy-50 px-4 py-2 text-xs font-bold text-navy-700 transition"
            >
              <Download className="h-3.5 w-3.5" /> Install App
            </button>
            <button
              onClick={() => router.push("/login")}
              className="text-xs font-bold text-navy-600 hover:text-navy-950 transition px-3 py-2"
            >
              Login
            </button>
            <button
              onClick={() => {
                setModalType("select");
                setModalOpen(true);
              }}
              className="rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-90 transition active:scale-95"
              style={{ backgroundColor: brandPrimary }}
            >
              Request Demo
            </button>
          </div>
        </div>
      </nav>

      {/* 2. HERO SECTION — Minimal, friendly, editorial (Odoo Style) */}
      <section className="px-6 py-20 lg:py-32 bg-white text-center border-b border-navy-100">
        <div className="mx-auto max-w-4xl space-y-6">
          <h1 className="text-4xl font-extrabold tracking-tight leading-[1.1] text-navy-950 sm:text-6xl max-w-3xl mx-auto">
            One platform.{" "}
            <span className="bg-yellow-200/70 border-b-2 border-yellow-400 px-3 py-0.5 rounded-xl text-navy-950 inline-block rotate-[-1deg] transform">
              Many operating systems.
            </span>{" "}
            Built for modern organizations.
          </h1>
          <p className="text-base text-navy-500 max-w-2xl mx-auto leading-relaxed pt-2">
            Neyo helps schools, farms, retailers, and creators run their entire operations from a unified cloud platform. Easy to use, affordable, and incredibly fast.
          </p>
          <div className="flex flex-wrap justify-center gap-3.5 pt-4">
            <button
              onClick={() => {
                setModalType("select");
                setModalOpen(true);
              }}
              className="rounded-full px-7 py-3.5 text-sm font-bold text-white shadow-md hover:opacity-90 transition active:scale-95"
              style={{ backgroundColor: brandPrimary }}
            >
              Request Access / Demo
            </button>
            <a
              href="#products"
              className="rounded-full border border-navy-200 bg-white px-7 py-3.5 text-sm font-bold text-navy-700 hover:bg-navy-50 transition active:scale-95"
            >
              Explore Products
            </a>
          </div>
        </div>

        {/* Dynamic, clean flowchart instead of clunky AI graphic */}
        <div className="mx-auto max-w-4xl mt-16 p-8 bg-warm-50/50 rounded-3xl border border-navy-100 flex flex-col items-center justify-center relative">
          <div className="flex flex-wrap justify-center gap-4 text-xs font-bold text-navy-800 z-10">
            <div className="px-5 py-3 bg-white border border-navy-100 rounded-2xl shadow-sm">🏫 School OS</div>
            <div className="px-5 py-3 bg-white border border-navy-100 rounded-2xl shadow-sm">🌾 Farm OS</div>
            <div className="px-5 py-3 bg-white border border-navy-100 rounded-2xl shadow-sm">🏪 Business OS</div>
            <div className="px-5 py-3 bg-white border border-navy-100 rounded-2xl shadow-sm">🎨 Creator OS</div>
          </div>
          <svg className="w-full h-16 max-w-md mt-6" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 40">
            <line x1="10" y1="20" x2="390" y2="20" stroke="#1f9d5f" strokeWidth="2" strokeDasharray="5 5" className="animate-[shimmer_2s_infinite]" />
            <circle cx="200" cy="20" r="6" fill="#1f9d5f" />
          </svg>
          <span className="text-[10px] uppercase font-bold text-green-700 tracking-wider">Unified Neyo Database Core</span>
        </div>
      </section>

      {/* 3. TRUST SECTION — Friendly statistical cards */}
      <section className="px-6 py-16 bg-white border-b border-navy-100">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <TrustCard metric="99.99%" label="SaaS Uptime" desc="Fault-tolerant, localized cloud servers with real-time replication." />
            <TrustCard metric="KES 0" label="Bandwidth Waste" desc="Optimized local-first code operates with zero lag on low internet." />
            <TrustCard metric="No Code" label="Branding Hub" desc="Upload school logos and brand colors in 1 click without developers." />
          </div>
        </div>
      </section>

      {/* 4. PRODUCT ECOSYSTEM SECTION — Odoo-style friendly cards */}
      <section id="products" className="px-6 py-20 bg-warm-50/20 border-b border-navy-100">
        <div className="mx-auto max-w-7xl space-y-12">
          <div className="max-w-2xl text-left">
            <span className="text-xs font-extrabold uppercase tracking-wider text-green-700">NEYO SUITES</span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">One platform. Specialized Operating Systems.</h2>
            <p className="mt-2 text-sm text-navy-500">Each OS operates on the same database core but is custom-tailored for its industry.</p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* School OS - LIVE */}
            <Card className="border-navy-200 bg-white shadow-sm hover:shadow-md transition">
              <CardContent className="p-8 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-green-500/10 text-green-600 flex items-center justify-center font-black">SCH</div>
                  <Badge tone="green">LIVE & FULLY ACTIVE</Badge>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-navy-950">Neyo School OS</h3>
                  <p className="mt-2 text-xs text-navy-500 leading-relaxed">
                    SaaS school management. Automate admissions, track CBC rubrics, dispatch fee STK prompts, and print co-branded cards.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-navy-600 font-semibold border-t border-navy-50 pt-4">
                  <div>✓ Parent M-Pesa Portal</div>
                  <div>✓ Biometric Gates</div>
                  <div>✓ Custom ID Sizer</div>
                  <div>✓ CBC Report Cards</div>
                </div>
                <button
                  onClick={() => router.push("/login")}
                  className="w-full h-11 rounded-full bg-navy-950 text-white font-bold text-xs hover:bg-navy-900 transition flex items-center justify-center gap-1.5"
                >
                  Enter Portal / Request Access <ArrowRight className="h-4 w-4" />
                </button>
              </CardContent>
            </Card>

            {/* Farm OS - WAITLIST */}
            <Card className="border-navy-100 bg-white">
              <CardContent className="p-8 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-black">FRM</div>
                  <Badge tone="amber">COMING SOON / WAITLIST</Badge>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-navy-950">Neyo Farm OS</h3>
                  <p className="mt-2 text-xs text-navy-500 leading-relaxed">
                    Cloud operating system for commercial agriculture. Manage livestock logs, track feed inventory, optimize crop rotation, and handle digital trade weights.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-navy-500 font-medium border-t border-navy-50 pt-4">
                  <div>⏳ Crop Maturity Alerts</div>
                  <div>⏳ Feed Ration Solver</div>
                  <div>⏳ Weight Swiper Sync</div>
                  <div>⏳ Local Crop Compliance</div>
                </div>
                <button
                  onClick={() => handleOsSelect("farm_os")}
                  className="w-full h-11 rounded-full border border-navy-200 bg-white text-navy-700 font-bold text-xs hover:bg-navy-50 transition"
                >
                  Join Waiting List
                </button>
              </CardContent>
            </Card>

            {/* Business OS - WAITLIST */}
            <Card className="border-navy-100 bg-white">
              <CardContent className="p-8 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-black">BIZ</div>
                  <Badge tone="amber">COMING SOON / WAITLIST</Badge>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-navy-950">Neyo Business OS</h3>
                  <p className="mt-2 text-xs text-navy-500 leading-relaxed">
                    Comprehensive operating software for Kenyan retailers, wholesalers, and SMEs. Tracks stock batch expirations, processes KRA VAT registers, and manages multiple store locations.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-navy-500 font-medium border-t border-navy-50 pt-4">
                  <div>⏳ Multi-Location Stock</div>
                  <div>⏳ KRA eTIMS Sync</div>
                  <div>⏳ M-Pesa Till Checkout</div>
                  <div>⏳ Reorder SMS Alerts</div>
                </div>
                <button
                  onClick={() => handleOsSelect("business_os")}
                  className="w-full h-11 rounded-full border border-navy-200 bg-white text-navy-700 font-bold text-xs hover:bg-navy-50 transition"
                >
                  Join Waiting List
                </button>
              </CardContent>
            </Card>

            {/* Creator OS - WAITLIST */}
            <Card className="border-navy-100 bg-white">
              <CardContent className="p-8 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-black">CRT</div>
                  <Badge tone="amber">COMING SOON / WAITLIST</Badge>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-navy-950">Neyo Creator OS</h3>
                  <p className="mt-2 text-xs text-navy-500 leading-relaxed">
                    SaaS and portfolio manager for content creators, designers, and agencies. Schedules posts, registers agreements, and monitors billing deliverables.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-navy-500 font-medium border-t border-navy-50 pt-4">
                  <div>⏳ Contract Sign Board</div>
                  <div>⏳ YouTube Posting Sync</div>
                  <div>⏳ Client Escrow Prompts</div>
                  <div>⏳ Render Queue Logs</div>
                </div>
                <button
                  onClick={() => handleOsSelect("creator_os")}
                  className="w-full h-11 rounded-full border border-navy-200 bg-white text-navy-700 font-bold text-xs hover:bg-navy-50 transition"
                >
                  Join Waiting List
                </button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* 5. DYNAMIC DATA FLOW (SOLUTIONS) */}
      <section id="flow" className="px-6 py-20 bg-white border-b border-navy-100">
        <div className="mx-auto max-w-7xl grid gap-12 lg:grid-cols-[1fr_1.1fr] items-center">
          <div className="space-y-6 text-left">
            <span className="text-xs font-bold uppercase tracking-wider text-green-700">Data Pipeline</span>
            <h2 className="text-3xl font-extrabold tracking-tight text-navy-950">Seamless data integration</h2>
            <p className="text-sm text-navy-500 leading-relaxed">
              NEYO operates as a centralized relational hub. Modules like Finance, Inventory, or Notifications don't live in separate databases—they connect to our central platform core, updating all active systems in real time.
            </p>
          </div>

          {/* Clean architectural block representation */}
          <div className="p-6 rounded-3xl border border-navy-100 bg-warm-50/50 space-y-4">
            <div className="flex justify-between items-center text-xs font-bold text-navy-900">
              <span>SaaS Data Sync</span>
              <span className="text-green-600 font-mono text-[10px]">SECURE_TLS_1.3</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-navy-100 text-xs text-navy-600 leading-relaxed font-medium">
              💡 Payment STK Callback triggers ➔ automatically updates School Invoice Ledger ➔ dispatches receipt SMS to parent ➔ flushes desk printer queue in real time.
            </div>
          </div>
        </div>
      </section>

      {/* 6. INDUSTRIES SECTION */}
      <section id="industries" className="px-6 py-20 bg-white border-b border-navy-100">
        <div className="mx-auto max-w-7xl space-y-12">
          <div className="max-w-2xl text-left">
            <span className="text-xs font-bold uppercase tracking-wider text-green-700">SECTORS</span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-navy-950">Custom-tailored for your industry</h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <IndustryCard title="Education" desc="School OS: Primary, secondary, and CBC learning institutions." />
            <IndustryCard title="Agriculture" desc="Farm OS: Cooperatives, dairy, and commercial farmlands." />
            <IndustryCard title="Retail" desc="Retail OS: Micro-stores, wholesale depots, and regional supermarkets." />
            <IndustryCard title="Healthcare" desc="Hospital OS: Medical clinics, ward allocations, and drug dispensaries." />
          </div>
        </div>
      </section>

      {/* 7. WHY NEYO SECTION */}
      <section id="why" className="px-6 py-20 bg-warm-50/20 border-b border-navy-100">
        <div className="mx-auto max-w-7xl space-y-12">
          <div className="max-w-2xl text-left">
            <span className="text-xs font-bold uppercase tracking-wider text-green-700">BENEFITS</span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-navy-950">Why organizations choose NEYO</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <AdvantageCard title="Modular Architecture" desc="Toggle modules on and off with 1 click to match your ground operations." />
            <AdvantageCard title="Unified Reporting" desc="All records compile instantly into clean, co-branded PDF and CSV logs." />
            <AdvantageCard title="Local Compliance" desc="100% compliant with the Kenya Data Protection Act 2019 standards." />
            <AdvantageCard title="WebUSB/HID Bridges" desc="Direct connections to RFID card readers and biometric scanners without drivers." />
          </div>
        </div>
      </section>

      {/* 8. BUNDI MASCOT SECTION (COMING SOON) */}
      <section className="px-6 py-20 bg-navy-950 text-white relative">
        <div className="mx-auto max-w-7xl grid gap-12 lg:grid-cols-[1.1fr_0.9fr] items-center text-left">
          <div className="space-y-6">
            <span className="text-xs font-bold uppercase tracking-wider text-green-400">Helper Assistant (Coming Soon)</span>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Meet Bundi, your tech supervisor</h2>
            <p className="text-sm text-navy-300 leading-relaxed">
              Bundi is a professional technology operating assistant built to supervise processes across every Neyo OS. Rather than adding clunky chatbots, Bundi sits directly inside your workflow to summarize ledgers, verify reports, flag anomalies, and optimize registers.
            </p>
            <div className="pt-2">
              <Badge tone="amber">Mascot Layer Platform-Paused (Coming Soon)</Badge>
            </div>
          </div>

          {/* Premium Owl Mascot Illustration (No child's look) */}
          <div className="flex items-center justify-center p-8 bg-navy-900/60 rounded-3xl border border-navy-800">
            <div className="relative h-44 w-44 rounded-full border-4 border-dashed border-green-500/30 flex items-center justify-center">
              <div className="h-30 w-32 rounded-full bg-navy-950 flex flex-col items-center justify-center border-2 border-green-500/50 relative shadow-2xl">
                <span className="text-5xl">🦉</span>
                <span className="mt-2 text-[10px] font-black uppercase tracking-wider text-green-400">Bundi</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 11. SECURITY SECTION */}
      <section id="security" className="px-6 py-20 bg-white border-b border-navy-100">
        <div className="mx-auto max-w-7xl grid gap-12 lg:grid-cols-[0.9fr_1.1fr] items-center text-left">
          <div className="space-y-6">
            <span className="text-xs font-bold uppercase tracking-wider text-green-700">Security Vault</span>
            <h2 className="text-3xl font-bold tracking-tight text-navy-950">Enterprise security, total database isolation</h2>
            <p className="text-sm text-navy-500 leading-relaxed">
              NEYO treats customer data security with the highest gravity. We operate a localized envelope-encryption protocol, ensuring your school database is kept 100% isolated and safe.
            </p>
          </div>

          <div className="rounded-3xl border border-navy-100 bg-warm-50/50 p-6 space-y-4">
            <h4 className="text-sm font-bold text-navy-950">Encryption Envelope Protocol</h4>
            <div className="h-px bg-navy-100" />
            <div className="space-y-2 text-xs font-mono text-green-700 leading-relaxed bg-white border border-navy-50 p-4 rounded-xl">
              <p>[KEYSYNC] Loading DEK for tenant...</p>
              <p>[KEYSYNC] Decrypting with master KEK (Env/KMS)...</p>
              <p className="font-bold">{"// Verification complete. Database isolated."}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 12. FINAL CTA */}
      <section className="px-6 py-20 text-center bg-white border-b border-navy-100">
        <div className="mx-auto max-w-4xl space-y-6">
          <h2 className="text-3xl font-black tracking-tight text-navy-950 sm:text-5xl" style={{ color: brandPrimary }}>
            Ready to run your organization smarter?
          </h2>
          <p className="text-base text-navy-500 max-w-xl mx-auto">
            Get started with School OS today, or join the early waitlist for Farm, Business, and Creator OS.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-3">
            <button
              onClick={() => {
                setModalType("select");
                setModalOpen(true);
              }}
              className="rounded-full px-6 py-3.5 text-sm font-bold text-white hover:opacity-90 transition active:scale-95 shadow-md"
              style={{ backgroundColor: brandPrimary }}
            >
              Request Demo Access
            </button>
            <a
              href="mailto:hello@neyo.co.ke"
              className="rounded-full border border-navy-200 bg-white px-6 py-3.5 text-sm font-bold text-navy-700 hover:bg-navy-50 transition active:scale-95"
            >
              Contact NEYO Team
            </a>
          </div>
        </div>
      </section>

      {/* 13. FOOTER */}
      <footer className="px-6 py-12 bg-navy-950 text-white/60 text-xs border-t border-navy-900">
        <div className="mx-auto max-w-7xl grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <span className="text-base font-extrabold text-white">Neyo</span>
            <p className="leading-relaxed">
              Specialized cloud operating systems helping organizations run their entire operations from one platform. One company. Many operating systems.
            </p>
          </div>
          <div>
            <h5 className="font-bold text-white mb-3">Operating Systems</h5>
            <ul className="space-y-2">
              <li>School OS (Live)</li>
              <li>Farm OS (Waitlist)</li>
              <li>Business OS (Waitlist)</li>
              <li>Creator OS (Waitlist)</li>
            </ul>
          </div>
          <div>
            <h5 className="font-bold text-white mb-3">Legal & Compliance</h5>
            <ul className="space-y-2">
              <li><a href="/privacy" className="hover:text-white transition">Privacy Policy</a></li>
              <li><a href="/terms" className="hover:text-white transition">Terms of Service</a></li>
              <li>Safaricom M-Pesa T&C</li>
              <li>ODPC Registration</li>
            </ul>
          </div>
          <div>
            <h5 className="font-bold text-white mb-3">Contact</h5>
            <ul className="space-y-2 leading-relaxed">
              <li>Email: hello@neyo.co.ke</li>
              <li>HQ: Nairobi, Kenya</li>
              <li>Uptime: status.neyo.co.ke</li>
            </ul>
          </div>
        </div>
        <div className="mx-auto max-w-7xl border-t border-navy-900 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] gap-3">
          <p>© {new Date().getFullYear()} Neyo Corporation. All rights reserved.</p>
          <p className="font-bold tracking-wider text-green-400">POWERED BY NEYO</p>
        </div>
      </footer>

      {/* ===========================================================================
         UNIFIED SIGN IN / WAITLIST REQUEST MODAL
         =========================================================================== */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/40 backdrop-blur-sm px-4 animate-fade-in" onClick={() => setModalOpen(false)}>
          <div className="w-full max-w-md rounded-3xl border border-navy-100 bg-white p-6 shadow-pop text-left" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between border-b border-navy-50 pb-3">
              <h3 className="text-base font-bold text-navy-950">
                {modalType === "select" ? "Access Neyo Operating Systems" : `Register for Waiting List`}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-navy-400 hover:text-navy-700">
                <span className="text-xl">×</span>
              </button>
            </div>

            {modalType === "select" ? (
              <div className="space-y-4">
                <p className="text-xs text-navy-500">
                  Choose which platform operating system you want to access:
                </p>
                <div className="grid gap-2">
                  <button
                    onClick={() => {
                      setModalOpen(false);
                      router.push("/login");
                    }}
                    className="flex items-center justify-between p-3.5 rounded-2xl border border-green-200 bg-green-50/10 hover:border-green-300 transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">🏫</span>
                      <div>
                        <div className="text-xs font-bold text-navy-950">School OS</div>
                        <p className="text-[10px] text-navy-500 font-semibold">Active Portal (Sign In / Register)</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-green-600" />
                  </button>

                  <button
                    onClick={() => handleOsSelect("farm_os")}
                    className="flex items-center justify-between p-3.5 rounded-2xl border border-navy-100 bg-white hover:border-navy-200 transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">🌾</span>
                      <div>
                        <div className="text-xs font-bold text-navy-950">Farm OS</div>
                        <p className="text-[10px] text-navy-500">Early Access Waiting List</p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-navy-400" />
                  </button>

                  <button
                    onClick={() => handleOsSelect("business_os")}
                    className="flex items-center justify-between p-3.5 rounded-2xl border border-navy-100 bg-white hover:border-navy-200 transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">🏪</span>
                      <div>
                        <div className="text-xs font-bold text-navy-950">Business OS</div>
                        <p className="text-[10px] text-navy-500">SME Retail Waiting List</p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-navy-400" />
                  </button>

                  <button
                    onClick={() => handleOsSelect("creator_os")}
                    className="flex items-center justify-between p-3.5 rounded-2xl border border-navy-100 bg-white hover:border-navy-200 transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">🎨</span>
                      <div>
                        <div className="text-xs font-bold text-navy-950">Creator OS</div>
                        <p className="text-[10px] text-navy-500">Content Creator Waiting List</p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-navy-400" />
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <p className="text-xs text-navy-500">
                  You are joining the waitlist for <strong className="text-green-700 uppercase">{selectedOs.replace(/_/g, " ")}</strong>. Enter your contact details:
                </p>

                <div className="space-y-1.5">
                  <Label>Your Full Name</Label>
                  <Input
                    required
                    placeholder="Wanjiru Kamau"
                    value={name}
                    onChange={(e: any) => setName(e.target.value)}
                    disabled={loading}
                    className="h-10 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Email Address</Label>
                  <Input
                    type="email"
                    required
                    placeholder="name@organization.com"
                    value={email}
                    onChange={(e: any) => setEmail(e.target.value)}
                    disabled={loading}
                    className="h-10 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Phone Number (Optional)</Label>
                  <Input
                    placeholder="07XX XXX XXX"
                    value={phone}
                    onChange={(e: any) => setPhone(e.target.value)}
                    disabled={loading}
                    className="h-10 text-xs"
                  />
                </div>

                <div className="mt-6 flex justify-end gap-2.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setModalType("select")}
                    disabled={loading}
                  >
                    Back
                  </Button>
                  <Button type="submit" disabled={loading || !name || !email}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Request Access Join"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TrustCard({ metric, label, desc }: { metric: string; label: string; desc: string }) {
  return (
    <Card className="bg-white border-navy-100 p-6 text-left hover:border-green-100 transition-all shadow-sm">
      <p className="text-3xl font-black text-green-600">{metric}</p>
      <p className="mt-2 text-sm font-bold text-navy-950">{label}</p>
      <p className="mt-1 text-xs text-navy-500 leading-relaxed">{desc}</p>
    </Card>
  );
}

function IndustryCard({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="rounded-2xl border border-navy-100 bg-white p-5 hover:border-green-100 transition shadow-sm text-left">
      <h4 className="font-bold text-navy-950 text-sm">{title}</h4>
      <p className="mt-1 text-xs text-navy-500 leading-relaxed">{desc}</p>
    </div>
  );
}

function AdvantageCard({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="rounded-2xl border border-navy-100 bg-white p-5 hover:scale-[1.02] transition shadow-sm text-left">
      <div className="h-8 w-8 rounded-lg bg-green-500/10 text-green-600 flex items-center justify-center mb-4">
        <Zap className="h-4 w-4 animate-pulse" />
      </div>
      <h4 className="font-bold text-navy-950 text-sm">{title}</h4>
      <p className="mt-1 text-xs text-navy-500 leading-relaxed">{desc}</p>
    </div>
  );
}
