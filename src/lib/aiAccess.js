// Money formatting for Settings → AI usage.

// "₹3.80" — rupees with two decimals, Indian digit grouping.
export function rupees(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// "$0.0400" — dollars to four decimals: one generation costs a few cents.
export function dollars(amount) {
  return `$${Number(amount || 0).toFixed(4)}`;
}
