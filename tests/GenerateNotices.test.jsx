// AI notice generation, on the web (2026-11-16). The Notices page offers
// "Generate notices" for the purposes in "Needs design": one request per
// purpose, one after another, with each one's progress. Settings →
// The languages come from the server's .env. A generated notice can
// go back to how it was generated ("Restore original").
//
// T-GEN-20 .. T-GEN-28 (the server side is T-GEN-01 .. T-GEN-15).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('../src/api/ai.api.js', () => ({
  getAiStatus: vi.fn(async () => ({ available: true, model: 'us.moonshotai.kimi-k3' }))
}));
vi.mock('../src/api/notices.api.js', () => ({
  generateNotice: vi.fn(),
  restoreOriginal: vi.fn()
}));

const { GenerateNoticesPanel, GeneratedNoticeBar } = await import('../src/features/notices/GenerateNotices.jsx');
const { Sheet, SheetBody, SheetContent, SheetTitle } = await import('../src/components/primitives/sheet.jsx');
const aiApi = await import('../src/api/ai.api.js');
const noticesApi = await import('../src/api/notices.api.js');

const CONTACT = { name: 'Priya Sharma', email: 'dpo@acme.in', phone: '' };
// One purpose only in the analysis graph, one saved in the database.
const GAPS = [
  {
    id: 'gap:graph:OrderDelivery', source: 'graph', key: 'OrderDelivery', title: 'OrderDelivery',
    seedPurpose: { key: 'order_delivery', title: 'Order delivery', pii: ['Name', 'PhoneNumber'], retention_text: '90 days', activity: 'Ships the order' }
  },
  { id: 'gap:db:marketing_emails', source: 'db', key: 'marketing_emails', title: 'Marketing emails' }
];

