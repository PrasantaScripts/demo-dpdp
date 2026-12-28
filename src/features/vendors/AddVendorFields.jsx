import React from 'react';
import { Checkbox } from '@/components/primitives/checkbox.jsx';
import { Input } from '@/components/primitives/input.jsx';
import { Label } from '@/components/primitives/label.jsx';
import { Textarea } from '@/components/primitives/textarea.jsx';
import { Toggle } from '@/components/primitives/toggle.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/primitives/select.jsx';
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';
import { PII_UNIVERSE } from '@/lib/pii.js';
import { cn } from '@/lib/utils.js';

// The fields of "Add vendor" (ported from the legacy VendorCreateDialog).
// Only the application and the name are required (POST /vendors).

const FIELD_CLASS = 'flex flex-col gap-1.5';

function FieldError({ id, children }) {
  if (!children) return null;
  return <p id={id} className="text-sm text-critical">{children}</p>;
}

function TextField({ id, label, value, onChange, placeholder, error, className }) {
  return (
    <div className={cn(FIELD_CLASS, className)}>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        autoComplete="off"
      />
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

function PiiChoices({ picked, onToggle }) {
  return (
    <fieldset className={cn(FIELD_CLASS, 'col-span-2')}>
      <legend className="mb-1.5 text-sm font-medium text-foreground">PII shared</legend>
      <div className="flex flex-wrap gap-1.5">
        {PII_UNIVERSE.map((pii) => (
          <Toggle
            key={pii}
            variant="outline"
            size="sm"
            className="px-2.5 text-xs"
            title={pii}
            pressed={picked.includes(pii)}
            onPressedChange={() => onToggle(pii)}
          >
            {formatIdentifierLabel(pii)}
          </Toggle>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * @param {{
 *   form: Object, setField: (name: string, value: any) => void, errors: Object<string, string>,
 *   applications: { id: string, name: string }[]
 * }} props
 */
export function AddVendorFields({ form, setField, errors, applications }) {
  function togglePii(pii) {
    const picked = form.pii_shared.includes(pii)
      ? form.pii_shared.filter((candidate) => candidate !== pii)
      : [...form.pii_shared, pii];
    setField('pii_shared', picked);
  }

  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4">
      <div className={cn(FIELD_CLASS, 'col-span-2')}>
        <Label htmlFor="vendor-application">Application *</Label>
        <Select value={form.application_id} onValueChange={(value) => setField('application_id', value)}>
          <SelectTrigger
            id="vendor-application"
            aria-invalid={errors.application_id ? true : undefined}
            aria-describedby={errors.application_id ? 'vendor-application-error' : undefined}
          >
            <SelectValue placeholder="Choose…" />
          </SelectTrigger>
          <SelectContent>
            {applications.map((application) => (
              <SelectItem key={application.id} value={application.id}>{application.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError id="vendor-application-error">{errors.application_id}</FieldError>
      </div>
      <TextField id="vendor-name" label="Name *" value={form.name} onChange={(value) => setField('name', value)} error={errors.name} className="col-span-2" />
      <TextField id="vendor-role" label="Role" value={form.role} onChange={(value) => setField('role', value)} placeholder="e.g. CRM & campaigns" />
      <TextField id="vendor-jurisdiction" label="Jurisdiction" value={form.jurisdiction} onChange={(value) => setField('jurisdiction', value)} placeholder="e.g. US / IE / IN" />
      <TextField id="vendor-owner" label="Owner" value={form.owner} onChange={(value) => setField('owner', value)} placeholder="Internal team" className="col-span-2" />
      <div className="col-span-2 flex items-start gap-2">
        <Checkbox
          id="vendor-cross-border"
          checked={form.cross_border}
          onCheckedChange={(checked) => setField('cross_border', checked === true)}
          className="mt-0.5"
        />
        <Label htmlFor="vendor-cross-border" className="font-normal">
          Outside India: adds the cross-border transfer row (S.16) to its contract checklist
        </Label>
      </div>
      <PiiChoices picked={form.pii_shared} onToggle={togglePii} />
      <TextField
        id="vendor-activities"
        label="Activities (comma-separated RoPA names)"
        value={form.activities}
        onChange={(value) => setField('activities', value)}
        placeholder="e.g. PromoEnrolment, ProductAnalytics"
        className="col-span-2"
      />
      <div className={cn(FIELD_CLASS, 'col-span-2')}>
        <Label htmlFor="vendor-note">Note</Label>
        <Textarea id="vendor-note" rows={2} value={form.note} onChange={(event) => setField('note', event.target.value)} />
      </div>
    </div>
  );
}
