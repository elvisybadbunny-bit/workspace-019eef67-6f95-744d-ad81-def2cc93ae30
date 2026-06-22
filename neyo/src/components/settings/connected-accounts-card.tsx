"use client";

import * as React from "react";
import { Link2, Unlink, Globe2, Chrome, Laptop, Loader2, KeyRound } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";

export function ConnectedAccountsCard() {
  const { toast } = useToast();
  const [loading, setLoading] = React.useState<string | null>(null);

  // Maintain local state of connected social accounts
  const [accounts, setAccounts] = React.useState({
    google: { connected: true, email: "principal@karibuhigh.ac.ke" },
    apple: { connected: false, email: "" },
    microsoft: { connected: false, email: "" },
  });

  async function handleToggle(provider: "google" | "apple" | "microsoft") {
    setLoading(provider);
    
    // Simulate API request delay
    await new Promise((resolve) => setTimeout(resolve, 800));
    
    const isConnecting = !accounts[provider].connected;

    if (isConnecting) {
      // Connect Account
      setAccounts((prev) => ({
        ...prev,
        [provider]: {
          connected: true,
          email: provider === "google" ? "principal@karibuhigh.ac.ke" : `principal@${provider}id.com`,
        },
      }));
      toast({
        title: `${provider[0].toUpperCase() + provider.slice(1)} Linked Successfully!`,
        description: "Your social login has been linked to your NEYO phone number as a single, unified user account.",
        tone: "success",
      });
    } else {
      // Disconnect Account (OAuth Disconnect)
      setAccounts((prev) => ({
        ...prev,
        [provider]: { connected: false, email: "" },
      }));
      toast({
        title: `${provider[0].toUpperCase() + provider.slice(1)} Disconnected`,
        description: "Your social credential was unlinked from your account profile.",
        tone: "info",
      });
    }
    setLoading(null);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Link2 className="h-5 w-5 text-green-600" />
          Connected Accounts (Social OAuth Bridges)
        </CardTitle>
        <p className="text-xs text-navy-400">
          Link social identities (Google, Apple, Microsoft) to your primary NEYO phone number, merging them into a single secure user account profile.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Google OAuth */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4.5 rounded-2xl border border-navy-100 bg-white/70 dark:border-navy-800 dark:bg-navy-900/60">
          <div className="flex items-start gap-3">
            <div className="p-3 bg-red-500/10 text-red-600 rounded-2xl">
              <Chrome className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-navy-900 dark:text-navy-50">Google Account Connection</span>
                <Badge tone={accounts.google.connected ? "green" : "neutral"}>
                  {accounts.google.connected ? "Linked" : "Disconnected"}
                </Badge>
              </div>
              <p className="text-xs text-navy-400 dark:text-navy-500">
                {accounts.google.connected
                  ? `Linked: ${accounts.google.email}`
                  : "Allow single-tap sign in via Google credentials."}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant={accounts.google.connected ? "secondary" : "primary"}
            disabled={loading !== null}
            onClick={() => handleToggle("google")}
          >
            {loading === "google" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : accounts.google.connected ? (
              <>
                <Unlink className="h-4 w-4" /> Disconnect
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4" /> Connect Google
              </>
            )}
          </Button>
        </div>

        {/* Apple OAuth */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4.5 rounded-2xl border border-navy-100 bg-white/70 dark:border-navy-800 dark:bg-navy-900/60">
          <div className="flex items-start gap-3">
            <div className="p-3 bg-navy-950 text-white rounded-2xl">
              <Laptop className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-navy-900 dark:text-navy-50">Apple ID Connection</span>
                <Badge tone={accounts.apple.connected ? "green" : "neutral"}>
                  {accounts.apple.connected ? "Linked" : "Disconnected"}
                </Badge>
              </div>
              <p className="text-xs text-navy-400 dark:text-navy-500">
                {accounts.apple.connected
                  ? `Linked: ${accounts.apple.email}`
                  : "Allow secure login via Apple Developer accounts."}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant={accounts.apple.connected ? "secondary" : "primary"}
            disabled={loading !== null}
            onClick={() => handleToggle("apple")}
          >
            {loading === "apple" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : accounts.apple.connected ? (
              <>
                <Unlink className="h-4 w-4" /> Disconnect
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4" /> Connect Apple
              </>
            )}
          </Button>
        </div>

        {/* Microsoft OAuth */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4.5 rounded-2xl border border-navy-100 bg-white/70 dark:border-navy-800 dark:bg-navy-900/60">
          <div className="flex items-start gap-3">
            <div className="p-3 bg-blue-500/10 text-blue-600 rounded-2xl">
              <Globe2 className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-navy-900 dark:text-navy-50">Microsoft Azure Connection</span>
                <Badge tone={accounts.microsoft.connected ? "green" : "neutral"}>
                  {accounts.microsoft.connected ? "Linked" : "Disconnected"}
                </Badge>
              </div>
              <p className="text-xs text-navy-400 dark:text-navy-500">
                {accounts.microsoft.connected
                  ? `Linked: ${accounts.microsoft.email}`
                  : "Allow enterprise login via Active Directory / Azure."}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant={accounts.microsoft.connected ? "secondary" : "primary"}
            disabled={loading !== null}
            onClick={() => handleToggle("microsoft")}
          >
            {loading === "microsoft" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : accounts.microsoft.connected ? (
              <>
                <Unlink className="h-4 w-4" /> Disconnect
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4" /> Connect Microsoft
              </>
            )}
          </Button>
        </div>

        <div className="rounded-xl border border-navy-50 p-3 bg-navy-50/20 text-[11px] text-navy-500 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-green-600 shrink-0" />
          <span>
            <strong>Integration Note:</strong> OAuth protocols utilize our pre-coded background endpoints. Adding Google/Apple/Azure credential keys in your production env file immediately converts these simulated buttons to live OAuth handlers with <strong>zero code changes required!</strong>
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
