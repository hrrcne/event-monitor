"use client";

import { FormEvent, useMemo, useState } from "react";
import { CATEGORY_LABELS } from "../lib/constants";
import type { EventCategory } from "../lib/types";
import {
  createOfficialXPlan,
  DEFAULT_X_ACCOUNTS,
  normalizeXHandle,
  type OfficialXAccount,
} from "../lib/official-x-adapter";

const CATEGORIES: EventCategory[] = ["breaking", "conflict", "politics", "economy", "disaster", "general"];

function createAccount(handle: string, category: EventCategory): OfficialXAccount {
  const normalized = normalizeXHandle(handle);

  return {
    id: `account-${normalized}`,
    handle: normalized,
    label: normalized
      .split("_")
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase() + part.slice(1))
      .join(" ") || normalized,
    category,
    enabled: true,
    priority: 2,
    status: "ready",
  };
}

export default function SourceSetupPanel() {
  const [accounts, setAccounts] = useState<OfficialXAccount[]>(DEFAULT_X_ACCOUNTS);
  const [draftHandle, setDraftHandle] = useState("");
  const [draftCategory, setDraftCategory] = useState<EventCategory>("breaking");

  const plan = useMemo(() => createOfficialXPlan(accounts), [accounts]);
  const normalizedDraft = normalizeXHandle(draftHandle);
  const duplicate = accounts.some((account) => normalizeXHandle(account.handle) === normalizedDraft);

  const addAccount = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!normalizedDraft || duplicate) return;

    setAccounts((current) => [createAccount(normalizedDraft, draftCategory), ...current]);
    setDraftHandle("");
  };

  const toggleAccount = (id: string) => {
    setAccounts((current) =>
      current.map((account) =>
        account.id === id
          ? {
              ...account,
              enabled: !account.enabled,
              status: account.enabled ? "paused" : "ready",
            }
          : account,
      ),
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2">
        <div>
          <div className="text-[11px] font-[var(--font-mono)] tracking-[0.15em] text-slate-500">OFFICIAL X API</div>
          <div className="text-[12px] font-bold text-slate-800">Source pipeline</div>
        </div>
        <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-bold tracking-[0.12em] text-blue-700">
          READY
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 py-3">
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <div className="text-[10px] font-[var(--font-mono)] tracking-[0.12em] text-slate-400">ACCOUNTS</div>
            <div className="mt-1 text-[18px] font-bold text-slate-900">{plan.activeHandles.length}</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <div className="text-[10px] font-[var(--font-mono)] tracking-[0.12em] text-slate-400">STAGES</div>
            <div className="mt-1 text-[18px] font-bold text-slate-900">{plan.endpoints.length}</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <div className="text-[10px] font-[var(--font-mono)] tracking-[0.12em] text-slate-400">STATE</div>
            <div className={`mt-1 text-[12px] font-bold ${plan.isReady ? "text-blue-700" : "text-slate-500"}`}>
              {plan.isReady ? "ARMED" : "IDLE"}
            </div>
          </div>
        </div>

        <form onSubmit={addAccount} className="grid grid-cols-[minmax(0,1fr)_92px_54px] gap-2">
          <input
            value={draftHandle}
            onChange={(event) => setDraftHandle(event.target.value)}
            placeholder="@handle"
            className="min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] font-[var(--font-mono)] text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
          />
          <select
            value={draftCategory}
            onChange={(event) => setDraftCategory(event.target.value as EventCategory)}
            className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-[11px] font-[var(--font-mono)] text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!normalizedDraft || duplicate}
            className="rounded-lg border border-blue-200 bg-blue-600 px-2 py-2 text-[11px] font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
          >
            ADD
          </button>
        </form>

        <div className="space-y-2">
          {accounts.map((account) => (
            <label
              key={account.id}
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 transition-colors hover:border-blue-200 hover:bg-blue-50/40"
            >
              <input
                type="checkbox"
                checked={account.enabled}
                onChange={() => toggleAccount(account.id)}
                className="h-4 w-4 accent-blue-600"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12px] font-bold text-slate-800">@{account.handle}</div>
                <div className="truncate text-[10px] font-[var(--font-mono)] text-slate-400">
                  {CATEGORY_LABELS[account.category]} / P{account.priority}
                </div>
              </div>
              <span className={`text-[10px] font-bold tracking-[0.12em] ${account.enabled ? "text-blue-700" : "text-slate-400"}`}>
                {account.status.toUpperCase()}
              </span>
            </label>
          ))}
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[10px] font-[var(--font-mono)] tracking-[0.14em] text-slate-500">API PLAN</span>
            <span className="text-[10px] font-[var(--font-mono)] text-slate-500">{plan.pollingHint}</span>
          </div>
          <div className="space-y-1.5">
            {plan.endpoints.map((endpoint) => (
              <div
                key={endpoint}
                title={endpoint}
                className="truncate rounded border border-blue-100 bg-blue-50 px-2 py-1.5 text-[10px] font-[var(--font-mono)] text-blue-700"
              >
                {endpoint}
              </div>
            ))}
            {!plan.endpoints.length && (
              <div className="rounded border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-[var(--font-mono)] text-slate-500">
                No account selected
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
