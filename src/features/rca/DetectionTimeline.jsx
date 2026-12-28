import React, { useId, useMemo, useRef, useState } from 'react';
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import { Button } from '@/components/primitives/button.jsx';
import { cn } from '@/lib/utils.js';

// Detections per day above the incident table (SCREEN_SPECS §3). Dragging
// across the bars (or clicking one) sets the "Detected" filter to that range.
// It is drawn only when the incidents carry at least two different detection
// days: one bar says nothing, and dates are never made up.
//
// Keyboard (review finding R-02, WCAG 2.1.1 and 2.5.8): the whole track is one
// focusable slider, one tab stop and a 40px-tall target, instead of a button
// per day. ←/→ move a day, PageUp/PageDown a week, Home/End to the first or
// last day; Shift with any of them extends a range from where it started;
// Enter or Space applies the day or range; Esc drops an unapplied range.

const MAX_DAYS = 366;
const CHART_HEIGHT = 40;
const WEEK = 7;

function dayLabel(isoDay) {
  return format(parseISO(isoDay), 'd MMM yyyy');
}

function countLabel(count) {
  return count === 1 ? '1 detection' : `${count} detections`;
}

/** Every day from the first to the last detection, with how many incidents each holds. */
function buildDays(allRows, matchingRows) {
  const detectedDays = [];
  for (const row of allRows) if (row.detectedOn) detectedDays.push(row.detectedOn);
  if (new Set(detectedDays).size < 2) return [];

  detectedDays.sort();
  const first = parseISO(detectedDays[0]);
  const span = Math.min(differenceInCalendarDays(parseISO(detectedDays[detectedDays.length - 1]), first), MAX_DAYS);

  const countByDay = new Map();
  for (const row of matchingRows) {
    if (row.detectedOn) countByDay.set(row.detectedOn, (countByDay.get(row.detectedOn) || 0) + 1);
  }
  const days = [];
  for (let offset = 0; offset <= span; offset += 1) {
    const isoDay = format(addDays(first, offset), 'yyyy-MM-dd');
    days.push({ isoDay, count: countByDay.get(isoDay) || 0 });
  }
  return days;
}

/** The index of `isoDay` in `days`, or the nearest end when it lies outside them. */
function indexOfDay(days, isoDay) {
  if (!isoDay) return null;
  for (let index = 0; index < days.length; index += 1) {
    if (days[index].isoDay >= isoDay) return index;
  }
  return days.length - 1;
}

/**
 * @param {{ allRows: Object[], matchingRows: Object[], value: object|null, onChange: (value: object|null) => void }} props
 *   matchingRows: rows that pass every filter except the date one.
 */
