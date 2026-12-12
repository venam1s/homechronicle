import { useState, useRef, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { fetchJson, API_BASE } from '../lib/api.js';
import PasswordStrengthMeter from './PasswordStrengthMeter.jsx';
import SettingsGroup from './settings/SettingsGroup.jsx';
import SettingsRow from './settings/SettingsRow.jsx';
import { PRIMARY_BUTTON_CLASS, TEXT_FIELD_CLASS, TEXT_FIELD_WRAP } from './settings/fieldStyles.js';

// One password input with its show/hide button, sized for a row's control slot.
function PasswordField({ id, label, toggleName, value, onChange, shown, onToggle, autoComplete }) {
  return (
    <div className={`relative ${TEXT_FIELD_WRAP}`}>
      <input
        id={id}
        aria-label={label}
        type={shown ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className={`${TEXT_FIELD_CLASS} pr-10`}
        placeholder="••••••••"
        autoComplete={autoComplete}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={shown ? `Hide ${toggleName}` : `Show ${toggleName}`}
        className="absolute inset-y-0 right-0 flex items-center px-3 text-hc-muted hover:text-hc-fg"
      >
        {shown ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

function mapErrorMessage(err) {
  const msg = err?.message ?? '';
  if (/incorrect/i.test(msg) || /wrong.*current/i.test(msg)) {
    return 'Current password is incorrect.';
  }
  if (/at least 10/i.test(msg) || /too short/i.test(msg)) {
    return 'Password must be at least 10 characters.';
  }
  if (/too common/i.test(msg) || /blocklist/i.test(msg)) {
    return 'That password is too common. Choose a less predictable passphrase.';
  }
  return 'Something went wrong. Check your connection and try again.';
}

/**
 * Change-own-password section for logged-in users (admin or member).
 * PWD-01 / D-07: available to every authenticated user — no role guard.
 */
export default function ChangePasswordSection() {
  const [current, setCurrent] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [mismatchError, setMismatchError] = useState('');
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState(false);

  const successTimerRef = useRef(null);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, []);

  const mutation = useMutation({
    mutationFn: ({ currentPassword, newPw }) =>
      fetchJson(`${API_BASE}/auth/password`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword: newPw }),
      }),
    onSuccess: () => {
      setServerError('');
      setMismatchError('');
      setSuccess(true);
      // Reset form after ~3 seconds (UI-SPEC § ChangePasswordSection)
      successTimerRef.current = setTimeout(() => {
        setSuccess(false);
        setCurrent('');
        setNewPassword('');
        setConfirm('');
        setShowCurrent(false);
        setShowNew(false);
        setShowConfirm(false);
      }, 3000);
    },
    onError: (err) => {
      setServerError(mapErrorMessage(err));
    },
  });

  function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    setMismatchError('');

    if (newPassword !== confirm) {
      setMismatchError("Passwords don't match.");
      return;
    }

    mutation.mutate({ currentPassword: current, newPw: newPassword });
  }

  if (success) {
    return (
      <SettingsGroup title="Change password">
        <div className="px-4 py-3">
          <div className="flex items-start gap-3 p-3 bg-hc-success-bg border border-hc-success-border rounded-lg">
            <CheckCircle2 size={16} className="text-hc-success-text shrink-0 mt-0.5" />
            <p className="text-xs text-hc-success-text">Password updated successfully.</p>
          </div>
        </div>
      </SettingsGroup>
    );
  }

  const error = mismatchError || serverError;

  return (
    <SettingsGroup title="Change password">
      <form onSubmit={handleSubmit} className="divide-y divide-hc-panel-border">
        <SettingsRow
          label={<label htmlFor="current-password">Current password</label>}
          control={(
            <PasswordField
              id="current-password"
              label="Current password"
              toggleName="current password"
              value={current}
              onChange={setCurrent}
              shown={showCurrent}
              onToggle={() => setShowCurrent((v) => !v)}
              autoComplete="current-password"
            />
          )}
        />
        <SettingsRow
          label={<label htmlFor="new-password">New password</label>}
          control={(
            <PasswordField
              id="new-password"
              label="New password"
              toggleName="new password"
              value={newPassword}
              onChange={setNewPassword}
              shown={showNew}
              onToggle={() => setShowNew((v) => !v)}
              autoComplete="new-password"
            />
          )}
        >
          <PasswordStrengthMeter password={newPassword} />
        </SettingsRow>
        <SettingsRow
          label={<label htmlFor="confirm-password">Confirm new password</label>}
          control={(
            <PasswordField
              id="confirm-password"
              label="Confirm new password"
              toggleName="confirm password"
              value={confirm}
              onChange={setConfirm}
              shown={showConfirm}
              onToggle={() => setShowConfirm((v) => !v)}
              autoComplete="new-password"
            />
          )}
        />

        <div className="px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          {error && (
            <p role="alert" className="text-xs text-hc-danger-text sm:flex-1">{error}</p>
          )}
          <button
            type="submit"
            disabled={mutation.isPending}
            className={`${PRIMARY_BUTTON_CLASS} inline-flex items-center justify-center self-start sm:self-auto`}
          >
            {mutation.isPending
              ? <Loader2 size={16} className="animate-spin" />
              : 'Update password'}
          </button>
        </div>
      </form>
    </SettingsGroup>
  );
}
