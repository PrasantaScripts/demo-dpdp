import React from 'react';
import { Input } from '@/components/primitives/input.jsx';
import { Label } from '@/components/primitives/label.jsx';
import { Textarea } from '@/components/primitives/textarea.jsx';
import { Toggle } from '@/components/primitives/toggle.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/primitives/select.jsx';
import { cn } from '@/lib/utils.js';

// The fields of "Log new request" (ported from the legacy DsarCreateDialog).
// The choices are the values POST /dsars accepts (server/src/routes/dsars.js).

export const REQUEST_TYPES = ['Access', 'Correction', 'Erasure', 'Nomination'];

// The languages a request can be logged in; the names are written in their own script.
export const REQUEST_LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी', lang: 'hi' },
  { value: 'bn', label: 'বাংলা', lang: 'bn' }
];

export const REQUEST_SOURCES = [
  { value: 'web_form', label: 'Web form' },
  { value: 'email', label: 'Email' },
  { value: 'in_app', label: 'In-app' },
  { value: 'voice', label: 'Voice line' },
  { value: 'admin', label: 'Logged by an admin' }
];

const FIELD_CLASS = 'flex flex-col gap-1.5';

function FieldError({ id, children }) {
  if (!children) return null;
  return <p id={id} className="text-sm text-critical">{children}</p>;
}

function SelectField({ id, label, value, onChange, options, error }) {
  return (
    <div className={FIELD_CLASS}>
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}>
          <SelectValue placeholder="Choose…" />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              <span lang={option.lang}>{option.label}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

function PurposeChoices({ purposes, picked, onToggle }) {
  return (
    <fieldset className={cn(FIELD_CLASS, 'col-span-2')}>
      <legend className="mb-1.5 text-sm font-medium text-foreground">Purposes</legend>
      {purposes.length === 0 ? (
        <p className="text-sm text-muted-foreground">No purposes for this application.</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {purposes.map((purpose) => (
            <Toggle
              key={purpose.key}
              variant="outline"
              size="sm"
              className="px-2.5 text-xs"
              pressed={picked.includes(purpose.key)}
              onPressedChange={() => onToggle(purpose.key)}
            >
              {purpose.title || purpose.key}
            </Toggle>
          ))}
        </div>
      )}
    </fieldset>
  );
}

/**
 * @param {{
 *   form: Object, setField: (name: string, value: any) => void, errors: Object<string, string>,
 *   applications: { id: string, name: string }[], purposes: { key: string, title?: string }[]
 * }} props
 */
export function LogRequestFields({ form, setField, errors, applications, purposes }) {
  function togglePurpose(key) {
    const picked = form.purposes.includes(key)
      ? form.purposes.filter((candidate) => candidate !== key)
      : [...form.purposes, key];
    setField('purposes', picked);
  }

  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4">
      <div className="col-span-2">
        <SelectField
          id="dsar-application"
          label="Application *"
          value={form.application_id}
          onChange={(value) => setField('application_id', value)}
          options={applications.map((application) => ({ value: application.id, label: application.name }))}
          error={errors.application_id}
        />
      </div>
      <div className={cn(FIELD_CLASS, 'col-span-2')}>
        <Label htmlFor="dsar-principal-name">Principal name *</Label>
        <Input
          id="dsar-principal-name"
          value={form.principal_name}
          onChange={(event) => setField('principal_name', event.target.value)}
          aria-invalid={errors.principal_name ? true : undefined}
          aria-describedby={errors.principal_name ? 'dsar-principal-name-error' : undefined}
          autoComplete="off"
        />
        <FieldError id="dsar-principal-name-error">{errors.principal_name}</FieldError>
      </div>
      <div className={cn(FIELD_CLASS, 'col-span-2')}>
        <Label htmlFor="dsar-principal-email">Principal email</Label>
        <Input
          id="dsar-principal-email"
          type="email"
          value={form.principal_email}
          onChange={(event) => setField('principal_email', event.target.value)}
          autoComplete="off"
        />
      </div>
      <SelectField
        id="dsar-type"
        label="Type"
        value={form.type}
        onChange={(value) => setField('type', value)}
        options={REQUEST_TYPES.map((type) => ({ value: type, label: type }))}
      />
      <SelectField
        id="dsar-language"
        label="Language"
        value={form.language}
        onChange={(value) => setField('language', value)}
        options={REQUEST_LANGUAGES}
      />
      <SelectField
        id="dsar-source"
        label="Source"
        value={form.source}
        onChange={(value) => setField('source', value)}
        options={REQUEST_SOURCES}
      />
      <div className={FIELD_CLASS}>
        <Label htmlFor="dsar-channel">Channel label</Label>
        <Input
          id="dsar-channel"
          value={form.channel_label}
          onChange={(event) => setField('channel_label', event.target.value)}
          placeholder="e.g. Phone call (हिन्दी)"
        />
      </div>
      <PurposeChoices purposes={purposes} picked={form.purposes} onToggle={togglePurpose} />
      <div className={cn(FIELD_CLASS, 'col-span-2')}>
        <Label htmlFor="dsar-note">Note</Label>
        <Textarea id="dsar-note" rows={3} value={form.note} onChange={(event) => setField('note', event.target.value)} />
      </div>
    </div>
  );
}
