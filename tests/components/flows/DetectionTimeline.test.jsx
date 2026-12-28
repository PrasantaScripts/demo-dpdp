// The Root cause detection timeline (review finding R-02): one focusable
// slider instead of a button per day, driven by arrow keys.
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { DetectionTimeline } from '@/features/rca/DetectionTimeline.jsx';

afterEach(cleanup);

// Ten days, 1 to 10 Nov 2026, with detections on the 1st, 4th (two) and 10th.
const ROWS = [
  { id: 'a', detectedOn: '2026-11-01' },
  { id: 'b', detectedOn: '2026-11-04' },
  { id: 'c', detectedOn: '2026-11-04' },
  { id: 'd', detectedOn: '2026-11-10' }
];

function renderTimeline({ value = null } = {}) {
  const onChange = vi.fn();
  const view = render(<DetectionTimeline allRows={ROWS} matchingRows={ROWS} value={value} onChange={onChange} />);
  return { ...view, onChange };
}

function press(element, key, options = {}) {
  fireEvent.keyDown(element, { key, ...options });
}

describe('DetectionTimeline', () => {
  it('TC-A11Y-02 is one tab stop: a slider over every day, with no button per day', () => {
    const { container } = renderTimeline();
    const slider = screen.getByRole('slider', { name: 'Detections per day' });
    expect(slider.getAttribute('tabindex')).toBe('0');
    expect(slider.getAttribute('aria-valuemin')).toBe('0');
    expect(slider.getAttribute('aria-valuemax')).toBe('9');
    expect(slider.querySelectorAll('button')).toHaveLength(0);
    expect(container.querySelectorAll('[data-slot="detection-timeline"] [tabindex]')).toHaveLength(1);
    // The bars are decoration; the slider speaks for them.
    for (const bar of slider.children) expect(bar.getAttribute('aria-hidden')).toBe('true');
  });

  it('TC-A11Y-02 arrow keys move a day and Enter filters to that day', () => {
    const { onChange } = renderTimeline();
    const slider = screen.getByRole('slider');
    fireEvent.focus(slider);
    // Focus starts on the latest day.
    expect(slider.getAttribute('aria-valuetext')).toBe('10 Nov 2026: 1 detection');

    press(slider, 'Home');
    press(slider, 'ArrowRight');
    press(slider, 'ArrowRight');
    press(slider, 'ArrowRight');
    expect(slider.getAttribute('aria-valuenow')).toBe('3');
    expect(slider.getAttribute('aria-valuetext')).toBe('4 Nov 2026: 2 detections');

    press(slider, 'Enter');
    expect(onChange).toHaveBeenCalledWith({ from: '2026-11-04', to: '2026-11-04' });
  });

  it('TC-A11Y-02 Shift with the arrows selects a range; Esc drops it, Enter applies it', () => {
    const { onChange } = renderTimeline();
    const slider = screen.getByRole('slider');
    fireEvent.focus(slider);
    press(slider, 'Home');
    press(slider, 'ArrowRight', { shiftKey: true });
    press(slider, 'ArrowRight', { shiftKey: true });
    expect(slider.getAttribute('aria-valuetext')).toContain('Range 1 Nov 2026 to 3 Nov 2026');

    press(slider, 'Escape');
    expect(slider.getAttribute('aria-valuetext')).not.toContain('Range');
    expect(onChange).not.toHaveBeenCalled();

    press(slider, 'End', { shiftKey: true });
    press(slider, 'PageDown', { shiftKey: true });
    press(slider, 'Enter');
    expect(onChange).toHaveBeenCalledWith({ from: '2026-11-03', to: '2026-11-03' });
  });

  it('keeps the cursor inside the days and starts on an applied range', () => {
    renderTimeline({ value: { from: '2026-11-02', to: '2026-11-05' } });
    const slider = screen.getByRole('slider');
    fireEvent.focus(slider);
    expect(slider.getAttribute('aria-valuenow')).toBe('4');
    expect(slider.getAttribute('aria-valuetext')).toContain('Filtered to 2 Nov 2026 to 5 Nov 2026');
    press(slider, 'End');
    press(slider, 'PageUp');
    expect(slider.getAttribute('aria-valuenow')).toBe('9');
    expect(screen.getByRole('button', { name: 'Clear range' })).toBeTruthy();
  });

  it('draws nothing when the incidents share one detection day', () => {
    const { container } = render(
      <DetectionTimeline allRows={[ROWS[0]]} matchingRows={[ROWS[0]]} value={null} onChange={() => {}} />
    );
    expect(container.innerHTML).toBe('');
  });
});
