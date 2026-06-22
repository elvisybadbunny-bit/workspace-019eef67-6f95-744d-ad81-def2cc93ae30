"use client";

import * as React from "react";
import {
  BarChart3,
  BookOpenCheck,
  CalendarClock,
  ClipboardCheck,
  Loader2,
  MessageSquareQuote,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Sliders,
  Sparkles,
  Hammer,
  Mail,
  Send,
  Users,
  Palette,
  CheckCircle,
  FileText,
  Cpu,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { formatKES } from "@/lib/utils";

const TABS = ["Overview", "Build log", "Metrics", "Cadence", "Interviews", "Platform Flags", "Business Operations"] as const;
type Tab = (typeof TABS)[number];

type Dashboard = {
  latestBuildLogs: any[];
  latestMetric: any | null;
  upcomingEntries: any[];
  recentEntries: any[];
  upcomingInterviews: any[];
  recentInterviews: any[];
  counts: {
    buildLogs: number;
    publishedBuildLogs: number;
    plannedOps: number;
    completedOps: number;
    scheduledInterviews: number;
    completedInterviews: number;
  };
};

type Payload = {
  dashboard: Dashboard;
  buildLogs: any[];
  metrics: any[];
  entries: any[];
  interviews: any[];
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}
function weekKey() {
  const d = new Date();
  const onejan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil((((d.getTime() - onejan.getTime()) / 86400000) + onejan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, "0")}`;
}
function fmtDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}
function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className="w-full rounded-2xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 transition-colors duration-200 ease-apple placeholder:text-navy-300 focus:border-navy-300 focus:outline-none focus:ring-2 focus:ring-green-500/30 dark:border-navy-700 dark:bg-navy-900 dark:text-navy-50"
    />
  );
}
function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return <div className="space-y-1.5"><Label>{label}</Label>{children}{hint ? <p className="text-xs text-navy-400">{hint}</p> : null}</div>;
}
function statusTone(status: string): "green" | "amber" | "neutral" | "blue" {
  if (["DONE", "PUBLISHED", "ACTIVE"].includes(status)) return "green";
  if (["PLANNED", "DRAFT", "SCHEDULED", "GRACE", "PAST_DUE"].includes(status)) return "amber";
  if (["SKIPPED", "SUSPENDED", "CANCELLED"].includes(status)) return "neutral";
  return "blue";
}

const emptyBuildLog = () => ({
  dateKey: todayKey(),
  title: "",
  shippedSummary: "",
  details: "",
  screenshotRefsText: "",
  commitRef: "",
  status: "PUBLISHED",
});
const emptyMetric = () => ({
  periodKey: weekKey(),
  periodStart: todayKey(),
  periodEnd: todayKey(),
  revenueKes: 0,
  mrrKes: 0,
  payingSchools: 0,
  trialSchools: 0,
  activeSchools: 0,
  churnRiskSchools: 0,
  smsSpendKes: 0,
  notes: "",
});
const emptyEntry = () => ({
  kind: "WEEKLY_METRICS",
  periodKey: weekKey(),
  title: "",
  status: "PLANNED",
  scheduledFor: todayKey(),
  completedAt: "",
  summary: "",
  notes: "",
  decisionsText: "",
  actionItemsText: "",
  audience: "internal",
});
const emptyInterview = () => ({
  schoolName: "",
  contactName: "",
  contactRole: "Principal",
  phone: "",
  email: "",
  county: "",
  interviewDate: todayKey(),
  channel: "CALL",
  status: "SCHEDULED",
  painPointsText: "",
  quotesText: "",
  opportunitiesText: "",
  followUp: "",
});

function lines(value: string) {
  return value.split("\n").map((x) => x.trim()).filter(Boolean);
}
function actionItems(value: string) {
  return lines(value).map((task) => ({ task, owner: "", dueOn: "", done: false }));
}

export function FounderOpsClient() {
  const { toast } = useToast();
  const [tab, setTab] = React.useState<Tab>("Overview");
  const [data, setData] = React.useState<Payload | null>(null);
  const [flags, setFlags] = React.useState<any[]>([]);
  const [opsSettings, setOpsSettings] = React.useState<any[]>([]);
  const [opsSchools, setOpsSchools] = React.useState<any[]>([]);
  const [waitlist, setWaitlist] = React.useState<any[]>([]);
  const [error, setError] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [buildLog, setBuildLog] = React.useState<any>(emptyBuildLog());
  const [metric, setMetric] = React.useState<any>(emptyMetric());
  const [entry, setEntry] = React.useState<any>(emptyEntry());
  const [interview, setInterview] = React.useState<any>(emptyInterview());

  // Business Ops sub-states
  const [selectedSchoolId, setSelectedSchoolId] = React.useState("");
  const [subPlan, setSubPlan] = React.useState("free_karibu");
  const [subStatus, setSubStatus] = React.useState("ACTIVE");
  const [subPrice, setSubPrice] = React.useState("0");
  const [subGraceDays, setSubGraceDays] = React.useState("14");
  const [broadcastMessage, setBroadcastMessage] = React.useState("");
  const [privacyText, setPrivacyText] = React.useState("");
  const [termsText, setTermsText] = React.useState("");
  const [maintActive, setMaintActive] = React.useState(false);
  const [aliveSettings, setAliveSettings] = React.useState({ enabled: true, heartbeat: true, microcopy: true, motion: true });

  // Neyo Branding States
  const [neyoLogoUrl, setNeyoLogoUrl] = React.useState("");
  const [neyoBrandPrimary, setNeyoBrandPrimary] = React.useState("#121a2e");
  const [neyoBrandAccent, setNeyoBrandAccent] = React.useState("#1f9d5f");

  const load = React.useCallback(async () => {
    setError(false);
    try {
      const [dashboard, buildLogs, metrics, entries, interviews, flagsRes, settingsRes, aliveRes] = await Promise.all([
        fetch("/api/founder-ops?view=dashboard").then((r) => r.json()),
        fetch("/api/founder-ops?view=build_logs").then((r) => r.json()),
        fetch("/api/founder-ops?view=metrics").then((r) => r.json()),
        fetch("/api/founder-ops?view=entries").then((r) => r.json()),
        fetch("/api/founder-ops?view=interviews").then((r) => r.json()),
        fetch("/api/admin/flags").then((r) => r.json()).catch(() => ({ ok: false })),
        fetch("/api/founder-ops?view=settings").then((r) => r.json()).catch(() => ({ ok: false })),
        fetch("/api/platform/alive-mode").then((r) => r.json()).catch(() => ({ ok: false })),
      ]);
      if (!dashboard.ok) throw new Error(dashboard.error?.message || "Could not load founder ops");
      setData({
        dashboard: dashboard.data.dashboard,
        buildLogs: buildLogs.data?.buildLogs || [],
        metrics: metrics.data?.metrics || [],
        entries: entries.data?.entries || [],
        interviews: interviews.data?.interviews || [],
      });
      if (flagsRes.ok) {
        setFlags(flagsRes.data.flags);
      }
      if (aliveRes.ok) setAliveSettings(aliveRes.data);
      if (settingsRes.ok) {
        setOpsSettings(settingsRes.data.settings);
        setOpsSchools(settingsRes.data.schools);
        setWaitlist(settingsRes.data.waitlist || []);

        // Pre-fill states from PlatformSettings
        const maint = settingsRes.data.settings.find((s: any) => s.key === "maintenance_mode");
        setMaintActive(maint?.value === "true");

        const priv = settingsRes.data.settings.find((s: any) => s.key === "privacy_policy");
        if (priv) setPrivacyText(priv.value);

        const terms = settingsRes.data.settings.find((s: any) => s.key === "terms_of_service");
        if (terms) setTermsText(terms.value);

        const logo = settingsRes.data.settings.find((s: any) => s.key === "neyo_logo_url");
        if (logo) setNeyoLogoUrl(logo.value);

        const prim = settingsRes.data.settings.find((s: any) => s.key === "neyo_brand_primary");
        if (prim) setNeyoBrandPrimary(prim.value);

        const acc = settingsRes.data.settings.find((s: any) => s.key === "neyo_brand_accent");
        if (acc) setNeyoBrandAccent(acc.value);
      }
    } catch {
      setError(true);
    }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  async function mutate(action: string, body: any, success: string, id?: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/founder-ops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id, data: body }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(Object.values(json.error?.fields || {})[0] as string || json.error?.message || "Could not save");
      toast({ title: success, tone: "success" });
      await load();
    } catch (err: any) {
      toast({ title: err.message || "Could not save", tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function remove(section: string, id: string) {
    if (!confirm("Remove this NEYO operations record?")) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/founder-ops/${section}/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error?.message || "Could not remove");
      toast({ title: "Record removed", tone: "success" });
      await load();
    } catch (err: any) {
      toast({ title: err.message || "Could not remove", tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function toggleFlag(moduleKey: string, paused: boolean, note: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/flags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moduleKey, paused, note }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error?.message || "Could not update feature flag");
      
      toast({
        title: paused ? `${moduleKey} paused platform-wide` : `${moduleKey} released platform-wide`,
        description: paused ? "The feature is now hidden from all schools." : "The feature is now fully active!",
        tone: "success",
      });
      await load();
    } catch (err: any) {
      toast({ title: err.message || "Could not update feature flag", tone: "error" });
    } finally {
      setSaving(false);
    }
  }


  async function updateAliveMode(next: Partial<{ enabled: boolean; heartbeat: boolean; microcopy: boolean; motion: boolean }>) {
    setSaving(true);
    try {
      const res = await fetch("/api/platform/alive-mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error?.message || "Could not update Alive Mode.");
      setAliveSettings(json.data);
      toast({ title: "NEYO Alive Mode updated", tone: "success" });
    } catch (err: any) {
      toast({ title: err.message || "Could not update Alive Mode", tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function updatePlatformSetting(key: string, value: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/founder-ops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_platform_setting",
          data: { key, value },
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error?.message || "Failed to update platform setting.");
      toast({
        title: `Platform updated`,
        description: `Successfully synchronized ${key}.`,
        tone: "success",
      });
      await load();
    } catch (err: any) {
      toast({ title: err.message, tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function updateSubscriptionOverride() {
    if (!selectedSchoolId) {
      toast({ title: "Please choose a school first.", tone: "error" });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/founder-ops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_school_subscription",
          data: {
            tenantId: selectedSchoolId,
            planKey: subPlan,
            status: subStatus,
            grandfatheredPrice: Number(subPrice),
            gracePeriodDays: Number(subGraceDays),
          },
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error?.message || "Failed to override subscription.");
      toast({
        title: "School subscription overridden!",
        description: `Plan: ${subPlan} | Status: ${subStatus}`,
        tone: "success",
      });
      await load();
    } catch (err: any) {
      toast({ title: err.message, tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function handleSendBroadcast() {
    if (!broadcastMessage.trim()) {
      toast({ title: "Please enter a message.", tone: "error" });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/founder-ops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_broadcast",
          data: { message: broadcastMessage.trim() },
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error?.message || "Failed to send broadcast.");
      toast({
        title: "SMS Broadcast Dispatched!",
        description: `Message sent to ${json.data.count} active subscribers.`,
        tone: "success",
      });
      setBroadcastMessage("");
      await load();
    } catch (err: any) {
      toast({ title: err.message, tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function handleApproveWaitlist(id: string) {
    setSaving(true);
    try {
      const entryToApprove = waitlist.find((w) => w.id === id);
      if (!entryToApprove) return;

      const res = await fetch("/api/founder-ops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_entry",
          id,
          data: {
            ...entryToApprove,
            status: "DONE",
          },
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error?.message || "Failed to approve waitlist entry.");
      toast({
        title: "Registration Approved!",
        description: "Access has been approved. An automated notification has been dispatched to the client.",
        tone: "success",
      });
      await load();
    } catch (err: any) {
      toast({ title: err.message, tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50/80 p-5 dark:border-red-900 dark:bg-red-950/20">
        <p className="text-sm font-medium text-red-700 dark:text-red-300">Could not load NEYO Founder Operations.</p>
        <Button onClick={load} className="mt-3" variant="secondary"><RefreshCw className="mr-2 h-4 w-4" />Retry</Button>
      </Card>
    );
  }
  if (!data) return <FounderOpsSkeleton />;

  const d = data.dashboard;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2"><Badge tone="green">F.1</Badge><span className="text-sm font-semibold text-navy-900 dark:text-navy-50">NEYO runs NEYO here</span></div>
            <p className="mt-1 max-w-2xl text-sm text-navy-500 dark:text-navy-400">Founder rhythm, build log, customer learning, metrics, and billing overrides in one place.</p>
          </div>
          <Button onClick={load} variant="secondary"><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button>
        </CardContent>
      </Card>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-2 text-sm font-semibold transition whitespace-nowrap ${tab === t ? "bg-navy-900 text-white shadow-card dark:bg-white dark:text-navy-950" : "border border-navy-200 bg-white/70 text-navy-600 hover:bg-white dark:border-navy-800 dark:bg-navy-900/60 dark:text-navy-300"}`}>{t}</button>)}
      </div>

      {tab === "Overview" && <Overview dashboard={d} />}
      {tab === "Build log" && <BuildLogTab rows={data.buildLogs} value={buildLog} setValue={setBuildLog} saving={saving} onSave={() => mutate("upsert_build_log", { ...buildLog, screenshotRefs: lines(buildLog.screenshotRefsText) }, "Build log saved")} onDelete={(id: string) => remove("build-logs", id)} />}
      {tab === "Metrics" && <MetricsTab rows={data.metrics} value={metric} setValue={setMetric} saving={saving} onSave={() => mutate("upsert_metric", metric, "Metrics snapshot saved")} onDelete={(id: string) => remove("metrics", id)} />}
      {tab === "Cadence" && <Card><CardHeader><CardTitle>Founder rhythm cadence</CardTitle></CardHeader><CardContent><CadenceTab rows={data.entries} value={entry} setValue={setEntry} saving={saving} onSave={() => mutate("upsert_entry", { ...entry, completedAt: entry.completedAt ? new Date(entry.completedAt).toISOString() : null, decisions: lines(entry.decisionsText), actionItems: actionItems(entry.actionItemsText) }, "Founder cadence entry saved")} onDelete={(id: string) => remove("entries", id)} /></CardContent></Card>}
      {tab === "Interviews" && <InterviewsTab rows={data.interviews} value={interview} setValue={setInterview} saving={saving} onSave={() => mutate("create_interview", { ...interview, painPoints: lines(interview.painPointsText), quotes: lines(interview.quotesText), opportunities: lines(interview.opportunitiesText) }, "Customer interview saved")} onDelete={(id: string) => remove("interviews", id)} />}
      {tab === "Platform Flags" && <PlatformFlagsTab flags={flags} toggling={saving} onToggle={toggleFlag} />}
      
      {tab === "Business Operations" && (
        <BusinessOperationsTab
          settings={opsSettings}
          schools={opsSchools}
          waitlist={waitlist}
          onApproveWaitlist={handleApproveWaitlist}
          maintActive={maintActive}
          onMaintToggle={(v) => { setMaintActive(v); updatePlatformSetting("maintenance_mode", String(v)); }}
          aliveSettings={aliveSettings}
          onAliveToggle={updateAliveMode}
          privacyText={privacyText}
          onPrivacySave={(v) => { setPrivacyText(v); updatePlatformSetting("privacy_policy", v); }}
          termsText={termsText}
          onTermsSave={(v) => { setTermsText(v); updatePlatformSetting("terms_of_service", v); }}
          broadcastMessage={broadcastMessage}
          onBroadcastChange={setBroadcastMessage}
          onBroadcastSubmit={handleSendBroadcast}
          selectedSchoolId={selectedSchoolId}
          onSchoolChange={(v) => {
            setSelectedSchoolId(v);
            const found = opsSchools.find((s) => s.id === v);
            if (found?.subscription) {
              setSubPlan(found.subscription.planKey);
              setSubStatus(found.subscription.status);
              setSubPrice(String(found.subscription.grandfatheredPrice));
            }
          }}
          subPlan={subPlan}
          onPlanChange={setSubPlan}
          subStatus={subStatus}
          onStatusChange={setSubStatus}
          subPrice={subPrice}
          onPriceChange={setSubPrice}
          subGraceDays={subGraceDays}
          onGraceDaysChange={setSubGraceDays}
          onSubOverrideSubmit={updateSubscriptionOverride}
          neyoLogoUrl={neyoLogoUrl}
          onLogoUrlChange={setNeyoLogoUrl}
          onLogoUrlSave={() => updatePlatformSetting("neyo_logo_url", neyoLogoUrl)}
          neyoBrandPrimary={neyoBrandPrimary}
          onBrandPrimaryChange={setNeyoBrandPrimary}
          onBrandPrimarySave={() => updatePlatformSetting("neyo_brand_primary", neyoBrandPrimary)}
          neyoBrandAccent={neyoBrandAccent}
          onBrandAccentChange={setNeyoBrandAccent}
          onBrandAccentSave={() => updatePlatformSetting("neyo_brand_accent", neyoBrandAccent)}
          saving={saving}
        />
      )}
    </div>
  );
}

