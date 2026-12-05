"use client";

import { useCallback, useEffect, useState } from "react";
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
            ready ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
          }`}
        >
          <AdminIcon
            name={ready ? "check" : "alert"}
            className="h-4 w-4"
          />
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
        <Notice tone="error" title="System status unavailable" onClose={() => setError("")}>
          {error}
        </Notice>
      ) : null}
      {copied ? (
        <Notice tone="success">Deposit wallet address copied.</Notice>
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
              config?.firebase.serverConfigured ? "admin services ready" : "action needed"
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
                        config.firebase.serverConfigured ? "available" : "incomplete"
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
              description="Access is controlled by the server-side ADMIN_EMAILS allowlist."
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
                {config.admins.length ? (
                  <div className="divide-y divide-slate-100">
                    {config.admins.map((email) => (
                      <div
                        key={email}
                        className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6"
                      >
                        <span className="min-w-0 break-all text-xs text-slate-700">
                          {email}
                        </span>
                        {email.toLowerCase() ===
                        config.currentAdmin.toLowerCase() ? (
                          <StatusPill label="you" tone="blue" />
                        ) : null}
                      </div>
                    ))}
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
                        aria-label="Copy deposit wallet address"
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
