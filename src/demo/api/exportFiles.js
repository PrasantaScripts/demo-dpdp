// Files the demo hands out for "Export violations": a CSV (opens in Excel)
// and a simple one-page PDF. Both are built in the browser.
import { formatClause } from '@/lib/formatClause.js';

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function violationsCsv(rows) {
  const header = ['Incident', 'Severity', 'Issue type', 'Title', 'Clauses', 'Detected', 'Triage', 'Application'];
  const lines = [header.join(',')];
  for (const row of rows) {
    const detected = (row.detected.match(/\d{4}-\d{2}-\d{2}/) || [''])[0];
    const cells = [row.id, row.severity, row.kind, row.title, row.clauses.map(formatClause).join(' · '), detected, row.triage.status, row.app];
    lines.push(cells.map(csvCell).join(','));
  }
  // A byte-order mark so Excel reads the file as UTF-8.
  return new Blob(['﻿', lines.join('\r\n')], { type: 'text/csv' });
}

// PDF text must stay in the basic Latin range of the built-in Helvetica font.
function pdfText(value) {
  const latin = String(value ?? '')
    .replace(/[–—]/g, '-')
    .replace(/[·•]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E]/g, '');
  return latin.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapLine(text, width) {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length > width) {
      lines.push(current.trim());
      current = word;
    } else {
      current = `${current} ${word}`;
    }
  }
  if (current.trim()) lines.push(current.trim());
  return lines;
}

export function violationsPdf(rows, appName) {
  const textLines = [
    { size: 16, text: `Violations - ${appName}` },
    { size: 10, text: `Exported ${new Date().toISOString().slice(0, 10)} - ${rows.length} incidents - sample data` },
    { size: 10, text: '' }
  ];
  for (const row of rows) {
    textLines.push({ size: 11, text: `${row.id}  [${row.severity}]  ${row.kind}  - triage: ${row.triage.status}` });
    for (const part of wrapLine(row.title, 90)) textLines.push({ size: 10, text: `   ${part}` });
    textLines.push({ size: 10, text: `   Clauses: ${row.clauses.map(formatClause).join(', ')}` });
    textLines.push({ size: 10, text: '' });
  }

  // One page; the content stream writes each line 14 points below the last.
  let content = 'BT\n/F1 10 Tf\n50 800 Td\n';
  for (const line of textLines) {
    content += `/F1 ${line.size} Tf\n(${pdfText(line.text)}) Tj\n0 -14 Td\n`;
  }
  content += 'ET';

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [];
  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${objects[index]}\nendobj\n`;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}
