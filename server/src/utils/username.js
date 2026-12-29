export function buildUsername(companyCode, name) {
  const clean = String(name).trim().toLowerCase();
  if (!/^[a-z0-9_]{3,30}$/.test(clean)) {
    throw new Error('Username: 3-30 characters, only letters, numbers and _');
  }
  return `${companyCode.toLowerCase()}.${clean}`;
}