let container;
let root;
beforeEach(() => {
  vi.clearAllMocks();
  aiApi.getAiStatus.mockImplementation(async () => ({ available: true, model: 'us.moonshotai.kimi-k3' }));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

async function show(element) {
  await act(async () => { root.render(<MemoryRouter>{element}</MemoryRouter>); });
  await act(async () => { await Promise.resolve(); });
}

const generateButton = () => [...document.querySelectorAll('button')].find((b) => /Generate notices/.test(b.textContent));
const text = () => container.textContent;
// The pop-up (features/notices/ConfirmDialog.jsx): rendered at the end of <body>.
const popup = () => document.querySelector('[role="alertdialog"]');
const confirmButton = () => document.querySelector('[data-testid="alert-confirm"]');
const cancelButton = () => document.querySelector('[data-testid="alert-cancel"]');
const languageBox = (code) => document.querySelector(`[data-testid="lang-${code}"]`);

async function click(button) {
  await act(async () => { button.click(); });
  // Each generation is awaited in turn; let them all settle.
  for (let i = 0; i < 10; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => { await Promise.resolve(); });
  }
}

// Generate notices → the language pop-up → its confirm button.
async function generateWithDefaults() {
  await click(generateButton());
  await click(confirmButton());
}

function panel(props = {}) {
  return (
    <GenerateNoticesPanel applicationId="app-1" gaps={GAPS} contact={CONTACT} rateLimitWaitMs={0}
      canWrite onGenerated={vi.fn()} {...props} />
  );
}

describe('Generate notices — the Notices page', () => {
  it('T-GEN-20 no right to create notices: no button at all', async () => {
    await show(panel({ canWrite: false }));
    expect(generateButton()).toBeUndefined();
  });

  it('T-GEN-21 no DPO / Grievance Officer email or phone: a warning that links to Settings, and the button is off', async () => {
    await show(panel({ contact: { name: 'Priya Sharma', email: '', phone: '' } }));
    const warning = container.querySelector('[data-testid="generate-needs-contact"]');
    expect(warning.textContent).toMatch(/Add the DPO \/ Grievance Officer/);
    expect(warning.querySelector('a').getAttribute('href')).toBe('/settings/organization');
    expect(generateButton().disabled).toBe(true);
  });

  it('T-GEN-22 the AI not set up on the server: the button is off and says why', async () => {
    aiApi.getAiStatus.mockImplementation(async () => ({ available: false }));
    await show(panel());
    expect(generateButton().disabled).toBe(true);
    expect(text()).toMatch(/AI writer is not set up/);
  });

  it('T-GEN-23 asks first in a pop-up, then generates one purpose at a time and shows each one done', async () => {
    noticesApi.generateNotice
      .mockResolvedValueOnce({ notice: { id: 'n1', code: 'NTC-001' }, translation_failures: [], failing_checks: [] })
      .mockResolvedValueOnce({ notice: { id: 'n2', code: 'NTC-002' }, translation_failures: [], failing_checks: [] });
    const onGenerated = vi.fn();
    await show(panel({ onGenerated }));
    expect(generateButton().textContent).toContain('(2)');
    await click(generateButton());

    // The app's own pop-up, not the browser's.
    expect(popup().textContent).toContain('Generate 2 notices with AI');
    expect(confirmButton().textContent).toBe('Generate 2 notices');
    expect(noticesApi.generateNotice).not.toHaveBeenCalled();
    await click(confirmButton());

    expect(popup()).toBeNull();
    expect(noticesApi.generateNotice).toHaveBeenCalledTimes(2);
    // The graph purpose is described; the saved one goes by its key. Each
    // carries the languages ticked in the pop-up (Hindi and Bengali by default).
    expect(noticesApi.generateNotice.mock.calls[0][0]).toEqual({
      application_id: 'app-1', purpose_key: 'order_delivery', languages: ['bn', 'hi'],
      purpose: { title: 'Order delivery', pii_types: ['Name', 'PhoneNumber'], retention_text: '90 days', activity: 'Ships the order' }
    });
    expect(noticesApi.generateNotice.mock.calls[1][0]).toEqual({ application_id: 'app-1', purpose_key: 'marketing_emails', languages: ['bn', 'hi'] });

    const progress = container.querySelector('[data-testid="generate-progress"]').textContent;
    expect(progress).toMatch(/Order delivery.*NTC-001/);
    expect(progress).toMatch(/Marketing emails.*NTC-002/);
    expect(progress).toMatch(/2 of 2 notices generated/);
    // The summary: a full progress bar and the counts.
    expect(container.querySelector('[data-testid="generate-bar"]').style.width).toBe('100%');
    expect(container.querySelector('[data-testid="generate-counts"]').textContent).toMatch(/2 saved/);
    expect(onGenerated).toHaveBeenCalled();
  });

  it('T-GEN-24 one purpose failing shows why and the next one still runs; a language that failed is named', async () => {
    noticesApi.generateNotice
      .mockRejectedValueOnce({ response: { data: { error: { message: 'Unknown data item: Foo' } } } })
      .mockResolvedValueOnce({ notice: { id: 'n2', code: 'NTC-002' }, translation_failures: [{ language: 'bn', message: 'timeout' }], failing_checks: [] });
    await show(panel());
    await generateWithDefaults();
    const progress = container.querySelector('[data-testid="generate-progress"]').textContent;
    expect(progress).toMatch(/Unknown data item: Foo/);
    expect(progress).toMatch(/NTC-002/);
    expect(progress).toMatch(/Bengali not translated/);
    expect(progress).toMatch(/1 of 2 notices generated · 1 failed/);
  });

  it('T-GEN-43 the AI’s per-minute limit pauses that purpose and tries it again — it does not fail', async () => {
    const limited = { response: { status: 429, data: { error: { code: 'RATE_LIMITED', message: 'Too many AI generations in a minute — wait a moment and try again' } } } };
    noticesApi.generateNotice
      .mockRejectedValueOnce(limited)
      .mockResolvedValueOnce({ notice: { id: 'n1', code: 'NTC-001' }, translation_failures: [], failing_checks: [] })
      .mockResolvedValueOnce({ notice: { id: 'n2', code: 'NTC-002' }, translation_failures: [], failing_checks: [] });
    await show(panel());
    await generateWithDefaults();
    expect(noticesApi.generateNotice).toHaveBeenCalledTimes(3);
    // Order delivery was asked for twice: once refused by the limit, then done.
    expect(noticesApi.generateNotice.mock.calls[0][0].purpose_key).toBe('order_delivery');
    expect(noticesApi.generateNotice.mock.calls[1][0].purpose_key).toBe('order_delivery');
    const progress = container.querySelector('[data-testid="generate-progress"]').textContent;
    expect(progress).toMatch(/2 of 2 notices generated/);
    expect(progress).not.toMatch(/Too many AI generations/);
  });

  it('T-GEN-51 a finished run can be hidden with ✕; there is no ✕ while it runs', async () => {
    let finish;
    noticesApi.generateNotice
      .mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }))
      .mockResolvedValueOnce({ notice: { id: 'n2', code: 'NTC-002' }, translation_failures: [], failing_checks: [] });
    await show(panel());
    await generateWithDefaults();
    const hideButton = () => container.querySelector('[data-testid="generate-hide"]');
    expect(hideButton()).toBeNull();                       // still running
    await act(async () => { finish({ notice: { id: 'n1', code: 'NTC-001' }, translation_failures: [], failing_checks: [] }); });
    await click(document.body);
    expect(container.querySelector('[data-testid="generate-progress"]').textContent).toMatch(/2 of 2 notices generated/);
    await click(hideButton());
    expect(container.querySelector('[data-testid="generate-progress"]')).toBeNull();
  });

  it('T-GEN-25 Cancel in the pop-up sends nothing', async () => {
    await show(panel());
    await click(generateButton());
    await click(cancelButton());
    expect(popup()).toBeNull();
    expect(noticesApi.generateNotice).not.toHaveBeenCalled();
  });
});

