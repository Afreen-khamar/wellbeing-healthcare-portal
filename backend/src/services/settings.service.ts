import { SettingsModel, type ISettings } from '../models/Settings.model';

export async function getWorkspaceSettings(): Promise<ISettings> {
  const existing = await SettingsModel.findOne({
    singletonKey: 'workspace_settings',
  }).exec();

  if (existing) {
    return existing;
  }

  return SettingsModel.create({ singletonKey: 'workspace_settings' });
}

export async function updateWorkspaceSettings(
  input: Record<string, unknown>,
): Promise<ISettings> {
  const setFields: Record<string, unknown> = {};
  const unsetFields: Record<string, 1> = {};

  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    if (key === 'logoPublicId' && (value === null || value === '')) {
      unsetFields.logoPublicId = 1;
    } else {
      setFields[key] = value;
    }
  }

  const updateDoc: Record<string, unknown> = {
    $setOnInsert: { singletonKey: 'workspace_settings' },
  };
  if (Object.keys(setFields).length > 0) {
    updateDoc.$set = setFields;
  }
  if (Object.keys(unsetFields).length > 0) {
    updateDoc.$unset = unsetFields;
  }

  const updated = await SettingsModel.findOneAndUpdate(
    { singletonKey: 'workspace_settings' },
    updateDoc,
    { upsert: true, new: true, runValidators: true },
  ).exec();

  return updated!;
}
