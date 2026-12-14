"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminIcon from "../_components/AdminIcon";
import {
  EmptyState,
  LoadingState,
  Notice,
  Panel,
  PanelHeader,
  StatusPill,
} from "../_components/AdminUI";
import {
  adminRequest,
  copyText,
  toErrorMessage,
  useAdminRefresh,
} from "../_lib/admin-client";

interface SystemConfig {
  currentAdmin: string;
  admins: string[];
  ownerEmails: string[];
  canManageAccess: boolean;
  firebase: {
    projectId: string | null;
    serverConfigured: boolean;
  };
  moonpay: {
    environment: string;
    publishableKey: boolean;
    secretKey: boolean;
    webhookKey: boolean;
  };
  uniswap: { apiKey: boolean };
  depositWallet: string;
  networks: string[];
}

function ServiceRow({
  title,
  detail,
  ready,
  required = true,
}: {
  title: string;
  detail: string;
  ready: boolean;
  required?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 last:border-b-0 sm:px-6">
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
            ready
              ? "bg-emerald-50 text-emerald-600"
              : "bg-amber-50 text-amber-600"
          }`}
        >
          <AdminIcon name={ready ? "check" : "alert"} className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-800">{title}</p>
          <p className="mt-1 break-words text-[11px] leading-5 text-slate-500">
            {detail}
          </p>
        </div>
      </div>
      <StatusPill
        label={ready ? "configured" : required ? "needs setup" : "optional"}
        tone={ready ? "emerald" : required ? "amber" : "slate"}
      />
    </div>
  );
}

export default function AdminSystemPage() {
  const [config, setConfig] = useState<SystemConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [grantEmail, setGrantEmail] = useState("");
  const [accessBusy, setAccessBusy] = useState(false);
  const [revokingEmail, setRevokingEmail] = useState("");
  const [accessError, setAccessError] = useState("");
  const [accessNotice, setAccessNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setConfig(await adminRequest<SystemConfig>("/api/admin/config"));
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t load system information."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useAdminRefresh(load);

  function applyAccessResponse(result: {
    admins?: string[];
    ownerEmails?: string[];
  }) {
    setConfig((previous) =>
      previous
        ? {
            ...previous,
            admins: result.admins ?? previous.admins,
            ownerEmails: result.ownerEmails ?? previous.ownerEmails,
          }
        : previous,
    );
  }

  async function grantAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = grantEmail.trim().toLowerCase();
    if (accessBusy || !email) return;
    setAccessBusy(true);
    setAccessError("");
    setAccessNotice("");
    try {
      const result = await adminRequest<{
        admins?: string[];
        ownerEmails?: string[];
      }>("/api/admin/access", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      applyAccessResponse(result);
      setAccessNotice(`${email} can now open the admin console.`);
      setGrantEmail("");
    } catch (caught) {
      setAccessError(toErrorMessage(caught, "We couldn’t grant admin access."));
    } finally {
      setAccessBusy(false);
    }
  }

  async function revokeAccess(email: string) {
    if (revokingEmail) return;
    setRevokingEmail(email);
    setAccessError("");
    setAccessNotice("");
    try {
      const result = await adminRequest<{
        admins?: string[];
        ownerEmails?: string[];
      }>(`/api/admin/access?email=${encodeURIComponent(email)}`, {
        method: "DELETE",
      });
      applyAccessResponse(result);
      setAccessNotice(`${email} no longer has admin access.`);
    } catch (caught) {
      setAccessError(
        toErrorMessage(caught, "We couldn’t revoke admin access."),
      );
    } finally {
      setRevokingEmail("");
    }
  }

  async function copyDepositWallet() {
    if (!config?.depositWallet) return;
    const success = await copyText(config.depositWallet);
    setCopied(success);
    window.setTimeout(() => setCopied(false), 2200);
  }

  if (loading && !config) {
    return (
      <Panel>
        <LoadingState label="Checking platform services…" />
      </Panel>
    );
  }

  return (
    <div className="space-y-6">
      {error ? (
        <Notice
          tone="error"
          title="System status unavailable"
          onClose={() => setError("")}
        >
          {error}
        </Notice>
      ) : null}
      {copied ? (
        <Notice tone="success">Deposit wallet phrass copied.</Notice>
      ) : null}
      {accessError ? (
        <Notice
          tone="error"
          title="Access update failed"
          onClose={() => setAccessError("")}
        >
          {accessError}
        </Notice>
      ) : null}
      {accessNotice ? (
        <Notice tone="success" onClose={() => setAccessNotice("")}>
          {accessNotice}
        </Notice>
      ) : null}

      <section className="overflow-hidden rounded-2xl bg-[#111f2d] text-white shadow-[0_16px_40px_rgba(15,31,45,.14)]">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-[#89d2c5]">
              <AdminIcon name="settings" className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#89d2c5]">
                Platform operations
              </p>
              <h2 className="mt-1 text-lg font-bold">System configuration</h2>
              <p className="mt-1 max-w-xl text-xs leading-5 text-slate-300">
                A live, read-only view of service readiness and operational
                settings. Secret values are never displayed here.
              </p>
            </div>
          </div>
          <StatusPill
            label={
              config?.firebase.serverConfigured
                ? "admin services ready"
                : "action needed"
            }
            tone={config?.firebase.serverConfigured ? "emerald" : "amber"}
          />
        </div>
      </section>

      <div className="grid min-w-0 gap-6 xl:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Service health"
            description="Configuration checks read from the server environment"
          />
          {config ? (
            <div>
              <ServiceRow
                title="Firebase Admin"
                detail={
                  config.firebase.projectId
                    ? `Project ${config.firebase.projectId}; server credentials are ${
                        config.firebase.serverConfigured
                          ? "available"
                          : "incomplete"
                      }.`
                    : "Set FIREBASE_PROJECT_ID (or NEXT_PUBLIC_FIREBASE_PROJECT_ID), FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY."
                }
                ready={config.firebase.serverConfigured}
              />
              <ServiceRow
                title="MoonPay publishable key"
                detail="Required for supported-currency lookup, quotes and checkout startup."
                ready={config.moonpay.publishableKey}
              />
              <ServiceRow
                title="MoonPay signing secret"
                detail="Required to sign wallet-prefilled checkout requests. This value stays server-only."
                ready={config.moonpay.secretKey}
              />
              <ServiceRow
                title="MoonPay webhook verification"
                detail="Required to verify purchase status updates delivered by MoonPay."
                ready={config.moonpay.webhookKey}
              />
              <ServiceRow
                title="Uniswap API"
                detail="Enables provider-backed quotes and swap execution."
                ready={config.uniswap.apiKey}
              />
            </div>
          ) : (
            <EmptyState
              icon="settings"
              title="Configuration could not be read"
              description="Use Refresh in the admin header to try again."
            />
          )}
        </Panel>

        <div className="space-y-6">
          <Panel>
            <PanelHeader
              title="Administrator access"
              description={
                config?.canManageAccess
                  ? "Owner access is fixed on the server; grant console access to additional emails below."
                  : "Access is controlled by the server-side ADMIN_EMAILS allowlist and owner grants."
              }
            />
            {config ? (
              <>
                <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Signed in as
                  </p>
                  <p className="mt-1 break-all text-xs font-semibold text-slate-800">
                    {config.currentAdmin}
                  </p>
                </div>

                {config.canManageAccess ? (
                  <form
                    onSubmit={grantAccess}
                    className="space-y-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4 sm:px-6"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-800">
                        Grant console access
                      </p>
                      <p className="mt-1 text-[11px] leading-5 text-slate-500">
                        The person must sign in with this exact, verified email
                        address to open the console.
                      </p>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="email"
                        value={grantEmail}
                        onChange={(event) => setGrantEmail(event.target.value)}
                        placeholder="name@example.com"
                        autoComplete="email"
                        className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#075b9d] focus:ring-2 focus:ring-[#075b9d]/15"
                      />
                      <button
                        type="submit"
                        disabled={accessBusy || !grantEmail.trim()}
                        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#075b9d] px-4 text-sm font-semibold text-white transition hover:bg-[#064c82] active:scale-[.98] disabled:opacity-50"
                      >
                        <AdminIcon name="plus" className="h-4 w-4" />
                        {accessBusy ? "Granting…" : "Grant access"}
                      </button>
                    </div>
                  </form>
                ) : null}

                {config.admins.length ? (
                  <div className="divide-y divide-slate-100">
                    {config.admins.map((email) => {
                      const isOwner = (config.ownerEmails ?? []).includes(
                        email,
                      );
                      const isSelf =
                        email === config.currentAdmin.toLowerCase();
                      const isRevoking = revokingEmail === email;
                      return (
                        <div
                          key={email}
                          className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6"
                        >
                          <span className="min-w-0 flex-1 break-all text-xs text-slate-700">
                            {email}
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            {isSelf ? (
                              <StatusPill label="you" tone="blue" />
                            ) : null}
                            {isOwner ? (
                              <StatusPill label="owner" tone="slate" />
                            ) : (
                              <StatusPill label="granted" tone="emerald" />
                            )}
                            {config.canManageAccess && !isOwner ? (
                              <button
                                type="button"
                                onClick={() => void revokeAccess(email)}
                                disabled={Boolean(revokingEmail)}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-50 active:scale-95 disabled:opacity-50"
                              >
                                <AdminIcon
                                  name={isRevoking ? "refresh" : "trash"}
                                  className={`h-3.5 w-3.5 ${
                                    isRevoking ? "animate-spin" : ""
                                  }`}
                                />
                                {isRevoking ? "Removing" : "Revoke"}
                              </button>
                            ) : null}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    icon="shield"
                    title="No admin allowlist configured"
                    description="Set ADMIN_EMAILS on the server to authorize admin access."
                  />
                )}
              </>
            ) : (
              <LoadingState label="Loading access list…" />
            )}
          </Panel>

          <Panel>
            <PanelHeader
              title="Deposit and network settings"
              description="Public operational values currently used by the wallet"
            />
            {config ? (
              <div className="space-y-4 p-5 sm:p-6">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Deposit wallet
                  </p>
                  <div className="mt-2 flex items-start gap-2">
                    <code className="min-w-0 flex-1 break-all rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[10px] leading-5 text-slate-700">
                      {config.depositWallet || "Not configured"}
                    </code>
                    {config.depositWallet ? (
                      <button
                        type="button"
                        onClick={copyDepositWallet}
                        aria-label="Copy deposit wallet phrass"
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 active:scale-95"
                      >
                        <AdminIcon
                          name={copied ? "check" : "copy"}
                          className="h-4 w-4"
                        />
                      </button>
                    ) : null}
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Supported trade networks
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {config.networks.map((network) => (
                      <span
                        key={network}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-700"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        {network}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-blue-100 bg-blue-50 px-3.5 py-3 text-[11px] leading-5 text-blue-800">
                  Environment secrets are managed in your deployment settings.
                  This page intentionally does not edit or reveal secret values.
                </div>
              </div>
            ) : (
              <LoadingState label="Loading network settings…" />
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
