import React, { useEffect, useState } from 'react';
import { SettingsSection } from '@/components/layout/SettingsLayout.jsx';
import { DataTable } from '@/components/data-table/index.js';
import { MetricTile } from '@/components/display/MetricTile.jsx';
import { EmptyState, LoadingBlock } from '@/components/display/EmptyState.jsx';
import * as aiApi from '@/api/ai.api.js';
import { rupees, dollars } from '@/lib/aiAccess.js';
import { cn } from '@/lib/utils.js';
import { LANG_BY_CODE } from '@/fixtures/languages.js';

// Settings → AI usage (2026-11-16): what the paid services have cost the
// organization.
//   - The total at the top: the AI writer and Sarvam together, this month and
//     all time.
//   - AI writer (Kimi on Amazon Bedrock): "Generate with AI" and "Generate
//     notices" — per notice, per person, the latest generations.
//   - Sarvam: translating notices and consent screens, and notices read aloud
//     — per use, per language, the latest.
// Every call is recorded on the server with its size and its price at the
// time, so these are the real amounts, not estimates. Organization Admin and
// DPO only. The tables are aggregates, so they keep their state in memory
// rather than in the address bar.

const NUMBER = new Intl.NumberFormat('en-IN');

const OUTCOME_WORDS = {
  ok: 'Passed the checks',
  retried: 'Retried',
  checks_failed: 'Checks still failing',
  error: 'AI failed'
};

const FEATURE_WORDS = {
  notice_translation: 'Notice translation',
  screen_translation: 'Consent screen translation',
  notice_audio: 'Notice audio (read aloud)',
  policy_translation: 'Policy translation'
};

// A report from a server without Sarvam figures yet reads as nothing spent.
const NO_SARVAM = {
  all_time: { operations: 0, requests: 0, characters: 0, cost_inr: 0 },
  this_month: { operations: 0, requests: 0, characters: 0, cost_inr: 0 },
  by_feature: [], by_language: [], recent: [],
  rates: { translation_inr_per_1k: 2, speech_inr_per_1k: 3 }
};

const languageName = (code) => LANG_BY_CODE[code]?.name || code;

function plural(count, word) {
  return `${NUMBER.format(count)} ${word}${count === 1 ? '' : 's'}`;
}

function tokens(row) {
  return `${NUMBER.format(row.input_tokens || 0)} in · ${NUMBER.format(row.output_tokens || 0)} out`;
}