export function DetectionTimeline({ allRows, matchingRows, value, onChange }) {
  const days = useMemo(() => buildDays(allRows, matchingRows), [allRows, matchingRows]);
  const trackRef = useRef(null);
  const instructionsId = useId();
  // A pointer drag in progress: { start, end } day indexes.
  const [drag, setDrag] = useState(null);
  // Keyboard: the day under the cursor, and where a Shift-range started.
  const [cursor, setCursor] = useState(null);
  const [anchor, setAnchor] = useState(null);
  const [hasFocus, setHasFocus] = useState(false);

  if (days.length === 0) return null;

  let highestCount = 1;
  for (const day of days) highestCount = Math.max(highestCount, day.count);

  // The applied custom range, if any (a preset such as "Last 30 days" is not drawn).
  const hasAppliedRange = Boolean(value && !value.preset && (value.from || value.to));
  const appliedFrom = hasAppliedRange ? (value.from || days[0].isoDay) : null;
  const appliedTo = hasAppliedRange ? (value.to || days[days.length - 1].isoDay) : null;

  // The cursor stays inside the days even if the rows changed under it.
  const cursorIndex = cursor === null ? null : Math.min(cursor, days.length - 1);

  // The highlighted range: a drag, else an unapplied keyboard range, else the applied one.
  let rangeFrom = null;
  let rangeTo = null;
  let isPending = false;
  if (drag) {
    rangeFrom = days[Math.min(drag.start, drag.end)].isoDay;
    rangeTo = days[Math.max(drag.start, drag.end)].isoDay;
    isPending = true;
  } else if (anchor !== null && cursorIndex !== null) {
    rangeFrom = days[Math.min(anchor, cursorIndex)].isoDay;
    rangeTo = days[Math.max(anchor, cursorIndex)].isoDay;
    isPending = true;
  } else if (hasAppliedRange) {
    rangeFrom = appliedFrom;
    rangeTo = appliedTo;
  }
  const hasRange = rangeFrom !== null;

  // ---- pointer --------------------------------------------------------------

  function indexAt(clientX) {
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = (clientX - rect.left) / Math.max(rect.width, 1);
    return Math.min(days.length - 1, Math.max(0, Math.floor(ratio * days.length)));
  }

  function handlePointerDown(event) {
    if (event.button !== 0) return;
    trackRef.current.setPointerCapture?.(event.pointerId);
    const index = indexAt(event.clientX);
    setAnchor(null);
    setDrag({ start: index, end: index });
  }

  function handlePointerMove(event) {
    if (!drag) return;
    const index = indexAt(event.clientX);
    if (index !== drag.end) setDrag({ ...drag, end: index });
  }

  function handlePointerUp() {
    if (!drag) return;
    const from = days[Math.min(drag.start, drag.end)].isoDay;
    const to = days[Math.max(drag.start, drag.end)].isoDay;
    setCursor(drag.end);
    setDrag(null);
    onChange({ from, to });
  }

  // ---- keyboard -------------------------------------------------------------

  function handleFocus() {
    // The cursor and key hints are for keyboard focus; a click shows neither.
    let isKeyboardFocus = true;
    try { isKeyboardFocus = trackRef.current.matches(':focus-visible'); } catch { /* older engines: assume keyboard */ }
    setHasFocus(isKeyboardFocus);
    // Start where the applied range ends, else on the latest day.
    if (cursor === null) {
      const start = hasAppliedRange ? indexOfDay(days, appliedTo) : days.length - 1;
      setCursor(start);
    }
  }

  function handleBlur() {
    setHasFocus(false);
    setAnchor(null);
  }

  function handleKeyDown(event) {
    // A key after a click switches the cursor on.
    if (!hasFocus) setHasFocus(true);
    const current = cursorIndex === null ? days.length - 1 : cursorIndex;
    let next = null;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = current - 1;
    else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = current + 1;
    else if (event.key === 'PageDown') next = current - WEEK;
    else if (event.key === 'PageUp') next = current + WEEK;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = days.length - 1;

    if (next !== null) {
      event.preventDefault();
      const clamped = Math.min(days.length - 1, Math.max(0, next));
      if (event.shiftKey) {
        if (anchor === null) setAnchor(current);
      } else {
        setAnchor(null);
      }
      setCursor(clamped);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const start = anchor === null ? current : Math.min(anchor, current);
      const end = anchor === null ? current : Math.max(anchor, current);
      setAnchor(null);
      onChange({ from: days[start].isoDay, to: days[end].isoDay });
      return;
    }

    if (event.key === 'Escape' && anchor !== null) {
      // Only an unapplied range is dropped here; otherwise Esc is left to the page.
      event.preventDefault();
      event.stopPropagation();
      setAnchor(null);
    }
  }

  // What a screen reader hears for the current position.
  const cursorDay = days[cursorIndex === null ? days.length - 1 : cursorIndex];
  let valueText = `${dayLabel(cursorDay.isoDay)}: ${countLabel(cursorDay.count)}`;
  if (anchor !== null && rangeFrom !== null) valueText += `. Range ${dayLabel(rangeFrom)} to ${dayLabel(rangeTo)}, press Enter to apply`;
  else if (hasAppliedRange) valueText += `. Filtered to ${dayLabel(appliedFrom)} to ${dayLabel(appliedTo)}`;

  let hint = 'Drag across the bars to filter by date';
  if (hasFocus) hint = anchor !== null ? 'Enter applies · Esc cancels' : '←/→ move · Shift extends · Enter applies';

  return (
    <div className="shrink-0 border-b border-border bg-card px-3 pb-2 pt-2" data-slot="detection-timeline">
      <div className="mb-1 flex h-6 items-center justify-between gap-3 text-xs text-muted-foreground">
        <span className="min-w-0 truncate">
          Detections per day{hasRange && !isPending ? ` · ${dayLabel(rangeFrom)} – ${dayLabel(rangeTo)}` : ''}
        </span>
        {hasAppliedRange && !isPending ? (
          <Button variant="link" size="sm" className="shrink-0 text-xs" onClick={() => onChange(null)}>Clear range</Button>
        ) : (
          <span className="shrink-0" aria-hidden="true">{hint}</span>
        )}
      </div>
      <p id={instructionsId} className="sr-only">
        Arrow keys move one day, Page Up and Page Down a week, Home and End to the first or last day.
        Hold Shift to select a range. Enter filters the table to the day or range.
      </p>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Detections per day"
        aria-describedby={instructionsId}
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={days.length - 1}
        aria-valuenow={cursorIndex === null ? days.length - 1 : cursorIndex}
        aria-valuetext={valueText}
        className={cn(
          'relative flex cursor-crosshair touch-none select-none items-end gap-px',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card'
        )}
        style={{ height: CHART_HEIGHT }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setDrag(null)}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
      >
        {/* The baseline: days with no detection show as this line, not as 1px stubs. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-border" />
        {days.map((day, index) => {
          const inRange = !hasRange || (day.isoDay >= rangeFrom && day.isoDay <= rangeTo);
          const barHeight = day.count === 0 ? 0 : Math.max(4, Math.round((day.count / highestCount) * CHART_HEIGHT));
          const isCursor = hasFocus && index === cursorIndex;
          return (
            <span
              key={day.isoDay}
              aria-hidden="true"
              title={`${dayLabel(day.isoDay)} · ${countLabel(day.count)}`}
              className={cn('relative flex h-full min-w-0 flex-1 items-end', isCursor && 'bg-[var(--state-selected)]')}
              data-cursor={isCursor ? 'true' : undefined}
            >
              {day.count > 0 && (
                <span
                  className={cn('w-full', inRange ? 'bg-chart-1' : 'bg-chart-5')}
                  style={{ height: barHeight }}
                />
              )}
              {/* The keyboard cursor: a 2px foreground line through the day. */}
              {isCursor && <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-foreground" />}
            </span>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-xs tabular-nums text-muted-foreground">
        <span>{dayLabel(days[0].isoDay)}</span>
        {hasFocus && cursorDay ? (
          <span className="text-foreground" aria-hidden="true">{dayLabel(cursorDay.isoDay)} · {countLabel(cursorDay.count)}</span>
        ) : null}
        <span>{dayLabel(days[days.length - 1].isoDay)}</span>
      </div>
    </div>
  );
}
