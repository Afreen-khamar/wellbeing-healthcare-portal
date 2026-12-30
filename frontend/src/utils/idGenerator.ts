import { appConfig } from '../config/appConfig';

/**
 * Generates the next automatic code in `PREFIX-0001` format (e.g., EMP-0001 or CLT-0001).
 */
export function generateNextCode(
  existingCodes: string[],
  prefix: string,
  padding: number,
): string {
  const safePrefix = (prefix || 'ID').trim().toUpperCase();
  const safePadding = Math.min(8, Math.max(2, padding || 4));
  const escapedPrefix = safePrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^${escapedPrefix}-(\\d+)$`, 'i');

  let maxNumber = 0;
  for (const code of existingCodes) {
    const match = code.trim().match(pattern);
    if (match) {
      const value = Number.parseInt(match[1], 10);
      if (Number.isFinite(value) && value > maxNumber) {
        maxNumber = value;
      }
    }
  }

  return `${safePrefix}-${String(maxNumber + 1).padStart(safePadding, '0')}`;
}

export function generateNextEmployeeCode(
  employees: { employeeCode: string }[],
  prefix: string = appConfig.employeeIdPrefix,
  padding: number = appConfig.employeeIdPadding,
): string {
  return generateNextCode(
    employees.map((e) => e.employeeCode),
    prefix,
    padding,
  );
}

export function generateNextClientCode(
  clients: { clientCode: string }[],
  prefix: string = appConfig.clientIdPrefix,
  padding: number = appConfig.clientIdPadding,
): string {
  return generateNextCode(
    clients.map((c) => c.clientCode),
    prefix,
    padding,
  );
}

/**
 * Generates a unique in-memory ID for preview records.
 */
export function generateLocalId(prefix: string): string {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${stamp}_${rand}`;
}