describe('Generate notices — choosing the languages', () => {
  it('T-GEN-26 English is always ticked and cannot be unticked; the server’s default languages start ticked', async () => {
    aiApi.getAiStatus.mockImplementation(async () => ({ available: true, notice_languages: ['ta'] }));
    await show(panel());
    expect(text()).toMatch(/pick the languages/i);
    await click(generateButton());
    expect(languageBox('en').checked).toBe(true);
    expect(languageBox('en').disabled).toBe(true);
    expect(languageBox('ta').checked).toBe(true);
    expect(languageBox('hi').checked).toBe(false);
    // All 22 scheduled languages can be ticked, plus English.
    expect(document.querySelectorAll('[data-testid^="lang-"]')).toHaveLength(23);
  });

  it('T-GEN-44 tick one or many: the ticked languages are what each notice is translated into', async () => {
    noticesApi.generateNotice.mockResolvedValue({ notice: { id: 'n1', code: 'NTC-001' }, translation_failures: [], failing_checks: [] });
    await show(panel());
    await click(generateButton());
    await click(languageBox('bn'));          // untick Bengali
    await click(languageBox('mr'));          // tick Marathi
    expect(popup().textContent).toContain('English + 2 languages');
    await click(confirmButton());
    expect(noticesApi.generateNotice.mock.calls[0][0].languages).toEqual(['hi', 'mr']);
  });

  it('T-GEN-45 Select all ticks all 22; Clear leaves English only, and nothing is translated', async () => {
    noticesApi.generateNotice.mockResolvedValue({ notice: { id: 'n1', code: 'NTC-001' }, translation_failures: [], failing_checks: [] });
    await show(panel());
    await click(generateButton());
    await click([...popup().querySelectorAll('button')].find((b) => b.textContent === 'Select all'));
    expect([...document.querySelectorAll('[data-testid^="lang-"]')].every((box) => box.checked)).toBe(true);
    expect(popup().textContent).toContain('English + 22 languages');
    await click([...popup().querySelectorAll('button')].find((b) => b.textContent === 'Clear'));
    expect(popup().textContent).toContain('English only');
    await click(confirmButton());
    expect(noticesApi.generateNotice.mock.calls[0][0].languages).toEqual([]);
  });
});

