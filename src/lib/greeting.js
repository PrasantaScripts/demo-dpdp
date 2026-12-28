// Post-login greeting text (docs/DESIGN.md §9.2). Browser local time:
// before 12:00 "Good morning", before 17:00 "Good afternoon", else "Good evening".

/**
 * @param {Date} [date] defaults to now
 * @returns {'Good morning'|'Good afternoon'|'Good evening'}
 */
export function greetingFor(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * First word of a person's name, or '' when there is no usable name.
 * @param {string|null|undefined} name
 */
export function firstNameOf(name) {
  if (typeof name !== 'string') return '';
  const trimmed = name.trim();
  if (trimmed === '') return '';
  return trimmed.split(/\s+/)[0];
}

/**
 * "Good morning, Asha", or just "Good morning" when there is no name.
 * @param {string|null|undefined} name
 * @param {Date} [date] defaults to now
 */
export function greetingLine(name, date = new Date()) {
  const greeting = greetingFor(date);
  const firstName = firstNameOf(name);
  return firstName ? `${greeting}, ${firstName}` : greeting;
}
