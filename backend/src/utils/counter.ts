import type { ClientSession } from 'mongoose';
import { CounterModel } from '../models/Counter.model';
import { SettingsModel } from '../models/Settings.model';

export type CounterKey = 'employee' | 'client';

/**
 * Atomically increments and formats a sequential code (e.g., EMP-0001 or CLT-0001).
 */
export async function generateSequentialCode(
  key: CounterKey,
  session?: ClientSession,
): Promise<string> {
  const settings = await SettingsModel.findOne({
    singletonKey: 'workspace_settings',
  })
    .session(session ?? null)
    .lean();

  const prefix =
    key === 'employee'
      ? settings?.employeeIdPrefix ?? 'EMP'
      : settings?.clientIdPrefix ?? 'CLT';

  const padding =
    key === 'employee'
      ? settings?.employeeIdPadding ?? 4
      : settings?.clientIdPadding ?? 4;

  const counter = await CounterModel.findByIdAndUpdate(
    key,
    { $inc: { seq: 1 } },
    { upsert: true, new: true, session },
  );

  const seq = counter?.seq ?? 1;
  return `${prefix.toUpperCase()}-${String(seq).padStart(padding, '0')}`;
}