describe('Generate notices — Restore original', () => {
  const ORIGINAL = { title: 'Marketing emails', body_by_language: { en: 'As generated.', hi: '[hi] As generated.' } };
  const generatedNotice = (changes = {}) => ({
    id: 'n1', code: 'NTC-001', title: 'Marketing emails',
    body_by_language: { en: 'As generated.', hi: '[hi] As generated.' },
    generated: { by: 'ai', model: 'us.moonshotai.kimi-k3', generated_at: '2026-11-16T10:00:00.000Z', original: ORIGINAL },
    ...changes
  });
  const restoreButton = () => [...document.querySelectorAll('button')].find((b) => /Restore original/.test(b.textContent));

  it('T-GEN-27 a generated notice says so; Restore original is off until something was changed', async () => {
    await show(<GeneratedNoticeBar notice={generatedNotice()} dirty={false} onRestored={vi.fn()} />);
    // Short, and no date (2026-11-17).
    expect(text()).toContain('Generated by AI · the original is kept');
    expect(text()).not.toMatch(/2026|Nov| on /);
    expect(restoreButton().disabled).toBe(true);
    await show(<GeneratedNoticeBar notice={generatedNotice()} dirty onRestored={vi.fn()} />);
    expect(restoreButton().disabled).toBe(false);
    // A notice written by hand shows nothing.
    await show(<GeneratedNoticeBar notice={{ ...generatedNotice(), generated: null }} dirty onRestored={vi.fn()} />);
    expect(text()).toBe('');
  });

  it('T-GEN-28 Restore original asks first in a pop-up, then puts the generated notice back', async () => {
    noticesApi.restoreOriginal.mockResolvedValue(generatedNotice());
    const onRestored = vi.fn();
    await show(<GeneratedNoticeBar notice={generatedNotice({ body_by_language: { en: 'Edited.' } })} dirty={false} onRestored={onRestored} />);
    await click(restoreButton());
    expect(popup().textContent).toMatch(/Restore the original notice\?/);
    expect(popup().textContent).toMatch(/Your edits will be lost/);
    expect(noticesApi.restoreOriginal).not.toHaveBeenCalled();
    await click(confirmButton());
    expect(noticesApi.restoreOriginal).toHaveBeenCalledWith('n1');
    expect(onRestored).toHaveBeenCalled();
  });
});

// Found in the live check (2026-11-16): Escape in the Restore pop-up also
// closed the notice editor behind it, and the edit with it.
describe('Generate notices — Escape in a pop-up', () => {
  it('T-GEN-50 Escape closes the pop-up only, not the editor it was opened from', async () => {
    const closeEditor = vi.fn();
    const notice = {
      id: 'n1', code: 'NTC-001', title: 'Marketing emails', body_by_language: { en: 'Edited.' },
      generated: { by: 'ai', generated_at: '2026-11-16T10:00:00.000Z', original: { title: 'Marketing emails', body_by_language: { en: 'As generated.' } } }
    };
    // The notice editor is a Radix sheet (components/primitives/sheet.jsx).
    await show(
      <Sheet open onOpenChange={(next) => { if (!next) closeEditor(); }}>
        <SheetContent aria-describedby={undefined}>
          <SheetTitle>Editor</SheetTitle>
          <SheetBody><GeneratedNoticeBar notice={notice} dirty={false} onRestored={vi.fn()} /></SheetBody>
        </SheetContent>
      </Sheet>
    );
    await click([...document.querySelectorAll('button')].find((b) => /Restore original/.test(b.textContent)));
    expect(popup()).not.toBeNull();
    await act(async () => {
      popup().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    await click(document.body);
    expect(popup()).toBeNull();
    expect(closeEditor).not.toHaveBeenCalled();
    expect(noticesApi.restoreOriginal).not.toHaveBeenCalled();
  });
});
