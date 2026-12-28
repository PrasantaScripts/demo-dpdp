// Settings → AI usage (2026-11-16): what "Generate with AI" has cost — this
// month, all time, per person, per notice, and the latest generations — in
// rupees, with dollars alongside. Organization Admin and DPO only.
//
// T-AI-30 .. T-AI-33 (the server side is T-AI-01 .. T-AI-12).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let roles = ['OrgAdmin'];
vi.mock('react-redux', () => ({
  useSelector: (pick) => pick({ auth: { user: { roles: roles.map((role) => ({ role })) } } })
}));

const REPORT = {
  all_time: { calls: 3, generations: 2, input_tokens: 5000, cached_input_tokens: 0, output_tokens: 3000, cost_usd: 0.06, cost_inr: 5.7 },
  this_month: { calls: 3, generations: 2, input_tokens: 5000, cached_input_tokens: 0, output_tokens: 3000, cost_usd: 0.06, cost_inr: 5.7 },
  by_user: [
    { user_id: 'u1', name: 'Ananya Sen', calls: 2, generations: 1, input_tokens: 4000, output_tokens: 2000, cost_usd: 0.042, cost_inr: 3.99 },
    { user_id: 'u2', name: 'Arjun AppAdmin', calls: 1, generations: 1, input_tokens: 1000, output_tokens: 1000, cost_usd: 0.018, cost_inr: 1.71 }
  ],
  by_notice: [
    { application_id: 'a1', application_name: 'Acme Shop', purpose_key: 'marketing_emails', purpose_title: 'Marketing emails',
      notice_code: 'NTC-007', calls: 3, generations: 2, input_tokens: 5000, output_tokens: 3000, cost_usd: 0.06, cost_inr: 5.7 }
  ],
  recent: [
    { generation_id: 'g2', created_at: '2026-11-16T10:05:00.000Z', name: 'Arjun AppAdmin', application_name: 'Acme Shop',
      purpose_title: 'Marketing emails', model: 'kimi-k3', attempts: 1, outcome: 'ok', input_tokens: 1000, output_tokens: 1000, cost_usd: 0.018, cost_inr: 1.71 },
    { generation_id: 'g1', created_at: '2026-11-16T10:00:00.000Z', name: 'Ananya Sen', application_name: 'Acme Shop',
      purpose_title: 'Marketing emails', model: 'kimi-k3', attempts: 2, outcome: 'checks_failed', input_tokens: 4000, output_tokens: 2000, cost_usd: 0.042, cost_inr: 3.99 }
  ],
  rates: { provider: 'kimi', model: 'kimi-k3', input_per_m_usd: 3, cached_input_per_m_usd: 0.3, output_per_m_usd: 15, usd_to_inr: 95 },
  // Sarvam (2026-11-16): translation and speech, billed per character.
  sarvam: {
    all_time: { operations: 3, requests: 9, characters: 12500, cost_inr: 27.5 },
    this_month: { operations: 2, requests: 6, characters: 10000, cost_inr: 21 },
    by_feature: [
      { feature: 'notice_translation', kind: 'translation', operations: 2, requests: 8, characters: 11000, cost_inr: 22 },
      { feature: 'notice_audio', kind: 'speech', operations: 1, requests: 1, characters: 1500, cost_inr: 4.5 }
    ],
    by_language: [
      { language: 'hi', requests: 5, characters: 7000, cost_inr: 15.5 },
      { language: 'bn', requests: 4, characters: 5500, cost_inr: 11 }
    ],
    recent: [
      { id: 's2', created_at: '2026-11-16T10:10:00.000Z', feature: 'notice_audio', kind: 'speech', name: 'Ananya Sen', application_name: 'Acme Shop',
        ref_code: 'NTC-007', ref_title: 'Marketing emails', languages: ['hi'], requests: 1, characters: 1500, cost_inr: 4.5 },
      { id: 's1', created_at: '2026-11-16T10:06:00.000Z', feature: 'notice_translation', kind: 'translation', name: 'Arjun AppAdmin', application_name: 'Acme Shop',
        ref_code: 'NTC-007', ref_title: 'Marketing emails', languages: ['hi', 'bn'], requests: 4, characters: 5000, cost_inr: 10 }
    ],
    rates: { translation_inr_per_1k: 2, speech_inr_per_1k: 3 }
  },
  combined: { this_month_inr: 26.7, all_time_inr: 33.2 }
};

vi.mock('../src/api/ai.api.js', () => ({
  getAiUsage: vi.fn(async () => REPORT)
}));

const { AiUsageTab } = await import('../src/features/settings/AiUsageTab.jsx');
const { SettingsPage } = await import('../src/features/settings/SettingsPage.jsx');
const aiApi = await import('../src/api/ai.api.js');

let container;
let root;
beforeEach(() => {
  roles = ['OrgAdmin'];
  aiApi.getAiUsage.mockReset();
  aiApi.getAiUsage.mockImplementation(async () => REPORT);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = '';
});

async function settle() {
  await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
}

async function show(element) {
  await act(async () => { root.render(<MemoryRouter initialEntries={['/settings/ai-usage']}>{element}</MemoryRouter>); });
  await settle();
  await settle();
}

const text = () => document.body.textContent;

