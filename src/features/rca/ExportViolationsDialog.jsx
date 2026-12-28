import React, { useId, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Checkbox } from '@/components/primitives/checkbox.jsx';
import { Label } from '@/components/primitives/label.jsx';
import { RadioGroup, RadioGroupItem } from '@/components/primitives/radio-group.jsx';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from '@/components/primitives/dialog.jsx';
import { DisabledReason } from '@/components/display/DisabledReason.jsx';
import { actionFailed } from '@/lib/errorCopy.js';
import * as incidentsApi from '@/api/incidents.api.js';
import {
  EXPORT_FORMATS, EXPORT_GROUPS, allChosen, exportCount, exportErrorMessage, exportOptions, exportParams,
  fileNameFrom, saveBlob
} from './violationsExport.js';

export const PICK_APPLICATION_TO_EXPORT = 'Pick an application to export';

function plural(count) {
  return `${count.toLocaleString('en-IN')} ${count === 1 ? 'incident' : 'incidents'}`;
}

/** One radio option with its label. */
function RadioOption({ id, value, children }) {
  return (
    <div className="flex items-center gap-2">
      <RadioGroupItem id={id} value={value} />
      <Label htmlFor={id} className="font-normal">{children}</Label>
    </div>
  );
}

/** A group of checkboxes ("Severity": High (12), Medium (40) …). */
function ChoiceGroup({ group, options, chosen, onToggle, disabled }) {
  const baseId = useId();
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-1 text-sm font-medium text-foreground">{group.legend}</legend>
      {options.length === 0 && <p className="text-sm text-muted-foreground">None in this run.</p>}
      {options.map((option, index) => {
        const id = `${baseId}-${index}`;
        return (
          <div key={option.value} className="flex items-center gap-2">
            <Checkbox
              id={id}
              checked={chosen.includes(option.value)}
              disabled={disabled}
              onCheckedChange={(checked) => onToggle(group.key, option.value, checked === true)}
            />
            <Label htmlFor={id} className="font-normal">
              {option.label} <span className="tabular-nums text-muted-foreground">({option.count.toLocaleString('en-IN')})</span>
            </Label>
          </div>
        );
      })}
    </fieldset>
  );
}

/**
 * The Export dialog of the Root cause page: Excel or PDF, every incident of
 * the run or only some issue types, severities and triage statuses, with
 * live counts from the page's rows.
 * @param {{ open: boolean, onOpenChange: (open: boolean) => void, rows: Object[], applicationId: string }} props
 */
export function ExportViolationsDialog({ open, onOpenChange, rows, applicationId }) {
  const options = useMemo(() => exportOptions(rows), [rows]);
  const [format, setFormat] = useState('xlsx');
  const [scope, setScope] = useState('all');
  const [chosen, setChosen] = useState(() => allChosen(options));
  const [busy, setBusy] = useState(false);
  const fieldId = useId();

  const count = exportCount(rows, { scope, chosen });

  function toggle(groupKey, value, checked) {
    setChosen((current) => {
      const without = current[groupKey].filter((item) => item !== value);
      return { ...current, [groupKey]: checked ? [...without, value] : without };
    });
  }

  function changeScope(nextScope) {
    setScope(nextScope);
    // "Choose" starts with everything ticked; the person unticks what they don't want.
    if (nextScope === 'choose') setChosen(allChosen(options));
  }

  async function download() {
    setBusy(true);
    try {
      const params = exportParams({ applicationId, format, scope, chosen, options });
      const response = await incidentsApi.exportViolations(params);
      const fallbackName = `violations.${format}`;
      saveBlob(response.data, fileNameFrom(response.headers?.['content-disposition'], fallbackName));
      toast.success(`Exported ${plural(count)}.`);
      onOpenChange(false);
    } catch (error) {
      toast.error(await exportErrorMessage(error, actionFailed('export the violations')));
    } finally {
      setBusy(false);
    }
  }

  const nothingChosen = count === 0;
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next); }}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Export violations</DialogTitle>
          <DialogDescription>Download the incidents of the current analysis run as a file.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-foreground">Format</legend>
            <RadioGroup value={format} onValueChange={setFormat} aria-label="Format" className="flex gap-5" disabled={busy}>
              {EXPORT_FORMATS.map((option) => (
                <RadioOption key={option.value} id={`${fieldId}-format-${option.value}`} value={option.value}>{option.label}</RadioOption>
              ))}
            </RadioGroup>
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-foreground">Incidents</legend>
            <RadioGroup value={scope} onValueChange={changeScope} aria-label="Incidents" disabled={busy}>
              <RadioOption id={`${fieldId}-scope-all`} value="all">
                All violations <span className="tabular-nums text-muted-foreground">({rows.length.toLocaleString('en-IN')})</span>
              </RadioOption>
              <RadioOption id={`${fieldId}-scope-choose`} value="choose">Choose</RadioOption>
            </RadioGroup>
          </fieldset>

          {scope === 'choose' && (
            <div className="grid grid-cols-1 gap-5 border border-border p-4 sm:grid-cols-3">
              {EXPORT_GROUPS.map((group) => (
                <ChoiceGroup
                  key={group.key}
                  group={group}
                  options={options[group.key]}
                  chosen={chosen[group.key]}
                  onToggle={toggle}
                  disabled={busy}
                />
              ))}
            </div>
          )}
        </div>

        <DialogFooter className="items-center sm:justify-between">
          <p className="text-sm tabular-nums text-muted-foreground" aria-live="polite" data-export-count="">
            {nothingChosen ? 'No incident matches these choices.' : `${plural(count)} will be exported.`}
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="button" disabled={busy || nothingChosen} aria-busy={busy || undefined} onClick={download}>
              <Download aria-hidden="true" />
              {busy ? 'Exporting…' : 'Export'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * The page header's Export button and its dialog. Exports are per
 * application, so without a selected application the button is off and says why.
 */
export function ExportViolationsButton({ rows, applicationId }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <DisabledReason reason={applicationId ? null : PICK_APPLICATION_TO_EXPORT}>
        <Button variant="outline" size="sm" disabled={!applicationId} onClick={() => setOpen(true)}>
          <Download aria-hidden="true" />
          Export
        </Button>
      </DisabledReason>
      {/* Mounted only while open, so each opening starts from the page's current rows. */}
      {open && applicationId && (
        <ExportViolationsDialog open={open} onOpenChange={setOpen} rows={rows} applicationId={applicationId} />
      )}
    </>
  );
}
