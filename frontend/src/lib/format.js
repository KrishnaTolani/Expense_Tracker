export const currency = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value ?? 0);

export const shortDate = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

export const monthName = (year, monthIndex) =>
  new Date(year, monthIndex - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