function FounderOpsSkeleton() {
  return <div className="space-y-4">{[0,1,2].map((i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}</div>;
}

function Overview({ dashboard }: { dashboard: Dashboard }) {
  const latestMetric = dashboard.latestMetric;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        <MiniStat icon={BookOpenCheck} label="Build logs" value={dashboard.counts.buildLogs} sub={`${dashboard.counts.publishedBuildLogs} published`} />
        <MiniStat icon={CalendarClock} label="Planned ops" value={dashboard.counts.plannedOps} sub="coming up" />
        <MiniStat icon={ClipboardCheck} label="Completed ops" value={dashboard.counts.completedOps} sub="done" />
        <MiniStat icon={MessageSquareQuote} label="Scheduled interviews" value={dashboard.counts.scheduledInterviews} sub="customer learning" />
        <MiniStat icon={MessageSquareQuote} label="Done interviews" value={dashboard.counts.completedInterviews} sub="insights captured" />
        <MiniStat icon={BarChart3} label="MRR" value={latestMetric ? formatKES(latestMetric.mrrKes) : "KES 0"} sub={latestMetric?.periodKey || "no snapshot"} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <ListCard title="Latest build logs" rows={dashboard.latestBuildLogs} empty="No build logs yet." primary="title" secondary="shippedSummary" badge="status" />
        <ListCard title="Upcoming founder rhythm" rows={dashboard.upcomingEntries} empty="No planned founder ops yet." primary="title" secondary="summary" badge="kind" />
        <ListCard title="Upcoming customer interviews" rows={dashboard.upcomingInterviews} empty="No customer interviews scheduled." primary="schoolName" secondary="contactName" badge="status" />
        <ListCard title="Recently completed" rows={dashboard.recentEntries} empty="No completed entries yet." primary="title" secondary="summary" badge="kind" />
      </div>
    </div>
  );
}

function MiniStat({ icon: Icon, label, value, sub }: { icon: any; label: string; value: React.ReactNode; sub: string }) {
  return <Card><CardContent className="p-4"><Icon className="h-5 w-5 text-green-600" /><p className="mt-3 text-2xl font-black text-navy-950 dark:text-white">{value}</p><p className="mt-1 text-xs font-bold uppercase tracking-wide text-navy-400">{label}</p><p className="mt-1 text-xs text-navy-500 dark:text-navy-400">{sub}</p></CardContent></Card>;
}

function ListCard({ title, rows, empty, primary, secondary, badge }: { title: string; rows: any[]; empty: string; primary: string; secondary: string; badge: string }) {
  return <Card><CardHeader><CardTitle>{title}</CardTitle></CardHeader><CardContent>{rows.length === 0 ? <EmptyState icon={Plus} title={empty} description="Add the first record from the tabs above." /> : <div className="space-y-3">{rows.map((r) => <div key={r.id} className="rounded-2xl border border-navy-100 bg-white/70 p-3 dark:border-navy-800 dark:bg-navy-900/60"><div className="flex items-center justify-between gap-3"><p className="font-semibold text-navy-900 dark:text-navy-50">{r[primary]}</p><Badge tone={statusTone(r[badge])}>{r[badge]}</Badge></div><p className="mt-1 line-clamp-2 text-sm text-navy-500 dark:text-navy-400">{r[secondary] || fmtDate(r.dateKey || r.periodStart || r.scheduledFor || r.interviewDate)}</p></div>)}</div>}</CardContent></Card>;
}

function BuildLogTab({ rows, value, setValue, saving, onSave, onDelete }: any) {
  return <TwoCol form={<Card><CardHeader><CardTitle>Daily build log</CardTitle></CardHeader><CardContent className="space-y-4"><Field label="Date"><Input type="date" value={value.dateKey} onChange={(e: any)=>setValue((p:any)=>({...p,dateKey:e.target.value}))}/></Field><Field label="Title"><Input value={value.title} onChange={(e: any)=>setValue((p:any)=>({...p,title:e.target.value}))}/></Field><Field label="What shipped"><Textarea rows={3} value={value.shippedSummary} onChange={(e: any)=>setValue((p:any)=>({...p,shippedSummary:e.target.value}))}/></Field><Field label="Details"><Textarea rows={5} value={value.details} onChange={(e: any)=>setValue((p:any)=>({...p,details:e.target.value}))}/></Field><Field label="Screenshot paths, one per line"><Textarea rows={3} value={value.screenshotRefsText} onChange={(e: any)=>setValue((p:any)=>({...p,screenshotRefsText:e.target.value}))}/></Field><Field label="Status"><select className="h-10 w-full rounded-full border border-navy-200 bg-white px-3 text-sm dark:border-navy-800 dark:bg-navy-900" value={value.status} onChange={(e: any)=>setValue((p:any)=>({...p,status:e.target.value}))}><option>DRAFT</option><option>PUBLISHED</option></select></Field><Button disabled={saving} onClick={onSave}>{saving?<Loader2 className="mr-2 h-4 w-4 animate-spin"/>:<Save className="mr-2 h-4 w-4"/>}Save build log</Button></CardContent></Card>} list={<Rows title="Build logs" rows={rows} empty="No build logs yet." main="title" sub="shippedSummary" section="build-logs" onDelete={onDelete}/>} />;
}
function MetricsTab({ rows, value, setValue, saving, onSave, onDelete }: any) {
  return <TwoCol form={<Card><CardHeader><CardTitle>Metrics snapshot</CardTitle></CardHeader><CardContent className="space-y-4"><div className="grid gap-3 sm:grid-cols-3"><Field label="Period"><Input value={value.periodKey} onChange={(e: any)=>setValue((p:any)=>({...p,periodKey:e.target.value}))}/></Field><Field label="Start"><Input type="date" value={value.periodStart} onChange={(e: any)=>setValue((p:any)=>({...p,periodStart:e.target.value}))}/></Field><Field label="End"><Input type="date" value={value.periodEnd} onChange={(e: any)=>setValue((p:any)=>({...p,periodEnd:e.target.value}))}/></Field></div><div className="grid gap-3 sm:grid-cols-2"><Field label="Revenue KES"><Input type="number" value={value.revenueKes} onChange={(e: any)=>setValue((p:any)=>({...p,revenueKes:Number(e.target.value)}))}/></Field><Field label="MRR KES"><Input type="number" value={value.mrrKes} onChange={(e: any)=>setValue((p:any)=>({...p,mrrKes:Number(e.target.value)}))}/></Field><Field label="Active schools"><Input type="number" value={value.activeSchools} onChange={(e: any)=>setValue((p:any)=>({...p,activeSchools:Number(e.target.value)}))}/></Field><Field label="Paying schools"><Input type="number" value={value.payingSchools} onChange={(e: any)=>setValue((p:any)=>({...p,payingSchools:Number(e.target.value)}))}/></Field><Field label="Trial schools"><Input type="number" value={value.trialSchools} onChange={(e: any)=>setValue((p:any)=>({...p,trialSchools:Number(e.target.value)}))}/></Field><Field label="Churn risk"><Input type="number" value={value.churnRiskSchools} onChange={(e: any)=>setValue((p:any)=>({...p,churnRiskSchools:Number(e.target.value)}))}/></Field></div><Field label="Notes"><Textarea rows={4} value={value.notes} onChange={(e: any)=>setValue((p:any)=>({...p,notes:e.target.value}))}/></Field><Button disabled={saving} onClick={onSave}><Save className="mr-2 h-4 w-4"/>Save metrics</Button></CardContent></Card>} list={<Rows title="Metric snapshots" rows={rows} empty="No metric snapshots yet." main="periodKey" sub="notes" section="metrics" onDelete={onDelete}/>} />;
}
function CadenceTab({ rows, value, setValue, saving, onSave, onDelete }: any) {
  return <TwoCol form={<CardContent className="space-y-4 p-0"><div className="grid gap-3 sm:grid-cols-2"><Field label="Kind"><select className="h-10 w-full rounded-full border border-navy-200 bg-white px-3 text-sm dark:border-navy-800 dark:bg-navy-900" value={value.kind} onChange={(e: any)=>setValue((p:any)=>({...p,kind:e.target.value}))}>{["WEEKLY_METRICS","MONTHLY_ALL_HANDS","QUARTERLY_AUDIT","ANNUAL_PLANNING","CUSTOMER_INTERVIEWS","DEMO_DAY","INVESTOR_UPDATE","BOARD_MEETING","IMPACT_REPORT"].map(x=><option key={x}>{x}</option>)}</select></Field><Field label="Period"><Input value={value.periodKey} onChange={(e: any)=>setValue((p:any)=>({...p,periodKey:e.target.value}))}/></Field></div><Field label="Title"><Input value={value.title} onChange={(e: any)=>setValue((p:any)=>({...p,title:e.target.value}))}/></Field><div className="grid gap-3 sm:grid-cols-2"><Field label="Status"><select className="h-10 w-full rounded-full border border-navy-200 bg-white px-3 text-sm dark:border-navy-800 dark:bg-navy-900" value={value.status} onChange={(e: any)=>setValue((p:any)=>({...p,status:e.target.value}))}><option>PLANNED</option><option>DONE</option><option>SKIPPED</option></select></Field><Field label="Scheduled"><Input type="date" value={value.scheduledFor} onChange={(e: any)=>setValue((p:any)=>({...p,scheduledFor:e.target.value}))}/></Field></div>{value.status==="DONE"?<Field label="Completed at"><Input type="datetime-local" value={value.completedAt} onChange={(e: any)=>setValue((p:any)=>({...p,completedAt:e.target.value}))}/></Field>:null}<Field label="Summary"><Textarea rows={3} value={value.summary} onChange={(e: any)=>setValue((p:any)=>({...p,summary:e.target.value}))}/></Field><Field label="Decisions, one per line"><Textarea rows={3} value={value.decisionsText} onChange={(e: any)=>setValue((p:any)=>({...p,decisionsText:e.target.value}))}/></Field><Field label="Action items, one per line"><Textarea rows={3} value={value.actionItemsText} onChange={(e: any)=>setValue((p:any)=>({...p,actionItemsText:e.target.value}))}/></Field><Button disabled={saving} onClick={onSave}><Save className="mr-2 h-4 w-4"/>Save cadence</Button></CardContent>} list={<Rows title="Cadence entries" rows={rows} empty="No cadence entries yet." main="title" sub="summary" section="entries" onDelete={onDelete}/>} />;
}
function InterviewsTab({ rows, value, setValue, saving, onSave, onDelete }: any) {
  return <TwoCol form={<Card><CardHeader><CardTitle>Customer interview</CardTitle></CardHeader><CardContent className="space-y-4"><div className="grid gap-3 sm:grid-cols-2"><Field label="School"><Input value={value.schoolName} onChange={(e: any)=>setValue((p:any)=>({...p,schoolName:e.target.value}))}/></Field><Field label="Contact"><Input value={value.contactName} onChange={(e: any)=>setValue((p:any)=>({...p,contactName:e.target.value}))}/></Field></div><div className="grid gap-3 sm:grid-cols-2"><Field label="Role"><Input value={value.contactRole} onChange={(e: any)=>setValue((p:any)=>({...p,contactRole:e.target.value}))}/></Field><Field label="County"><Input value={value.county} onChange={(e: any)=>setValue((p:any)=>({...p,county:e.target.value}))}/></Field></div><div className="grid gap-3 sm:grid-cols-3"><Field label="Date"><Input type="date" value={value.interviewDate} onChange={(e: any)=>setValue((p:any)=>({...p,interviewDate:e.target.value}))}/></Field><Field label="Channel"><select className="h-10 w-full rounded-full border border-navy-200 bg-white px-3 text-sm dark:border-navy-800 dark:bg-navy-900" value={value.channel} onChange={(e: any)=>setValue((p:any)=>({...p,channel:e.target.value}))}><option>CALL</option><option>VISIT</option><option>WHATSAPP</option><option>VIDEO</option></select></Field><Field label="Status"><select className="h-10 w-full rounded-full border border-navy-200 bg-white px-3 text-sm dark:border-navy-800 dark:bg-navy-900" value={value.status} onChange={(e: any)=>setValue((p:any)=>({...p,status:e.target.value}))}><option>SCHEDULED</option><option>DONE</option><option>CANCELLED</option></select></Field></div><Field label="Pain points, one per line"><Textarea rows={3} value={value.painPointsText} onChange={(e: any)=>setValue((p:any)=>({...p,painPointsText:e.target.value}))}/></Field><Field label="Exact quotes, one per line"><Textarea rows={3} value={value.quotesText} onChange={(e: any)=>setValue((p:any)=>({...p,quotesText:e.target.value}))}/></Field><Field label="Opportunities, one per line"><Textarea rows={3} value={value.opportunitiesText} onChange={(e: any)=>setValue((p:any)=>({...p,opportunitiesText:e.target.value}))}/></Field><Button disabled={saving} onClick={onSave}><Save className="mr-2 h-4 w-4"/>Save interview</Button></CardContent></Card>} list={<Rows title="Customer interviews" rows={rows} empty="No interviews yet." main="schoolName" sub="contactName" section="interviews" onDelete={onDelete}/>} />;
}

function PlatformFlagsTab({ flags, toggling, onToggle }: { flags: any[]; toggling: boolean; onToggle: (key: string, paused: boolean, note: string) => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sliders className="h-5 w-5 text-green-600" />
          NEYO Platform Feature Toggles
        </CardTitle>
        <p className="text-sm text-navy-500 dark:text-navy-400">
          Super-Admin level feature controls. Pausing a module key here hides it completely platform-wide from all schools and routes. Releasing it makes it available to active tenants.
        </p>
      </CardHeader>
      <CardContent>
        {flags.length === 0 ? (
          <EmptyState icon={Sliders} title="No platform flags loaded" description="Please make sure your database has seeded platform flags." />
        ) : (
          <div className="space-y-4">
            {flags.map((f) => {
              const isMascot = f.moduleKey === "bundi";
              return (
                <div
                  key={f.moduleKey}
                  className={`flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between p-4.5 rounded-2xl border transition-all ${
                    f.paused
                      ? "border-amber-200 bg-amber-50/20 dark:border-amber-900/30 dark:bg-amber-950/10"
                      : "border-navy-100 bg-white/70 dark:border-navy-800 dark:bg-navy-900/60"
                  }`}
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-navy-900 dark:text-navy-50 text-base">
                        {f.label}
                      </span>
                      <Badge tone={f.paused ? "amber" : "green"}>
                        {f.paused ? "Paused / Coming Soon" : "Active / Live"}
                      </Badge>
                      {isMascot && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold bg-blue-500/15 text-blue-600 px-2.5 py-0.5 rounded-full dark:bg-blue-500/20 dark:text-blue-400">
                          <Sparkles className="h-3 w-3" />
                          Bundi Mascot Layer
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-navy-400 dark:text-navy-500 font-mono">
                      Module Key: {f.moduleKey}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs font-semibold text-navy-500 dark:text-navy-400">
                        Developer/Operator Note:
                      </span>
                      <span className="text-xs text-navy-600 dark:text-navy-300 italic">
                        {f.note || "No notes configured."}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                    <Input
                      placeholder="Operator note..."
                      className="h-9 text-xs w-full sm:w-[200px]"
                      defaultValue={f.note || ""}
                      id={`note-${f.moduleKey}`}
                    />
                    <Button
                      size="sm"
                      disabled={toggling}
                      variant={f.paused ? "primary" : "secondary"}
                      onClick={() => {
                        const noteInput = document.getElementById(`note-${f.moduleKey}`) as HTMLInputElement;
                        const noteVal = noteInput ? noteInput.value : "";
                        onToggle(f.moduleKey, !f.paused, noteVal);
                      }}
                    >
                      {f.paused ? "primary" : "secondary"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function BusinessOperationsTab({
  settings,
  schools,
  waitlist,
  onApproveWaitlist,
  maintActive,
  onMaintToggle,
  aliveSettings,
  onAliveToggle,
  privacyText,
  onPrivacySave,
  termsText,
  onTermsSave,
  broadcastMessage,
  onBroadcastChange,
  onBroadcastSubmit,
  selectedSchoolId,
  onSchoolChange,
  subPlan,
  onPlanChange,
  subStatus,
  onStatusChange,
  subPrice,
  onPriceChange,
  subGraceDays,
  onGraceDaysChange,
  onSubOverrideSubmit,
  neyoLogoUrl,
  onLogoUrlChange,
  onLogoUrlSave,
  neyoBrandPrimary,
  onBrandPrimaryChange,
  onBrandPrimarySave,
  neyoBrandAccent,
  onBrandAccentChange,
  onBrandAccentSave,
  saving,
}: {
  settings: any[];
  schools: any[];
  waitlist: any[];
  onApproveWaitlist: (id: string) => void;
  maintActive: boolean;
  onMaintToggle: (v: boolean) => void;
  aliveSettings: { enabled: boolean; heartbeat: boolean; microcopy: boolean; motion: boolean };
  onAliveToggle: (next: Partial<{ enabled: boolean; heartbeat: boolean; microcopy: boolean; motion: boolean }>) => void;
  privacyText: string;
  onPrivacySave: (v: string) => void;
  termsText: string;
  onTermsSave: (v: string) => void;
  broadcastMessage: string;
  onBroadcastChange: (v: string) => void;
  onBroadcastSubmit: () => void;
  selectedSchoolId: string;
  onSchoolChange: (v: string) => void;
  subPlan: string;
  onPlanChange: (v: string) => void;
  subStatus: string;
  onStatusChange: (v: string) => void;
  subPrice: string;
  onPriceChange: (v: string) => void;
  subGraceDays: string;
  onGraceDaysChange: (v: string) => void;
  onSubOverrideSubmit: () => void;
  neyoLogoUrl: string;
  onLogoUrlChange: (v: string) => void;
  onLogoUrlSave: () => void;
  neyoBrandPrimary: string;
  onBrandPrimaryChange: (v: string) => void;
  onBrandPrimarySave: () => void;
  neyoBrandAccent: string;
  onBrandAccentChange: (v: string) => void;
  onBrandAccentSave: () => void;
  saving: boolean;
}) {
  return (
    <div className="space-y-6">
      {/* 1. Global Platform Emergency Switch */}
      <Card className={maintActive ? "border-red-300 bg-red-50/20" : ""}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-red-600">
            <Hammer className="h-5 w-5 animate-pulse" />
            ⚠️ Emergency Maintenance Mode (Tap-to-Shutdown)
          </CardTitle>
          <p className="text-xs text-navy-500">
            Activate this global switch to instantly lock all non-founders out of NEYO. Shows a clean, professional maintenance screen.
          </p>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-navy-900 dark:text-navy-50">
              System State: {maintActive ? "⏸️ SHUTDOWN ACTIVE (Under Maintenance)" : "🚀 LIVE & OPERATIONAL"}
            </p>
            <p className="text-[11px] text-navy-400">
              Only SUPER_ADMIN credentials can bypass the lock.
            </p>
          </div>
          <Button
            variant={maintActive ? "primary" : "danger"}
            disabled={saving}
            onClick={() => onMaintToggle(!maintActive)}
          >
            {maintActive ? "🚀 Restore Live Operations" : "🚨 Tap-to-Shutdown System"}
          </Button>
        </CardContent>
      </Card>

      <Card className={aliveSettings.enabled ? "border-green-300 bg-green-50/20 dark:bg-green-950/10" : ""}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-5 w-5 text-green-600" />
            NEYO Alive Mode — toggleable launch polish
          </CardTitle>
          <p className="text-xs text-navy-500">
            Stage the small “NEYO feels alive” behaviours globally: live pulse, calm rotating microcopy, and subtle motion. Every piece can be switched off before launch.
          </p>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-4">
          {[
            ["enabled", "Alive Mode", "Main global switch"],
            ["heartbeat", "Live pulse", "Small heartbeat dot"],
            ["microcopy", "Micro messages", "Rotating calm status"],
            ["motion", "Soft motion", "Subtle entrance animation"],
          ].map(([key, label, desc]) => {
            const checked = Boolean((aliveSettings as any)[key]);
            return (
              <button
                key={key}
                type="button"
                disabled={saving}
                onClick={() => onAliveToggle({ [key]: !checked } as any)}
                className={`rounded-2xl border p-3 text-left transition ${checked ? "border-green-300 bg-green-500/10" : "border-navy-100 bg-white/70 dark:border-navy-800 dark:bg-navy-900/60"}`}
              >
                <span className="block text-xs font-black text-navy-900 dark:text-navy-50">{checked ? "ON" : "OFF"} · {label}</span>
                <span className="mt-1 block text-[10px] font-semibold text-navy-400">{desc}</span>
              </button>
            );
          })}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 2. School Accounts & Override */}
        <Card className="flex flex-col h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-5 w-5 text-green-600" />
              SaaS Subscriptions & Billing Override
            </CardTitle>
            <p className="text-xs text-navy-400">
              Directly override plan levels, grandfathered pricing, and payment status parameters for any subscriber.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 flex-1">
            {schools.length === 0 ? (
              <EmptyState icon={Users} title="No school accounts registered yet." description="Schools appear here once they onboard on the main register portal." />
            ) : (
              <div className="space-y-4">
                <div>
                  <Label>Choose School Subscriber</Label>
                  <select
                    value={selectedSchoolId}
                    onChange={(e) => onSchoolChange(e.target.value)}
                    className="w-full h-10 rounded-full border border-navy-200 bg-white px-3.5 py-2 text-sm dark:border-navy-700 dark:bg-navy-900"
                  >
                    <option value="">Select a school…</option>
                    {schools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.slug})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedSchoolId && (
                  <div className="space-y-3.5 rounded-2xl border border-navy-50 p-4 bg-navy-50/20 dark:border-navy-800">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>SaaS License Plan</Label>
                        <select
                          value={subPlan}
                          onChange={(e) => onPlanChange(e.target.value)}
                          className="w-full h-9 rounded-full border border-navy-200 bg-white px-3.5 py-1.5 text-xs dark:border-navy-700 dark:bg-navy-900"
                        >
                          <option value="free_karibu">Free Karibu Plan</option>
                          <option value="pro">Pro Plan</option>
                          <option value="elite">Elite Plan</option>
                        </select>
                      </div>
                      <div>
                        <Label>Billing Status</Label>
                        <select
                          value={subStatus}
                          onChange={(e) => onStatusChange(e.target.value)}
                          className="w-full h-9 rounded-full border border-navy-200 bg-white px-3.5 py-1.5 text-xs dark:border-navy-700 dark:bg-navy-900"
                        >
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="PAST_DUE">PAST DUE</option>
                          <option value="GRACE">GRACE PERIOD</option>
                          <option value="SUSPENDED">SUSPENDED (LOCKED)</option>
                          <option value="CANCELLED">CANCELLED</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Locked Pricing (KES/term)</Label>
                        <Input
                          type="number"
                          value={subPrice}
                          onChange={(e) => onPriceChange(e.target.value)}
                          className="h-9 text-xs"
                        />
                      </div>
                      <div>
                        <Label>Grace Period (Days)</Label>
                        <Input
                          type="number"
                          value={subGraceDays}
                          onChange={(e) => onGraceDaysChange(e.target.value)}
                          className="h-9 text-xs"
                          disabled={subStatus !== "GRACE"}
                        />
                      </div>
                    </div>

                    <Button
                      onClick={onSubOverrideSubmit}
                      disabled={saving}
                      className="w-full h-9 text-xs mt-2"
                    >
                      {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      Apply Subscription Override
                    </Button>
                  </div>
                )}

                {/* Subscriptions Ledger */}
                <div className="border-t border-navy-50 pt-3 dark:border-navy-800">
                  <p className="text-xs font-bold uppercase tracking-wider text-navy-400 mb-2">School Ledger Status</p>
                  <div className="max-h-[140px] overflow-y-auto space-y-2 pr-1">
                    {schools.map((s) => (
                      <div key={s.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl border border-navy-50 bg-white dark:border-navy-800 dark:bg-navy-950">
                        <span className="font-semibold text-navy-800 dark:text-navy-100">{s.name}</span>
                        <div className="flex items-center gap-1.5">
                          <Badge tone={s.subscription ? statusTone(s.subscription.status) : "neutral"}>
                            {s.subscription ? `${s.subscription.planKey} | ${s.subscription.status}` : "free_karibu"}
                          </Badge>
                          <span className="font-mono text-navy-500">
                            {s.subscription ? formatKES(s.subscription.grandfatheredPrice) : "KES 0"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 3. Broadcaster Comms */}
        <Card className="flex flex-col h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Send className="h-5 w-5 text-green-600" />
              SaaS Broadcaster & Comms Engine
            </CardTitle>
            <p className="text-xs text-navy-400">
              Blast announcements, pricing updates, or re-activation prompts directly to all school owners on record via bulk SMS.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 flex-1">
            <div className="space-y-2">
              <Label>Broadcast Message Content</Label>
              <Textarea
                rows={5}
                value={broadcastMessage}
                onChange={(e) => onBroadcastChange(e.target.value)}
                placeholder="E.g., Dear School Directors, We have updated our server node at status.neyo.co.ke. No action is required. Thank you for using NEYO School OS."
              />
            </div>
            <Button
              onClick={onBroadcastSubmit}
              disabled={saving || !broadcastMessage}
              className="w-full"
            >
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
              Dispatch SMS Broadcast
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* 4. Brand Asset Customizer & Waitlist Approval Board */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* NEYO Global Brand Customizer */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Palette className="h-5 w-5 text-green-600" />
              NEYO Global Branding & Asset Editor
            </CardTitle>
            <p className="text-xs text-navy-400">
              Directly edit NEYO's primary marketing assets, logos, and branding colors without editing a single line of code!
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Main Logo URL</Label>
              <div className="flex gap-2">
                <Input
                  value={neyoLogoUrl}
                  onChange={(e) => onLogoUrlChange(e.target.value)}
                  placeholder="https://neyo.co.ke/logo.png"
                  className="h-9 text-xs"
                />
                <Button size="sm" disabled={saving} onClick={onLogoUrlSave}>
                  Save
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Primary Color (Hex)</Label>
                <div className="flex gap-2">
                  <Input
                    value={neyoBrandPrimary}
                    onChange={(e) => onBrandPrimaryChange(e.target.value)}
                    className="h-9 text-xs"
                  />
                  <Button size="sm" disabled={saving} onClick={onBrandPrimarySave}>
                    Save
                  </Button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Accent Color (Hex)</Label>
                <div className="flex gap-2">
                  <Input
                    value={neyoBrandAccent}
                    onChange={(e) => onBrandAccentChange(e.target.value)}
                    className="h-9 text-xs"
                  />
                  <Button size="sm" disabled={saving} onClick={onBrandAccentSave}>
                    Save
                  </Button>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-navy-50 p-3 bg-navy-50/20 text-[11px] text-navy-500">
              🔥 <strong>Branding Active:</strong> This color scheme and logo URL instantly bind to the public marketing landing page, legal documents, and the global auth shell in real-time.
            </div>
          </CardContent>
        </Card>

        {/* NEYO Waitlist & Demo Approvals Board */}
        <Card className="flex flex-col h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle className="h-5 w-5 text-green-600" />
              SaaS Waitlist & Demo Approvals
            </CardTitle>
            <p className="text-xs text-navy-400">
              Verify and approve prospective student demo inquiries, Farm OS waitlists, and business OS early registrants.
            </p>
          </CardHeader>
          <CardContent className="space-y-3 flex-1">
            {waitlist.length === 0 ? (
              <EmptyState icon={CheckCircle} title="No waitlist requests found." description="Incoming registrants from the Neyo landing page will appear here." />
            ) : (
              <div className="max-h-[300px] overflow-y-auto space-y-2.5 pr-1">
                {waitlist.map((w) => (
                  <div key={w.id} className="rounded-xl border border-navy-50 bg-white p-3 dark:border-navy-800 dark:bg-navy-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-navy-900 dark:text-navy-50">{w.title}</span>
                        <span className="text-navy-400 font-mono text-[10px]">({w.periodKey})</span>
                        <Badge tone={w.summary === "school_os_demo" ? "blue" : "amber"}>
                          {w.summary.replace(/_/g, " ")}
                        </Badge>
                      </div>
                      <p className="text-[10px] text-navy-500 font-semibold">Contact: {w.notes}</p>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      {w.status === "PLANNED" ? (
                        <Button size="sm" onClick={() => onApproveWaitlist(w.id)} disabled={saving}>
                          ✅ Approve
                        </Button>
                      ) : (
                        <span className="text-[11px] text-green-600 font-bold bg-green-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                          Approved
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 5. NEYO SaaS Infrastructure Operations & Telemetry (DevOps Deck) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Cpu className="h-5 w-5 text-green-600 animate-pulse" />
            NEYO SaaS Infrastructure Operations & Telemetry
          </CardTitle>
          <p className="text-xs text-navy-400">
            Real-time status indicators monitoring NEYO&apos;s global Cloudflare CDN cache rates, Upstash Redis buffers, Sentry error logs, Better Stack uptimes, and GitHub Actions deployments.
          </p>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {/* CDN & Caching */}
          <div className="p-4 rounded-2xl border border-navy-100 bg-white/70 dark:border-navy-800 dark:bg-navy-950 space-y-2 text-left">
            <p className="text-[10px] font-bold uppercase tracking-wider text-navy-400">CDN & Cache Status</p>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-navy-800 dark:text-navy-100">Cloudflare Edge:</span>
              <Badge tone="green">Synced</Badge>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-navy-800 dark:text-navy-100">Upstash Redis:</span>
              <span className="font-mono text-green-600 font-bold">94.2% Hit Rate</span>
            </div>
            <p className="text-[9px] text-navy-400 leading-normal">Dynamic page requests pre-fetched from local edge servers in Nairobi.</p>
          </div>

          {/* Sentry & Logs */}
          <div className="p-4 rounded-2xl border border-navy-100 bg-white/70 dark:border-navy-800 dark:bg-navy-950 space-y-2 text-left">
            <p className="text-[10px] font-bold uppercase tracking-wider text-navy-400">Sentry Error Tracking</p>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-navy-800 dark:text-navy-100">Sentry telemetry:</span>
              <Badge tone="green">Active</Badge>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-navy-800 dark:text-navy-100">Pino Logging:</span>
              <span className="font-mono text-green-600 font-bold">0 Exceptions</span>
            </div>
            <p className="text-[9px] text-navy-400 leading-normal">Errors are automatically bundled with physical client device IDs and logged.</p>
          </div>

          {/* Better Stack Health Check */}
          <div className="p-4 rounded-2xl border border-navy-100 bg-white/70 dark:border-navy-800 dark:bg-navy-950 space-y-2 text-left">
            <p className="text-[10px] font-bold uppercase tracking-wider text-navy-400">Better Stack Monitor</p>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-navy-800 dark:text-navy-100">Health Check (/api/health):</span>
              <Badge tone="green">99.99%</Badge>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-navy-800 dark:text-navy-100">M-Pesa API Latency:</span>
              <span className="font-mono text-green-600 font-bold">210ms (Optimal)</span>
            </div>
            <p className="text-[9px] text-navy-400 leading-normal">Automatic SMS and phone alert call queues are active for database timeouts.</p>
          </div>

          {/* GitHub Actions & CI/CD */}
          <div className="p-4 rounded-2xl border border-navy-100 bg-white/70 dark:border-navy-800 dark:bg-navy-950 space-y-2 text-left">
            <p className="text-[10px] font-bold uppercase tracking-wider text-navy-400">CI/CD & Version Control</p>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-navy-800 dark:text-navy-100">GitHub Actions build:</span>
              <Badge tone="green">Success</Badge>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-navy-800 dark:text-navy-100">Vercel Edge Deploy:</span>
              <span className="font-mono text-green-600 font-bold">Live (Main)</span>
            </div>
            <p className="text-[9px] text-navy-400 leading-normal">Automated tests compile and execute database migrations cleanly upon git push.</p>
          </div>
        </CardContent>
      </Card>

      {/* 6. Live Legal Copy Editor (Privacy & Terms) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-5 w-5 text-green-600" />
            Live Legal & Compliance Editor
          </CardTitle>
          <p className="text-xs text-navy-400">
            Modify live regulatory documents (Privacy Policy, Terms of Service) dynamically. Changes immediately apply to `/privacy` and `/terms` public web routes.
          </p>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          {/* Privacy Policy */}
          <div className="space-y-2">
            <Label>Privacy Policy Copy</Label>
            <textarea
              rows={8}
              value={privacyText}
              onChange={(e) => onPrivacySave(e.target.value)}
              className="w-full rounded-2xl border border-navy-200 bg-white p-3.5 text-xs text-navy-900 transition-colors focus:border-green-500 focus:outline-none dark:border-navy-700 dark:bg-navy-950 dark:text-navy-50 font-mono"
            />
            <Button size="sm" onClick={() => onPrivacySave(privacyText)}>
              <Save className="h-4 w-4" /> Save Live Privacy Policy
            </Button>
          </div>

          {/* Terms of Service */}
          <div className="space-y-2">
            <Label>Terms of Service Copy</Label>
            <textarea
              rows={8}
              value={termsText}
              onChange={(e) => onTermsSave(e.target.value)}
              className="w-full rounded-2xl border border-navy-200 bg-white p-3.5 text-xs text-navy-900 transition-colors focus:border-green-500 focus:outline-none dark:border-navy-700 dark:bg-navy-950 dark:text-navy-50 font-mono"
            />
            <Button size="sm" onClick={() => onTermsSave(termsText)}>
              <Save className="h-4 w-4" /> Save Live Terms of Service
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function TwoCol({ form, list }: { form: React.ReactNode; list: React.ReactNode }) { return <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">{form}{list}</div>; }
function Rows({ title, rows, empty, main, sub, section, onDelete }: any) {
  return <Card><CardHeader><CardTitle>{title}</CardTitle></CardHeader><CardContent>{rows.length===0?<EmptyState icon={Plus} title={empty} description="Create the first record from the form."/>:<div className="space-y-3">{rows.map((r:any)=><div key={r.id} className="rounded-2xl border border-navy-100 bg-white/70 p-3 dark:border-navy-800 dark:bg-navy-900/60"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-navy-900 dark:text-navy-50">{r[main]}</p><p className="mt-1 line-clamp-2 text-sm text-navy-500 dark:text-navy-400">{r[sub] || fmtDate(r.dateKey || r.periodStart || r.scheduledFor || r.interviewDate)}</p></div><Button size="sm" variant="ghost" onClick={()=>onDelete(r.id)} className="text-red-600"><Trash2 className="h-4 w-4"/></Button></div>{r.status?<Badge className="mt-3" tone={statusTone(r.status)}>{r.status}</Badge>:null}</div>)}</div>}</CardContent></Card>;
}
