// Evidence & attachments on a root-cause incident (2026-12-02): the list for
// everyone with Root cause; "Add link" and "Upload file" (files go to S3 on the
// server) and Remove for those who can triage. With no storage set up on the
// server a file upload shows a warning and links keep working. The e2e side is
// e2e/tests/rca-attachments.spec.js. TC-ATTACH-* IDs appear verbatim.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, within, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { toastMock } = vi.hoisted(() => ({ toastMock: Object.assign(vi.fn(), { error: vi.fn() }) }));
vi.mock('../src/components/primitives/select.jsx', () => import('./support/simpleSelect.jsx'));
vi.mock('../src/components/primitives/sonner.jsx', () => ({ toast: toastMock, Toaster: () => null }));
vi.mock('../src/api/incidents.api.js', () => ({
  listIncidentAttachments: vi.fn(),
  addIncidentAttachment: vi.fn(),
  removeIncidentAttachment: vi.fn(),
  downloadIncidentAttachment: vi.fn()
}));

const incidentsApi = await import('../src/api/incidents.api.js');
const { IncidentAttachments } = await import('../src/features/rca/IncidentAttachments.jsx');

vi.setConfig({ testTimeout: 30000 });

const ROW = { id: 'INC-2026-001', ref: 'INC-aaa', applicationId: null };

const LINK = {
  id: 'att-1', ref: 'INC-aaa', kind: 'link', doc_type: 'vendor_document', title: 'Vendor DPA', note: 'Signed copy',
  url: 'https://vendor.example/dpa.pdf', filename: null, mime: null, size_bytes: null,
  uploaded_by_name: 'Priya Sharma', created_at: '2026-12-01T09:30:00.000Z'
};
const FILE = {
  id: 'att-2', ref: 'INC-aaa', kind: 'file', doc_type: 'screenshot', title: 'consent-banner.png', note: null,
  url: null, filename: 'consent-banner.png', mime: 'image/png', size_bytes: 204800,
  uploaded_by_name: 'Arjun Rao', created_at: '2026-12-01T08:00:00.000Z'
};

function storageNotConfigured() {
  return Object.assign(new Error('503'), {
    response: { status: 503, data: { error: { code: 'STORAGE_NOT_CONFIGURED', message: 'File storage is not set up yet. Add S3_BUCKET to the server\'s .env. You can attach a link instead.' } } }
  });
}

function renderSection({ canTriage = true, currentAppId = 'app-1' } = {}) {
  return render(<IncidentAttachments row={ROW} canTriage={canTriage} currentAppId={currentAppId} />);
}

function section() {
  return document.querySelector('[data-incident-attachments]');
}

beforeEach(() => {
  incidentsApi.listIncidentAttachments.mockReset().mockResolvedValue([LINK, FILE]);
  incidentsApi.addIncidentAttachment.mockReset().mockResolvedValue({});
  incidentsApi.removeIncidentAttachment.mockReset().mockResolvedValue({});
  incidentsApi.downloadIncidentAttachment.mockReset();
  toastMock.mockClear();
  toastMock.error.mockClear();
});

afterEach(() => { cleanup(); });

