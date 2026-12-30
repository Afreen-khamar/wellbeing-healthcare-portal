import React, { useEffect, useState } from 'react';
import type { Client, ClientFormInput } from '../../types';
import { todayIsoDate } from '../../utils/format';
import { Button } from '../ui/Button';
import { Field, Input, Textarea } from '../ui/Field';
import { Modal } from '../ui/Modal';

interface ClientFormModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (input: ClientFormInput) => Promise<void> | void;
  clientCode: string;
  initialClient?: Client | null;
}

type FormErrors = Partial<Record<keyof ClientFormInput, string>>;

export function ClientFormModal({
  open,
  onClose,
  onSave,
  clientCode,
  initialClient,
}: ClientFormModalProps) {
  const isEditing = Boolean(initialClient);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [serviceRequired, setServiceRequired] = useState('');
  const [startDate, setStartDate] = useState(todayIsoDate());
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSubmitError(null);
    setSubmitting(false);
    if (initialClient) {
      setFullName(initialClient.fullName);
      setPhone(initialClient.phone);
      setAddress(initialClient.address);
      setServiceRequired(initialClient.serviceRequired);
      setStartDate(initialClient.startDate);
      setNotes(initialClient.notes ?? '');
    } else {
      setFullName('');
      setPhone('');
      setAddress('');
      setServiceRequired('');
      setStartDate(todayIsoDate());
      setNotes('');
    }
  }, [initialClient, open]);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!fullName.trim()) {
      next.fullName = 'Client name is required.';
    }
    const digits = phone.replace(/\D/g, '');
    if (!phone.trim() || digits.length < 10) {
      next.phone = 'Enter a valid phone number (at least 10 digits).';
    }
    if (!address.trim()) {
      next.address = 'Complete address is required.';
    }
    if (!serviceRequired.trim()) {
      next.serviceRequired = 'Service required is mandatory.';
    }
    if (!startDate) {
      next.startDate = 'Service start date is required.';
    }
    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    setSubmitError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSave({
        fullName: fullName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        serviceRequired: serviceRequired.trim(),
        startDate,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to save client.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit client' : 'Add client'}
      subtitle={
        isEditing
          ? `Updating ${clientCode}`
          : 'Auto-generated Client ID assigned automatically.'
      }
      maxWidthClass="max-w-xl"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="client-form" disabled={submitting}>
            {submitting
              ? 'Saving...'
              : isEditing
                ? 'Save changes'
                : 'Add client'}
          </Button>
        </div>
      }
    >
      <form id="client-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {submitError && (
          <p
            role="alert"
            className="rounded-[12px] bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger-text"
          >
            {submitError}
          </p>
        )}

        <div className="flex items-center justify-between rounded-[12px] border border-brand/20 bg-lavender px-4 py-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
              {isEditing ? 'Client ID' : 'Auto-generated Client ID'}
            </p>
            <p className="mt-0.5 text-lg font-extrabold tracking-tight text-ink tabular-nums">
              {clientCode}
            </p>
          </div>
          <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-brand">
            Automatic
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Client name"
            htmlFor="clt-name"
            required
            error={errors.fullName}
          >
            <Input
              id="clt-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full name"
            />
          </Field>

          <Field
            label="Phone number"
            htmlFor="clt-phone"
            required
            error={errors.phone}
          >
            <Input
              id="clt-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98000 00000"
            />
          </Field>
        </div>

        <Field
          label="Complete address"
          htmlFor="clt-address"
          required
          error={errors.address}
        >
          <Textarea
            id="clt-address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="House/Flat no., street, landmark, city, PIN"
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Service required"
            htmlFor="clt-service"
            required
            error={errors.serviceRequired}
          >
            <Input
              id="clt-service"
              value={serviceRequired}
              onChange={(e) => setServiceRequired(e.target.value)}
              placeholder="e.g., 24-Hour Elderly Care"
            />
          </Field>

          <Field
            label="Service start date"
            htmlFor="clt-start"
            required
            error={errors.startDate}
          >
            <Input
              id="clt-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </Field>
        </div>

        <Field label="Additional notes" htmlFor="clt-notes">
          <Textarea
            id="clt-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Care instructions, preferred shift timings, or remarks"
          />
        </Field>
      </form>
    </Modal>
  );
}
