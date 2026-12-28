import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { SeverityBadge } from '../../../src/components/display/SeverityBadge.jsx';
import { StatusBadge } from '../../../src/components/display/StatusBadge.jsx';

afterEach(cleanup);

function badgeFor(text) {
  return screen.getByText(text).closest('[data-tone]');
}

describe('SeverityBadge', () => {
  it('maps each severity to its badge variant', () => {
    render(
      <div>
        <SeverityBadge severity="critical" />
        <SeverityBadge severity="high" />
        <SeverityBadge severity="medium" />
        <SeverityBadge severity="low" />
      </div>
    );
    expect(badgeFor('Critical').getAttribute('data-tone')).toBe('critical-solid');
    expect(badgeFor('Critical').className).toContain('bg-critical');
    expect(badgeFor('High').getAttribute('data-tone')).toBe('critical');
    expect(badgeFor('High').className).toContain('bg-critical-soft');
    expect(badgeFor('Medium').getAttribute('data-tone')).toBe('warning');
    expect(badgeFor('Low').getAttribute('data-tone')).toBe('neutral');
  });

  it('always carries a label and an 8px square marker, never colour alone', () => {
    render(<SeverityBadge severity="HIGH" />);
    const badge = badgeFor('High');
    const marker = badge.querySelector('[data-marker]');
    expect(marker).not.toBeNull();
    expect(marker.className).toContain('size-2');
    expect(marker.className).toContain('bg-critical');
    expect(marker.className).not.toContain('rounded');
    expect(marker.getAttribute('aria-hidden')).toBe('true');
  });

  it('uses the on-solid marker colour on the solid critical badge', () => {
    render(<SeverityBadge severity="critical" />);
    expect(badgeFor('Critical').querySelector('[data-marker]').className).toContain('bg-critical-on-solid');
  });
});

describe('StatusBadge', () => {
  it('shows the sentence-case status label and the matching tone', () => {
    render(
      <div>
        <StatusBadge status="pending_approval" />
        <StatusBadge status="published" />
        <StatusBadge status="in_progress" />
        <StatusBadge status="overdue" />
        <StatusBadge status="archived" />
      </div>
    );
    expect(badgeFor('Pending approval').getAttribute('data-tone')).toBe('warning');
    expect(badgeFor('Published').getAttribute('data-tone')).toBe('success');
    expect(badgeFor('In progress').getAttribute('data-tone')).toBe('info');
    expect(badgeFor('Overdue').getAttribute('data-tone')).toBe('critical');
    expect(badgeFor('Archived').getAttribute('data-tone')).toBe('neutral');
  });

  it('uses a custom label while keeping the tone from the status', () => {
    render(<StatusBadge status="published" label="Live (v4)" />);
    expect(badgeFor('Live (v4)').getAttribute('data-tone')).toBe('success');
    expect(screen.queryByText('Published')).toBeNull();
  });

  it('falls back to neutral for unknown statuses', () => {
    render(<StatusBadge status="something_else" />);
    expect(badgeFor('Something else').getAttribute('data-tone')).toBe('neutral');
  });
});
