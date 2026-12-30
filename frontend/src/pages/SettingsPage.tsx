import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  DatabaseBackup,
  Download,
  Hash,
  KeyRound,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { appConfig } from '../config/appConfig';
import { usePreviewStore } from '../context/PreviewStoreContext';
import { ApiError } from '../services/apiClient';
import { backendService } from '../services/backendService';
import type { PaymentMethod } from '../types';
import { generateNextEmployeeCode } from '../utils/idGenerator';
import { triggerTextDownload } from '../utils/salaryCycle';
import { AppLogo } from '../components/ui/AppLogo';
import { Button } from '../components/ui/Button';
import { Field, Input, Select, Textarea } from '../components/ui/Field';

export function SettingsPage() {
  const {
    settings,
    updateSettings,
    changePassword,
    employees,
    exportBackupSnapshot,
    restoreBackupSnapshot,
    showToast,
  } = usePreviewStore();

  const [companyName, setCompanyName] = useState(settings.appDisplayName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const [logoPublicId, setLogoPublicId] = useState(settings.logoPublicId ?? '');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [companyAddress, setCompanyAddress] = useState(settings.companyAddress);
  const [companyPhone, setCompanyPhone] = useState(settings.companyPhone);
  const [ownerDisplayName, setOwnerDisplayName] = useState(
    settings.ownerDisplayName,
  );
  const [ownerEmail, setOwnerEmail] = useState(settings.ownerEmail);
  const [empPrefix, setEmpPrefix] = useState(settings.employeeIdPrefix);
  const [empPadding, setEmpPadding] = useState(String(settings.employeeIdPadding));
  const [defaultCheckIn, setDefaultCheckIn] = useState(settings.defaultCheckIn);
  const [defaultCheckOut, setDefaultCheckOut] = useState(
    settings.defaultCheckOut,
  );
  const [defaultPaymentMethod, setDefaultPaymentMethod] =
    useState<PaymentMethod>(settings.defaultPaymentMethod);

  const logoInputRef = useRef<HTMLInputElement>(null);

  // Sync local form state whenever settings load or update from MongoDB
  useEffect(() => {
    setCompanyName(settings.appDisplayName);
    setTagline(settings.tagline);
    setLogoUrl(settings.logoUrl);
    setLogoPublicId(settings.logoPublicId ?? '');
    setCompanyAddress(settings.companyAddress);
    setCompanyPhone(settings.companyPhone);
    setOwnerDisplayName(settings.ownerDisplayName);
    setOwnerEmail(settings.ownerEmail);
    setEmpPrefix(settings.employeeIdPrefix);
    setEmpPadding(String(settings.employeeIdPadding));
    setDefaultCheckIn(settings.defaultCheckIn);
    setDefaultCheckOut(settings.defaultCheckOut);
    setDefaultPaymentMethod(settings.defaultPaymentMethod);
  }, [settings]);

  // Password change preview
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMessage, setPwMessage] = useState<{
    type: 'error' | 'info';
    text: string;
  } | null>(null);
  const [updatingPw, setUpdatingPw] = useState(false);
  const [backupFileNote, setBackupFileNote] = useState<string | null>(null);
  const [pendingRestoreBackup, setPendingRestoreBackup] = useState<unknown>(null);
  const [restoring, setRestoring] = useState(false);

  const nextIdPreview = generateNextEmployeeCode(
    employees,
    empPrefix || 'EMP',
    Number(empPadding) || 4,
  );

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (
      !['image/jpeg', 'image/png'].includes(file.type) &&
      !/\.(jpe?g|png)$/i.test(file.name)
    ) {
      setLogoError('Upload a JPG, JPEG, or PNG image file.');
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError('Logo image must be under 2 MB.');
      e.target.value = '';
      return;
    }
    setLogoError(null);
    setUploadingLogo(true);
    try {
      const uploaded = await backendService.uploads.uploadImage(file, 'branding');
      setLogoUrl(uploaded.url);
      setLogoPublicId(uploaded.publicId);
      // Persist immediately to MongoDB Settings document & global app state
      await updateSettings({
        logoUrl: uploaded.url,
        logoPublicId: uploaded.publicId,
      });
    } catch (err) {
      setLogoError(
        err instanceof ApiError
          ? err.message
          : 'Could not upload logo to Cloudinary.',
      );
      e.target.value = '';
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleResetLogo = async () => {
    if (uploadingLogo) return;
    setLogoError(null);
    setUploadingLogo(true);
    try {
      await updateSettings({
        logoUrl: appConfig.logoPath,
        logoPublicId: null,
      });
      setLogoUrl(appConfig.logoPath);
      setLogoPublicId('');
      if (logoInputRef.current) logoInputRef.current.value = '';
    } catch (err) {
      setLogoError(
        err instanceof ApiError ? err.message : 'Could not remove custom logo.',
      );
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingSettings || uploadingLogo) return;
    const safePadding = Math.min(8, Math.max(2, Number(empPadding) || 4));
    setSavingSettings(true);
    setSettingsError(null);
    try {
      await updateSettings({
        appDisplayName: companyName.trim() || appConfig.appName,
        tagline: tagline.trim() || appConfig.tagline,
        companyAddress: companyAddress.trim() || appConfig.companyAddress,
        companyPhone: companyPhone.trim() || appConfig.companyPhone,
        ownerDisplayName: ownerDisplayName.trim() || appConfig.ownerDisplayName,
        ownerEmail: ownerEmail.trim() || appConfig.ownerEmailPlaceholder,
        employeeIdPrefix: (empPrefix.trim() || 'EMP').toUpperCase(),
        employeeIdPadding: safePadding,
        defaultCheckIn,
        defaultCheckOut,
        defaultPaymentMethod,
      });
    } catch (err) {
      setSettingsError(
        err instanceof Error ? err.message : 'Failed to save settings.',
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (updatingPw) return;
    if (!currentPw || !newPw || !confirmPw) {
      setPwMessage({ type: 'error', text: 'Please fill in all password fields.' });
      return;
    }
    if (newPw.length < 8) {
      setPwMessage({
        type: 'error',
        text: 'New password must be at least 8 characters.',
      });
      return;
    }
    if (newPw !== confirmPw) {
      setPwMessage({
        type: 'error',
        text: 'New password and confirmation do not match.',
      });
      return;
    }
    setUpdatingPw(true);
    setPwMessage(null);
    try {
      const msg = await changePassword(currentPw, newPw);
      setPwMessage({ type: 'info', text: msg });
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
    } catch (err) {
      setPwMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update password.',
      });
    } finally {
      setUpdatingPw(false);
    }
  };

  const handleExportBackup = async () => {
    try {
      const json = await exportBackupSnapshot();
      const dateStamp = new Date().toISOString().slice(0, 10);
      triggerTextDownload(
        `wellbeing-backup-${dateStamp}.json`,
        json,
        'application/json',
      );
      showToast('Exported database backup JSON');
    } catch (err) {
      setBackupFileNote(
        err instanceof Error ? err.message : 'Failed to export backup.',
      );
    }
  };

  const handleValidateBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed?.schemaVersion !== 1 || !parsed?.data || !Array.isArray(parsed.data.employees)) {
          setPendingRestoreBackup(null);
          setBackupFileNote('Invalid backup file format (expected schemaVersion 1).');
          return;
        }
        setPendingRestoreBackup(parsed);
        setBackupFileNote(
          `Valid backup (${parsed.data.employees.length} employees, ${parsed.data.clients?.length ?? 0} clients). Click "Confirm Restore" below to restore.`,
        );
      } catch {
        setPendingRestoreBackup(null);
        setBackupFileNote('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestoreBackup || restoring) return;
    setRestoring(true);
    try {
      const counts = await restoreBackupSnapshot(pendingRestoreBackup);
      setPendingRestoreBackup(null);
      setBackupFileNote(
        `Restored ${counts.employees ?? 0} employees and ${counts.clients ?? 0} clients.`,
      );
    } catch (err) {
      setBackupFileNote(
        err instanceof Error ? err.message : 'Backup restore failed.',
      );
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
          Settings
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Company branding, contact details, ID format, currency, and admin
          settings.
        </p>
      </div>

      {settingsError && (
        <p
          role="alert"
          className="rounded-[12px] bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger-text"
        >
          {settingsError}
        </p>
      )}

      <form onSubmit={handleSaveSettings} className="space-y-5">
        {/* Company Profile & Logo */}
        <section className="space-y-5 rounded-[16px] border border-border bg-white p-5 lg:p-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-lavender text-brand">
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">
                Company profile &amp; logo
              </h2>
              <p className="text-xs text-ink-secondary">
                Displayed across the sidebar, login page, and A4 payslips.
              </p>
            </div>
          </div>

          {/* Official Logo Upload / Reset */}
          <div className="flex flex-col gap-4 rounded-[14px] border border-border bg-surface-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <AppLogo src={logoUrl} alt={companyName} size="xl" />
              <div>
                <p className="text-sm font-bold text-ink">Company logo</p>
                <p className="text-xs text-ink-muted">
                  Official logo stored at{' '}
                  <code className="rounded bg-lavender px-1 py-0.5 font-mono text-[11px] text-brand">
                    {appConfig.logoPath}
                  </code>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                ref={logoInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={handleLogoUpload}
                className="sr-only"
              />
              <Button
                variant="lavender"
                size="sm"
                disabled={uploadingLogo}
                onClick={() => logoInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingLogo ? 'Saving...' : 'Upload logo'}</span>
              </Button>
              {(logoUrl !== appConfig.logoPath || Boolean(logoPublicId)) && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={uploadingLogo}
                  onClick={() => {
                    void handleResetLogo();
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Remove custom logo</span>
                </Button>
              )}
            </div>
          </div>

          {logoError && (
            <p className="text-xs font-medium text-danger-text">{logoError}</p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Company name" htmlFor="set-company">
              <Input
                id="set-company"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </Field>
            <Field label="Tagline" htmlFor="set-tagline">
              <Input
                id="set-tagline"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
              />
            </Field>
            <Field label="Company phone number" htmlFor="set-phone">
              <Input
                id="set-phone"
                value={companyPhone}
                onChange={(e) => setCompanyPhone(e.target.value)}
              />
            </Field>
            <Field label="Currency" htmlFor="set-currency">
              <Input
                id="set-currency"
                value={`${settings.currencyCode} ${settings.currencySymbol} (Indian Rupee)`}
                disabled
              />
            </Field>
          </div>

          <Field label="Company address" htmlFor="set-address">
            <Textarea
              id="set-address"
              value={companyAddress}
              onChange={(e) => setCompanyAddress(e.target.value)}
            />
          </Field>
        </section>

        {/* Admin Settings & Employee ID Configuration */}
        <section className="space-y-5 rounded-[16px] border border-border bg-white p-5 lg:p-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-lavender text-brand">
              <Hash className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">
                Admin &amp; Employee ID configuration
              </h2>
              <p className="text-xs text-ink-secondary">
                Next auto-generated Employee ID preview:{' '}
                <strong className="text-brand tabular-nums">
                  {nextIdPreview}
                </strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Admin display name" htmlFor="set-owner">
              <Input
                id="set-owner"
                value={ownerDisplayName}
                onChange={(e) => setOwnerDisplayName(e.target.value)}
              />
            </Field>
            <Field label="Admin email" htmlFor="set-email">
              <Input
                id="set-email"
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
              />
            </Field>
            <Field label="Employee ID prefix" htmlFor="set-prefix">
              <Input
                id="set-prefix"
                value={empPrefix}
                onChange={(e) => setEmpPrefix(e.target.value.toUpperCase())}
                placeholder="EMP"
              />
            </Field>
            <Field label="ID zero-padding digits" htmlFor="set-padding">
              <Input
                id="set-padding"
                type="number"
                min={2}
                max={8}
                value={empPadding}
                onChange={(e) => setEmpPadding(e.target.value)}
              />
            </Field>
            <Field label="Default check-in" htmlFor="set-in">
              <Input
                id="set-in"
                type="time"
                value={defaultCheckIn}
                onChange={(e) => setDefaultCheckIn(e.target.value)}
              />
            </Field>
            <Field label="Default check-out" htmlFor="set-out">
              <Input
                id="set-out"
                type="time"
                value={defaultCheckOut}
                onChange={(e) => setDefaultCheckOut(e.target.value)}
              />
            </Field>
            <Field label="Default payment method" htmlFor="set-method">
              <Select
                id="set-method"
                value={defaultPaymentMethod}
                onChange={(e) =>
                  setDefaultPaymentMethod(e.target.value as PaymentMethod)
                }
              >
                <option value="bank_transfer">Bank transfer</option>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="cheque">Cheque</option>
              </Select>
            </Field>
          </div>

          <div className="flex justify-end border-t border-border pt-4">
            <Button
              type="submit"
              size="lg"
              disabled={savingSettings || uploadingLogo}
            >
              {savingSettings ? 'Saving...' : 'Save settings'}
            </Button>
          </div>
        </section>
      </form>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Password */}
        <form
          onSubmit={handlePasswordSubmit}
          className="space-y-4 rounded-[16px] border border-border bg-white p-5"
        >
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-lavender text-brand">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">Admin password</h2>
              <p className="text-xs text-ink-secondary">
                Single administrator account security
              </p>
            </div>
          </div>

          {pwMessage && (
            <div
              className={`rounded-[12px] px-3.5 py-2.5 text-sm font-medium ${
                pwMessage.type === 'error'
                  ? 'bg-danger-bg text-danger-text'
                  : 'bg-lavender text-ink'
              }`}
            >
              {pwMessage.text}
            </div>
          )}

          <Field label="Current password" htmlFor="pw-current">
            <Input
              id="pw-current"
              type="password"
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
            />
          </Field>
          <Field label="New password" htmlFor="pw-new">
            <Input
              id="pw-new"
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
            />
          </Field>
          <Field label="Confirm new password" htmlFor="pw-confirm">
            <Input
              id="pw-confirm"
              type="password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
            />
          </Field>

          <Button
            type="submit"
            variant="lavender"
            fullWidth
            disabled={updatingPw}
          >
            {updatingPw ? 'Updating...' : 'Update password'}
          </Button>
        </form>

        {/* Backup Snapshot */}
        <section className="space-y-4 rounded-[16px] border border-border bg-white p-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-lavender text-brand">
              <DatabaseBackup className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">Database backup &amp; restore</h2>
              <p className="text-xs text-ink-secondary">
                Export MongoDB snapshot or restore from a JSON backup
              </p>
            </div>
          </div>

          <p className="text-sm text-ink-secondary">
            Exports all employees, clients, assignments, attendance, advances,
            payroll, salary payments, counters, and settings.
          </p>

          <div className="space-y-2.5">
            <Button onClick={handleExportBackup} fullWidth>
              <Download className="h-4 w-4" />
              <span>Export database backup (.json)</span>
            </Button>

            <label className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-border bg-white text-sm font-semibold text-brand transition-colors hover:border-border-strong hover:bg-surface-subtle">
              <Upload className="h-4 w-4" />
              <span>Select backup file (.json)</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleValidateBackupFile}
                className="sr-only"
              />
            </label>

            {pendingRestoreBackup !== null && (
              <Button
                variant="danger"
                fullWidth
                disabled={restoring}
                onClick={handleConfirmRestore}
              >
                {restoring ? 'Restoring...' : 'Confirm Restore (Overwrites Current Data)'}
              </Button>
            )}
          </div>

          {backupFileNote && (
            <p className="rounded-[12px] bg-lavender-muted px-3.5 py-2.5 text-xs font-medium text-ink">
              {backupFileNote}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
