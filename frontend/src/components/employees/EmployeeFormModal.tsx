import React, { useEffect, useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { appConfig } from '../../config/appConfig';
import { ApiError } from '../../services/apiClient';
import { backendService } from '../../services/backendService';
import type { Employee, EmployeeFormInput, EmployeeStatus } from '../../types';
import { todayIsoDate } from '../../utils/format';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Field, Input, Select, Textarea } from '../ui/Field';
import { Modal } from '../ui/Modal';

const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png'];
const ALLOWED_PHOTO_EXTENSIONS = /\.(jpe?g|png)$/i;
const MAX_PHOTO_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

interface EmployeeFormModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (input: EmployeeFormInput) => Promise<void> | void;
  employeeCode: string;
  initialEmployee?: Employee | null;
  defaultSalaryStartDay?: number;
}

type FormErrors = Partial<Record<keyof EmployeeFormInput, string>>;

export function EmployeeFormModal({
  open,
  onClose,
  onSave,
  employeeCode,
  initialEmployee,
  defaultSalaryStartDay = 1,
}: EmployeeFormModalProps) {
  const isEditing = Boolean(initialEmployee);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState('Operations');
  const [status, setStatus] = useState<EmployeeStatus>('active');
  const [joiningDate, setJoiningDate] = useState(todayIsoDate());
  const [salaryStartDay, setSalaryStartDay] = useState(String(defaultSalaryStartDay));
  const [monthlySalary, setMonthlySalary] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoPublicId, setPhotoPublicId] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [address, setAddress] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setPhotoError(null);
    setSubmitError(null);
    setSubmitting(false);
    setUploadingPhoto(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (initialEmployee) {
      setFullName(initialEmployee.fullName);
      setPhone(initialEmployee.phone);
      setRole(initialEmployee.role);
      setDepartment(initialEmployee.department);
      setStatus(initialEmployee.status);
      setJoiningDate(initialEmployee.joiningDate);
      setSalaryStartDay(String(initialEmployee.salaryStartDay));
      setMonthlySalary(String(initialEmployee.monthlySalary));
      setPhotoUrl(initialEmployee.photoUrl ?? '');
      setPhotoPublicId(initialEmployee.photoPublicId ?? '');
      setAddress(initialEmployee.address ?? '');
      setEmergencyContact(initialEmployee.emergencyContact ?? '');
      setNotes(initialEmployee.notes ?? '');
    } else {
      setFullName('');
      setPhone('');
      setRole('');
      setDepartment('Operations');
      setStatus('active');
      setJoiningDate(todayIsoDate());
      setSalaryStartDay(String(defaultSalaryStartDay));
      setMonthlySalary('');
      setPhotoUrl('');
      setPhotoPublicId('');
      setAddress('');
      setEmergencyContact('');
      setNotes('');
    }
  }, [defaultSalaryStartDay, initialEmployee, open]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validType =
      ALLOWED_PHOTO_TYPES.includes(file.type) ||
      ALLOWED_PHOTO_EXTENSIONS.test(file.name);
    if (!validType) {
      setPhotoError('Unsupported file format. Please upload a JPG, JPEG, or PNG image.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_PHOTO_SIZE_BYTES) {
      setPhotoError('Photo is too large. Maximum allowed size is 2 MB.');
      e.target.value = '';
      return;
    }

    setPhotoError(null);
    setUploadingPhoto(true);
    try {
      const uploaded = await backendService.uploads.uploadImage(file, 'employees');
      setPhotoUrl(uploaded.url);
      setPhotoPublicId(uploaded.publicId);
    } catch (err) {
      setPhotoError(
        err instanceof ApiError
          ? err.message
          : 'Could not upload photo to Cloudinary.',
      );
      e.target.value = '';
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoUrl('');
    setPhotoPublicId('');
    setPhotoError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!fullName.trim()) {
      next.fullName = 'Full name is required.';
    } else if (fullName.trim().length < 2) {
      next.fullName = 'Full name must be at least 2 characters.';
    }

    const digits = phone.replace(/\D/g, '');
    if (!phone.trim()) {
      next.phone = 'Phone number is required.';
    } else if (digits.length < 10) {
      next.phone = 'Enter a valid phone number (at least 10 digits).';
    }

    if (!role.trim()) {
      next.role = 'Role / designation is required.';
    }

    if (!joiningDate) {
      next.joiningDate = 'Joining date is required.';
    }

    const salaryNum = Number(monthlySalary);
    if (!monthlySalary.trim() || !Number.isFinite(salaryNum) || salaryNum <= 0) {
      next.monthlySalary = 'Enter a valid positive monthly salary.';
    }

    const startDayNum = Number(salaryStartDay);
    if (
      !salaryStartDay.trim() ||
      !Number.isInteger(startDayNum) ||
      startDayNum < 1 ||
      startDayNum > 31
    ) {
      next.salaryStartDay = 'Salary start day must be between 1 and 31.';
    }

    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || uploadingPhoto) return;

    const validationErrors = validate();
    setErrors(validationErrors);
    setSubmitError(null);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSave({
        fullName: fullName.trim(),
        phone: phone.trim(),
        role: role.trim(),
        department: department.trim() || 'Operations',
        status,
        joiningDate,
        salaryStartDay: Number(salaryStartDay),
        monthlySalary: Math.round(Number(monthlySalary)),
        photoUrl: photoUrl || undefined,
        photoPublicId: photoPublicId || undefined,
        address: address.trim() || undefined,
        emergencyContact: emergencyContact.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof ApiError ? err.message : 'Failed to save employee.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit employee' : 'Add employee'}
      subtitle={
        isEditing
          ? `Updating record ${employeeCode}`
          : 'Auto-generated ID is assigned in EMP-0001 format.'
      }
      maxWidthClass="max-w-xl"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="employee-form"
            disabled={submitting || uploadingPhoto}
          >
            {submitting
              ? 'Saving...'
              : isEditing
                ? 'Save changes'
                : 'Add employee'}
          </Button>
        </div>
      }
    >
      <form id="employee-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {submitError && (
          <p
            role="alert"
            className="rounded-[12px] bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger-text"
          >
            {submitError}
          </p>
        )}

        {/* Auto-generated Employee ID preview */}
        <div className="flex items-center justify-between rounded-[12px] border border-brand/20 bg-lavender px-4 py-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
              {isEditing ? 'Employee ID' : 'Auto-generated Employee ID'}
            </p>
            <p className="mt-0.5 text-lg font-extrabold tracking-tight text-ink tabular-nums">
              {employeeCode}
            </p>
          </div>
          <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-brand">
            Automatic
          </span>
        </div>

        {/* Employee profile photo upload */}
        <div className="space-y-2 rounded-[14px] border border-border bg-surface-subtle p-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <Avatar
                name={fullName || 'Employee'}
                src={photoUrl || undefined}
                status={status}
                size="lg"
              />
              <div>
                <p className="text-sm font-semibold text-ink">Profile photo</p>
                <p className="text-xs text-ink-muted">
                  JPG, JPEG or PNG · Max 2 MB (optional)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                id="emp-photo"
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={handlePhotoChange}
                className="sr-only"
              />
              <Button
                variant="lavender"
                size="sm"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>
                  {uploadingPhoto
                    ? 'Uploading...'
                    : photoUrl
                      ? 'Change photo'
                      : 'Upload photo'}
                </span>
              </Button>
              {photoUrl && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={handleRemovePhoto}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </Button>
              )}
            </div>
          </div>

          {photoError && (
            <p className="text-xs font-medium text-danger-text" role="alert">
              {photoError}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Full name"
            htmlFor="emp-name"
            required
            error={errors.fullName}
          >
            <Input
              id="emp-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Full name"
            />
          </Field>

          <Field
            label="Phone number"
            htmlFor="emp-phone"
            required
            error={errors.phone}
          >
            <Input
              id="emp-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 90000 00000"
            />
          </Field>

          <Field
            label="Role / designation"
            htmlFor="emp-role"
            required
            error={errors.role}
          >
            <Input
              id="emp-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g., Staff Associate"
            />
          </Field>

          <Field label="Department" htmlFor="emp-dept">
            <Select
              id="emp-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              <option value="Operations">Operations</option>
              <option value="Administration">Administration</option>
              <option value="Support">Support</option>
              <option value="General">General</option>
            </Select>
          </Field>

          <Field label="Employment status" htmlFor="emp-status">
            <Select
              id="emp-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as EmployeeStatus)}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="left">Left</option>
            </Select>
          </Field>

          <Field
            label="Joining date"
            htmlFor="emp-joining"
            required
            error={errors.joiningDate}
          >
            <Input
              id="emp-joining"
              type="date"
              value={joiningDate}
              onChange={(e) => setJoiningDate(e.target.value)}
            />
          </Field>

          <Field
            label={`Monthly salary (${appConfig.currencySymbol})`}
            htmlFor="emp-salary"
            required
            error={errors.monthlySalary}
          >
            <Input
              id="emp-salary"
              type="number"
              min={1}
              step={100}
              value={monthlySalary}
              onChange={(e) => setMonthlySalary(e.target.value)}
              placeholder="e.g., 16000"
            />
          </Field>

          <Field
            label="Salary start day (1–31)"
            htmlFor="emp-start-day"
            required
            error={errors.salaryStartDay}
            hint="Shorter months use their last valid day."
          >
            <Input
              id="emp-start-day"
              type="number"
              min={1}
              max={31}
              value={salaryStartDay}
              onChange={(e) => setSalaryStartDay(e.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Emergency contact" htmlFor="emp-emergency">
            <Input
              id="emp-emergency"
              type="tel"
              value={emergencyContact}
              onChange={(e) => setEmergencyContact(e.target.value)}
              placeholder="+91 90000 00000"
            />
          </Field>

          <Field label="Address" htmlFor="emp-address">
            <Input
              id="emp-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Optional address"
            />
          </Field>
        </div>

        <Field label="Notes" htmlFor="emp-notes">
          <Textarea
            id="emp-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional owner notes about this employee"
          />
        </Field>
      </form>
    </Modal>
  );
}
