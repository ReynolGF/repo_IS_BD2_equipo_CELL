export function createSupportReference(prefix = "SUP"): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-6);
  return `${prefix}-${stamp}`;
}
