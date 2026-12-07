export const money = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

export const dateTime = (d: string | Date) =>
  new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(d));

export const dateOnly = (d: string | Date) =>
  new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(d));