describe('Root cause evidence & attachments', () => {
  it('TC-ATTACH-01 lists each attachment with its type, who and when; a link opens in a new tab, a file downloads through the API', async () => {
    const user = userEvent.setup();
    const blob = new Blob(['png']);
    incidentsApi.downloadIncidentAttachment.mockResolvedValue(blob);
    URL.createObjectURL = vi.fn(() => 'blob:attachment');
    URL.revokeObjectURL = vi.fn();
    // jsdom cannot navigate; the click that saves the file is all that matters.
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    renderSection();

    const list = await screen.findByRole('list', { name: 'Attachments' });
    expect(incidentsApi.listIncidentAttachments).toHaveBeenCalledWith('INC-aaa', 'app-1');
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toMatch('Vendor DPA');
    expect(items[0].textContent).toMatch(/Vendor document · Priya Sharma/);
    expect(items[0].textContent).toMatch('Signed copy');
    expect(items[1].textContent).toMatch(/Screenshot · 200 KB · Arjun Rao/);

    const open = within(items[0]).getByRole('link', { name: 'Open link Vendor DPA' });
    expect(open.getAttribute('href')).toBe('https://vendor.example/dpa.pdf');
    expect(open.getAttribute('target')).toBe('_blank');
    expect(open.getAttribute('rel')).toBe('noopener noreferrer');

    await user.click(within(items[1]).getByRole('button', { name: 'Download consent-banner.png' }));
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalledWith(blob));
    expect(incidentsApi.downloadIncidentAttachment).toHaveBeenCalledWith('INC-aaa', 'att-2', 'app-1');
    expect(clickSpy).toHaveBeenCalledTimes(1);
    clickSpy.mockRestore();
  });

  it('TC-ATTACH-02 Add link sends the title, URL, type and note, then reads the list again; a server error shows inline', async () => {
    const user = userEvent.setup();
    renderSection();
    await screen.findByRole('list', { name: 'Attachments' });
    const form = screen.getByRole('form', { name: 'Add link' });

    incidentsApi.addIncidentAttachment.mockRejectedValueOnce({
      response: { status: 400, data: { error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details: [{ field: 'url', message: 'must be an http or https URL' }] } } }
    });
    await user.type(within(form).getByLabelText('Title'), 'Retention policy');
    await user.type(within(form).getByLabelText('URL'), 'https://intranet.example/policy');
    await user.selectOptions(within(form).getByLabelText('Type'), 'policy');
    await user.type(within(form).getByLabelText('Note'), 'v3, approved');
    await user.click(within(form).getByRole('button', { name: 'Add link' }));
    expect((await within(form).findByRole('alert')).textContent).toMatch('must be an http or https URL');

    await user.click(within(form).getByRole('button', { name: 'Add link' }));
    await waitFor(() => expect(incidentsApi.listIncidentAttachments).toHaveBeenCalledTimes(2));
    expect(incidentsApi.addIncidentAttachment).toHaveBeenLastCalledWith('INC-aaa', {
      application_id: 'app-1', kind: 'link', title: 'Retention policy', url: 'https://intranet.example/policy', doc_type: 'policy', note: 'v3, approved'
    });
    expect(within(form).queryByRole('alert')).toBeNull();
  });

  it('TC-ATTACH-03 a file upload with no storage set up shows the "not set up" warning, and Add link still works', async () => {
    const user = userEvent.setup();
    renderSection();
    await screen.findByRole('list', { name: 'Attachments' });
    await user.click(screen.getByRole('radio', { name: 'Upload file' }));
    const form = screen.getByRole('form', { name: 'Upload file' });

    incidentsApi.addIncidentAttachment.mockRejectedValueOnce(storageNotConfigured());
    const file = new File(['%PDF-1.4'], 'vendor-dpa.pdf', { type: 'application/pdf' });
    await user.upload(within(form).getByLabelText('File'), file);
    await user.click(within(form).getByRole('button', { name: 'Upload file' }));

    const warning = await within(form).findByRole('status');
    expect(warning.textContent).toMatch('File storage is not set up');
    expect(warning.textContent).toMatch('You can attach a link instead.');
    const body = incidentsApi.addIncidentAttachment.mock.calls[0][1];
    expect(body).toMatchObject({ application_id: 'app-1', kind: 'file', filename: 'vendor-dpa.pdf', mime: 'application/pdf', doc_type: 'evidence' });
    expect(atob(body.content_base64)).toBe('%PDF-1.4');

    await user.click(screen.getByRole('radio', { name: 'Add link' }));
    const linkForm = screen.getByRole('form', { name: 'Add link' });
    await user.type(within(linkForm).getByLabelText('Title'), 'DPA');
    await user.type(within(linkForm).getByLabelText('URL'), 'https://vendor.example/dpa');
    await user.click(within(linkForm).getByRole('button', { name: 'Add link' }));
    await waitFor(() => expect(incidentsApi.addIncidentAttachment).toHaveBeenCalledTimes(2));
  });

  it('TC-ATTACH-04 a file over 10 MB or of a type that cannot be attached is refused before upload', async () => {
    const user = userEvent.setup({ applyAccept: false });
    renderSection();
    await screen.findByRole('list', { name: 'Attachments' });
    await user.click(screen.getByRole('radio', { name: 'Upload file' }));
    const form = screen.getByRole('form', { name: 'Upload file' });

    const big = new File(['x'], 'huge.pdf', { type: 'application/pdf' });
    Object.defineProperty(big, 'size', { value: 11 * 1024 * 1024 });
    await user.upload(within(form).getByLabelText('File'), big);
    expect(within(form).getByRole('alert').textContent).toMatch('the limit is 10 MB');
    expect(within(form).getByRole('button', { name: 'Upload file' }).disabled).toBe(true);

    await user.upload(within(form).getByLabelText('File'), new File(['MZ'], 'run.exe'));
    expect(within(form).getByRole('alert').textContent).toMatch('not a file type that can be attached');
    expect(incidentsApi.addIncidentAttachment).not.toHaveBeenCalled();
  });

  it('TC-ATTACH-05 Remove deletes the attachment and reads the list again', async () => {
    const user = userEvent.setup();
    renderSection();
    await screen.findByRole('list', { name: 'Attachments' });
    await user.click(screen.getByRole('button', { name: 'Remove Vendor DPA' }));
    await waitFor(() => expect(incidentsApi.listIncidentAttachments).toHaveBeenCalledTimes(2));
    expect(incidentsApi.removeIncidentAttachment).toHaveBeenCalledWith('INC-aaa', 'att-1', 'app-1');
  });

  it('TC-ATTACH-06 someone who cannot triage sees the list but no forms and no Remove', async () => {
    renderSection({ canTriage: false });
    await screen.findByRole('list', { name: 'Attachments' });
    expect(within(section()).queryByRole('form')).toBeNull();
    expect(within(section()).queryByRole('button', { name: /Remove/ })).toBeNull();
    expect(within(section()).getByRole('button', { name: 'Download consent-banner.png' })).toBeTruthy();
  });

  it('TC-ATTACH-07 with no application picked nothing is loaded and nothing can be added', async () => {
    renderSection({ currentAppId: null });
    expect(within(section()).getByText(/Pick an application/)).toBeTruthy();
    expect(incidentsApi.listIncidentAttachments).not.toHaveBeenCalled();
    expect(within(section()).queryByRole('form')).toBeNull();
  });
});
