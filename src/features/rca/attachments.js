// Helpers for evidence on an incident (2026-12-02; IncidentAttachments.jsx).

export const ATTACHMENT_DOC_TYPES = [
  { value: 'evidence', label: 'Evidence' },
  { value: 'vendor_document', label: 'Vendor document' },
  { value: 'policy', label: 'Policy' },
  { value: 'screenshot', label: 'Screenshot' },
  { value: 'other', label: 'Other' }
];

// The server's default ATTACHMENT_MAX_MB. The server checks again; this only
// saves uploading a file it would refuse.
export const ATTACHMENT_MAX_MB = 10;

// The types the server accepts, by file extension. Browsers report some types
// inconsistently (a CSV is often "application/vnd.ms-excel" on Windows, and
// an empty type is common), so the extension decides.
const MIME_BY_EXTENSION = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv',
  txt: 'text/plain'
};

export function docTypeLabel(value) {
  const found = ATTACHMENT_DOC_TYPES.find((option) => option.value === value);
  return found ? found.label : 'Other';
}

/** The mime type the server expects for this file, or null when it is not accepted. */
export function mimeOfFile(file) {
  const dot = file.name.lastIndexOf('.');
  if (dot < 0) return null;
  const extension = file.name.slice(dot + 1).toLowerCase();
  return MIME_BY_EXTENSION[extension] || null;
}

/** "820 KB", "2.4 MB". */
export function fileSizeText(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${Math.round((bytes / (1024 * 1024)) * 10) / 10} MB`;
}

/** The file's bytes as base64 (no "data:…;base64," prefix). */
export function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new window.FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      resolve(dataUrl.slice(dataUrl.indexOf(',') + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Saves a downloaded Blob under `filename` through a temporary object URL. */
export function saveBlob(blob, filename) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoked on the next tick so the browser has started the download.
  setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
}