function when(iso) {
  const date = new Date(iso);
  return date.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

// --- Columns (module scope, so the tables keep stable definitions) ----------

const costColumn = {
  id: 'cost', accessorFn: (row) => row.cost_inr, header: 'Cost', size: 90,
  meta: { align: 'right', hideable: false },
  cell: ({ getValue }) => <span className="font-medium tabular-nums">{rupees(getValue())}</span>
};

function countColumn(id, header, field) {
  return {
    id, accessorFn: (row) => row[field] || 0, header, size: 120,
    meta: { align: 'right' },
    cell: ({ getValue }) => NUMBER.format(getValue())
  };
}

const tokensColumn = {
  id: 'tokens', accessorFn: tokens, header: 'Tokens', size: 140, meta: { sortable: false },
  cell: ({ getValue }) => <span className="text-muted-foreground tabular-nums">{getValue()}</span>
};

const BY_NOTICE_COLUMNS = [
  { id: 'purpose', accessorFn: (row) => row.purpose_title || row.purpose_key, header: 'Purpose', size: 170, meta: { hideable: false } },
  {
    id: 'notice', accessorFn: (row) => row.notice_code || '', header: 'Notice', size: 96,
    cell: ({ getValue }) => (getValue() ? <span className="font-mono text-xs">{getValue()}</span> : <span className="text-muted-foreground">not created</span>)
  },
  { id: 'application', accessorFn: (row) => row.application_name || '', header: 'Application', size: 120, meta: { filter: { type: 'multi' } } },
  countColumn('generations', 'Generations', 'generations'),
  tokensColumn,
  costColumn
];

const BY_USER_COLUMNS = [
  { accessorKey: 'name', header: 'Person', size: 220, meta: { hideable: false } },
  countColumn('generations', 'Generations', 'generations'),
  tokensColumn,
  costColumn
];

const RECENT_GENERATION_COLUMNS = [
  { id: 'when', accessorFn: (row) => row.created_at, header: 'When', size: 116, cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{when(row.original.created_at)}</span> },
  { accessorKey: 'name', header: 'Who', size: 110 },
  {
    id: 'purpose', accessorFn: (row) => [row.purpose_title, row.application_name].filter(Boolean).join(' · '), header: 'Purpose', size: 150, meta: { wrap: true },
    cell: ({ row }) => (
      <span>
        {row.original.purpose_title}
        {row.original.application_name && <span className="text-muted-foreground"> · {row.original.application_name}</span>}
      </span>
    )
  },
  {
    id: 'result', accessorFn: (row) => OUTCOME_WORDS[row.outcome] || row.outcome, header: 'Result', size: 160,
    meta: { filter: { type: 'multi' }, wrap: true },
    cell: ({ row }) => (
      <span>
        {OUTCOME_WORDS[row.original.outcome] || row.original.outcome}
        <span className="text-muted-foreground"> · {row.original.attempts} {row.original.attempts === 1 ? 'try' : 'tries'}</span>
      </span>
    )
  },
  { ...tokensColumn, size: 120 },
  costColumn
];

const BY_FEATURE_COLUMNS = [
  { id: 'use', accessorFn: (row) => FEATURE_WORDS[row.feature] || row.feature, header: 'Use', size: 220, meta: { hideable: false } },
  countColumn('times', 'Times', 'operations'),
  countColumn('characters', 'Characters', 'characters'),
  costColumn
];

const BY_LANGUAGE_COLUMNS = [
  { id: 'language', accessorFn: (row) => languageName(row.language), header: 'Language', size: 200, meta: { hideable: false } },
  countColumn('requests', 'Requests', 'requests'),
  countColumn('characters', 'Characters', 'characters'),
  costColumn
];

const RECENT_SARVAM_COLUMNS = [
  { id: 'when', accessorFn: (row) => row.created_at, header: 'When', size: 116, cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{when(row.original.created_at)}</span> },
  { accessorKey: 'name', header: 'Who', size: 110 },
  {
    id: 'what',
    accessorFn: (row) => [FEATURE_WORDS[row.feature] || row.feature, [row.ref_code, row.ref_title].filter(Boolean).join(' '), row.application_name].filter(Boolean).join(' · '),
    header: 'What', size: 190, meta: { wrap: true }
  },
  { id: 'languages', accessorFn: (row) => (row.languages || []).map(languageName).join(', '), header: 'Languages', size: 120 },
  countColumn('characters', 'Characters', 'characters'),
  costColumn
];

// --- Pieces ------------------------------------------------------------------

/** A small aggregate table under its heading. */
function UsageTable({ testId, tableId, title, description, columns, rows, getRowId }) {
  return (
    <SettingsSection title={title} description={description} className="mt-8">
      <div data-testid={testId} className="flex max-h-[420px] min-w-0 flex-col border border-border">
        <DataTable
          id={tableId}
          compactSettings
          ariaLabel={title}
          columns={columns}
          data={rows}
          getRowId={getRowId}
          syncUrl={false}
          searchShortcut={false}
          searchPlaceholder={`Search ${title.toLowerCase()}`}
        />
      </div>
    </SettingsSection>
  );
}

function TotalTile({ testId, label, value, children }) {
  return (
    <div data-testid={testId} className="min-w-0">
      <MetricTile label={label} value={value} description={<span className="flex flex-col gap-0.5 text-sm text-muted-foreground">{children}</span>} className="h-full" />
    </div>
  );
}

function AiWriterSection({ report }) {
  const { rates } = report;
  const priceLine = `${rates.model} · $${rates.input_per_m_usd} in / $${rates.output_per_m_usd} out per million tokens · ₹${rates.usd_to_inr} = $1`;
  return (
    <>
      <SettingsSection title="AI writer" description="Kimi on Amazon Bedrock — Generate with AI and Generate notices" className="mt-8">
        <div className="grid gap-3 sm:grid-cols-2">
          {[['ai-this-month', 'This month', report.this_month], ['ai-all-time', 'All time', report.all_time]].map(([testId, label, total]) => (
            <TotalTile key={testId} testId={testId} label={label} value={rupees(total.cost_inr)}>
              <span>{dollars(total.cost_usd)}</span>
              <span>{plural(total.generations, 'generation')} · {plural(total.calls, 'call')}</span>
              <span>{tokens(total)} tokens</span>
            </TotalTile>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Priced at {priceLine}. Each call keeps the price it was charged at; your administrator sets the prices in the server settings.
          A generation is one click — two calls when the first text missed a design check.
        </p>
      </SettingsSection>

      {report.all_time.calls === 0 ? (
        <EmptyState title="No AI generations yet" description="Generate with AI and Generate notices show their cost here." className="mt-6" />
      ) : (
        <>
          <UsageTable testId="ai-by-notice" tableId="settings.ai-usage.by-notice" title="Per notice"
            description="Every generation for a purpose, whether or not it was kept"
            columns={BY_NOTICE_COLUMNS} rows={report.by_notice} getRowId={(row) => `${row.application_id}|${row.purpose_key}`} />
          <UsageTable testId="ai-by-user" tableId="settings.ai-usage.by-user" title="Per person"
            columns={BY_USER_COLUMNS} rows={report.by_user} getRowId={(row) => String(row.user_id)} />
          <UsageTable testId="ai-recent" tableId="settings.ai-usage.recent" title="Latest generations" description="The last 50"
            columns={RECENT_GENERATION_COLUMNS} rows={report.recent} getRowId={(row) => row.generation_id} />
        </>
      )}
    </>
  );
}

function SarvamSection({ sarvam }) {
  const { rates } = sarvam;
  return (
    <>
      <SettingsSection title="Sarvam" description="Translating notices and consent screens, and notices read aloud" className="mt-8">
        <div className="grid gap-3 sm:grid-cols-2">
          {[['sarvam-this-month', 'This month', sarvam.this_month], ['sarvam-all-time', 'All time', sarvam.all_time]].map(([testId, label, total]) => (
            <TotalTile key={testId} testId={testId} label={label} value={rupees(total.cost_inr)}>
              <span>{plural(total.characters, 'character')}</span>
              <span>{plural(total.operations, 'use')} · {plural(total.requests, 'request')}</span>
            </TotalTile>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Translation ₹{rates.translation_inr_per_1k} and speech ₹{rates.speech_inr_per_1k} per 1,000 characters
          sent — Sarvam bills only the requests it accepts. Each use keeps the price it was charged at; your
          administrator sets the prices in the server settings.
        </p>
      </SettingsSection>

      {sarvam.all_time.operations === 0 ? (
        <EmptyState title="Nothing sent to Sarvam yet" description="Translations and notices read aloud show their cost here." className="mt-6" />
      ) : (
        <>
          <UsageTable testId="sarvam-by-feature" tableId="settings.ai-usage.sarvam-by-feature" title="Per use"
            columns={BY_FEATURE_COLUMNS} rows={sarvam.by_feature} getRowId={(row) => row.feature} />
          <UsageTable testId="sarvam-by-language" tableId="settings.ai-usage.sarvam-by-language" title="Per language"
            columns={BY_LANGUAGE_COLUMNS} rows={sarvam.by_language} getRowId={(row) => row.language} />
          <UsageTable testId="sarvam-recent" tableId="settings.ai-usage.sarvam-recent" title="Latest uses" description="The last 50"
            columns={RECENT_SARVAM_COLUMNS} rows={sarvam.recent} getRowId={(row) => String(row.id)} />
        </>
      )}
    </>
  );
}

const PROVIDER_TABS = [
  { key: 'kimi', label: 'AI writer' },
  { key: 'sarvam', label: 'Sarvam' }
];

export function AiUsageTab() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [forbidden, setForbidden] = useState(false);
  // Which service's details are shown below the total.
  const [provider, setProvider] = useState('kimi');

  async function refresh() {
    try {
      setLoading(true);
      setLoadError('');
      setForbidden(false);
      setReport(await aiApi.getAiUsage());
    } catch (error) {
      if (error?.response?.status === 403) setForbidden(true);
      else setLoadError('Failed to load AI usage');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { refresh(); }, []);

  if (loading) return <LoadingBlock lines={6} className="max-w-lg" />;
  if (forbidden) {
    return (
      <SettingsSection title="AI usage">
        <EmptyState variant="locked" title="Only an Organization Admin or DPO can see what AI generations cost." className="p-0" />
      </SettingsSection>
    );
  }
  if (loadError || !report) {
    return (
      <SettingsSection title="AI usage">
        <EmptyState variant="error" title="Failed to load AI usage" description="Check your connection and try again." action={{ label: 'Retry', onClick: refresh }} className="p-0" />
      </SettingsSection>
    );
  }

  const sarvam = report.sarvam || NO_SARVAM;
  const combined = report.combined || {
    this_month_inr: report.this_month.cost_inr + sarvam.this_month.cost_inr,
    all_time_inr: report.all_time.cost_inr + sarvam.all_time.cost_inr
  };

  return (
    <div className="flex flex-col">
      <SettingsSection title="AI usage" description="What the AI writer and Sarvam have cost">
        <div className="grid gap-3 sm:grid-cols-2">
          <TotalTile testId="total-this-month" label="Total this month" value={rupees(combined.this_month_inr)}>
            <span>AI writer {rupees(report.this_month.cost_inr)} · Sarvam {rupees(sarvam.this_month.cost_inr)}</span>
          </TotalTile>
          <TotalTile testId="total-all-time" label="Total all time" value={rupees(combined.all_time_inr)}>
            <span>AI writer {rupees(report.all_time.cost_inr)} · Sarvam {rupees(sarvam.all_time.cost_inr)}</span>
          </TotalTile>
        </div>
      </SettingsSection>

      <div role="tablist" aria-label="Service" className="mt-8 flex h-9 items-end gap-4 border-b border-border">
        {PROVIDER_TABS.map((tab) => {
          const isActive = provider === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              data-testid={`usage-tab-${tab.key}`}
              aria-selected={isActive}
              onClick={() => setProvider(tab.key)}
              className={cn(
                'relative inline-flex h-full items-end pb-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                'after:absolute after:inset-x-0 after:-bottom-px after:h-0.5',
                isActive ? 'text-foreground after:bg-primary' : 'text-muted-foreground after:bg-transparent hover:text-foreground'
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {provider === 'kimi' ? <AiWriterSection report={report} /> : <SarvamSection sarvam={sarvam} />}
    </div>
  );
}
