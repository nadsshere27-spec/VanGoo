// The next 10th of a month, the usual fee deadline
export function nextTenth() {
  const d = new Date();
  if (d.getDate() > 10) d.setMonth(d.getMonth() + 1, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-10`;
}