describe('Settings → AI usage', () => {
  it('T-AI-30 shows this month and all time in rupees, with dollars, generations and tokens', async () => {
    await show(<AiUsageTab />);
    const month = document.querySelector('[data-testid="ai-this-month"]').textContent;
    expect(month).toContain('₹5.70');
    expect(month).toContain('$0.0600');
    expect(month).toContain('2 generations');
    expect(month).toContain('3 calls');
    const all = document.querySelector('[data-testid="ai-all-time"]').textContent;
    expect(all).toContain('₹5.70');
    expect(all).toContain('5,000 in · 3,000 out');
    // The prices the costs are worked out with.
    expect(text()).toContain('kimi-k3 · $3 in / $15 out per million tokens · ₹95 = $1');
  });

  it('T-AI-31 per notice, per person and the latest generations', async () => {
    await show(<AiUsageTab />);
    const notices = document.querySelector('[data-testid="ai-by-notice"]').textContent;
    expect(notices).toContain('Marketing emails');
    expect(notices).toContain('NTC-007');
    expect(notices).toContain('Acme Shop');
    expect(notices).toContain('₹5.70');
    const people = document.querySelector('[data-testid="ai-by-user"]').textContent;
    expect(people).toContain('Ananya Sen');
    expect(people).toContain('₹3.99');
    expect(people).toContain('Arjun AppAdmin');
    const recent = document.querySelector('[data-testid="ai-recent"]').textContent;
    expect(recent).toContain('2 tries');
    expect(recent).toContain('Checks still failing');
    expect(recent).toContain('₹1.71');
  });

  it('T-AI-32 nothing generated yet, or not allowed: says so plainly', async () => {
    aiApi.getAiUsage.mockResolvedValue({
      ...REPORT, by_user: [], by_notice: [], recent: [],
      all_time: { ...REPORT.all_time, calls: 0, generations: 0, cost_usd: 0, cost_inr: 0, input_tokens: 0, output_tokens: 0 },
      this_month: { ...REPORT.this_month, calls: 0, generations: 0, cost_usd: 0, cost_inr: 0, input_tokens: 0, output_tokens: 0 }
    });
    await show(<AiUsageTab />);
    expect(text()).toContain('No AI generations yet');

    act(() => root.unmount());
    root = createRoot(container);
    aiApi.getAiUsage.mockRejectedValue({ response: { status: 403 } });
    await show(<AiUsageTab />);
    expect(text()).toContain('Only an Organization Admin or DPO can see what AI generations cost.');
  });

  // --- Sarvam (2026-11-16) ----------------------------------------------------
  const tab = (key) => document.querySelector(`[data-testid="usage-tab-${key}"]`);

  it('T-SRV-10 the total at the top adds the AI writer and Sarvam, with each one’s share', async () => {
    await show(<AiUsageTab />);
    const month = document.querySelector('[data-testid="total-this-month"]').textContent;
    expect(month).toContain('₹26.70');
    expect(month).toContain('AI writer ₹5.70');
    expect(month).toContain('Sarvam ₹21.00');
    const all = document.querySelector('[data-testid="total-all-time"]').textContent;
    expect(all).toContain('₹33.20');
    expect(all).toContain('Sarvam ₹27.50');
  });

  it('T-SRV-11 a switch between the AI writer and Sarvam; the AI writer is shown first', async () => {
    await show(<AiUsageTab />);
    expect(tab('kimi').getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('[data-testid="ai-by-notice"]')).not.toBeNull();
    expect(document.querySelector('[data-testid="sarvam-by-feature"]')).toBeNull();
    await act(async () => { tab('sarvam').click(); });
    await settle();
    expect(tab('sarvam').getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('[data-testid="ai-by-notice"]')).toBeNull();
    expect(document.querySelector('[data-testid="sarvam-by-feature"]')).not.toBeNull();
  });

  it('T-SRV-12 Sarvam: totals with characters, the prices, per use, per language and the latest', async () => {
    await show(<AiUsageTab />);
    await act(async () => { tab('sarvam').click(); });
    await settle();
    const month = document.querySelector('[data-testid="sarvam-this-month"]').textContent;
    expect(month).toContain('₹21.00');
    expect(month).toContain('10,000 characters');
    expect(text()).toContain('Translation ₹2 and speech ₹3 per 1,000 characters');
    const uses = document.querySelector('[data-testid="sarvam-by-feature"]').textContent;
    expect(uses).toContain('Notice translation');
    expect(uses).toContain('Notice audio');
    expect(uses).toContain('₹22.00');
    const languages = document.querySelector('[data-testid="sarvam-by-language"]').textContent;
    expect(languages).toContain('Hindi');
    expect(languages).toContain('Bengali');
    expect(languages).toContain('₹15.50');
    const recent = document.querySelector('[data-testid="sarvam-recent"]').textContent;
    expect(recent).toContain('NTC-007');
    expect(recent).toContain('Hindi, Bengali');
    expect(recent).toContain('Ananya Sen');
  });

  it('T-SRV-13 nothing sent to Sarvam yet: says so', async () => {
    aiApi.getAiUsage.mockResolvedValue({
      ...REPORT,
      sarvam: { ...REPORT.sarvam, all_time: { operations: 0, requests: 0, characters: 0, cost_inr: 0 }, by_feature: [], by_language: [], recent: [] }
    });
    await show(<AiUsageTab />);
    await act(async () => { tab('sarvam').click(); });
    await settle();
    expect(text()).toContain('Nothing sent to Sarvam yet');
  });

  it('T-AI-33 the Settings menu lists "AI usage" for an Organization Admin or DPO only', async () => {
    await show(<SettingsPage />);
    expect([...document.querySelectorAll('a')].some((a) => a.textContent.includes('AI usage'))).toBe(true);

    act(() => root.unmount());
    root = createRoot(container);
    roles = ['AppAdmin'];
    await show(<SettingsPage />);
    expect([...document.querySelectorAll('a')].some((a) => a.textContent.includes('AI usage'))).toBe(false);
  });
});
