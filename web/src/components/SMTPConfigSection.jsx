import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Eye, EyeOff, Loader2, Send } from 'lucide-react';
import { fetchJson, API_BASE } from '../lib/api.js';
import { useToast } from './Toast.jsx';
import SettingsGroup from './settings/SettingsGroup.jsx';
import SettingsRow from './settings/SettingsRow.jsx';
import Toggle from './settings/Toggle.jsx';
import {
  GROUP_NOTE_CLASS,
  INPUT_CLASS,
  LINK_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  TEXT_FIELD_CLASS,
  TEXT_FIELD_WRAP,
} from './settings/fieldStyles.js';

// Shown in a row's control slot when the value comes from the environment (D-02).
function EnvNote() {
  return <span className="text-xs text-hc-muted italic">Set via environment variable</span>;
}

/**
 * Admin-only SMTP configuration section.
 * EMAIL-04: password is never seeded from the GET response (server omits it).
 * D-01: saving a blank password preserves the existing secret — the key is omitted.
 * D-02: fields set via environment variable show a notice and are not editable.
 * D-03: Send test email button — disabled when SMTP is unconfigured.
 */
export default function SMTPConfigSection() {
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['setup', 'smtp'],
    queryFn: () => fetchJson(`${API_BASE}/setup/smtp`),
  });

  // Form state — seeded from GET response EXCEPT password (EMAIL-04)
  const [host, setHost] = useState('');
  const [port, setPort] = useState('');
  const [user, setUser] = useState('');
  const [from, setFrom] = useState('');
  const [secure, setSecure] = useState(false);

  // Password masking state (D-01)
  const [changingPassword, setChangingPassword] = useState(false);
  const [password, setPassword] = useState(''); // NEVER seeded from GET
  const [showPassword, setShowPassword] = useState(false);

  const [testEmailError, setTestEmailError] = useState('');

  // Seed form from GET response when data arrives (fields only — no password)
  useEffect(() => {
    if (data) {
      setHost(data.host ?? '');
      setPort(data.port != null ? String(data.port) : '');
      setUser(data.user ?? '');
      setFrom(data.from ?? '');
      setSecure(Boolean(data.secure));
    }
  }, [data]);

  const isConfigured = Boolean(data?.host && data?.passwordConfigured);
  const envFields = data?.envFields ?? [];

  const saveMutation = useMutation({
    mutationFn: (body) =>
      fetchJson(`${API_BASE}/setup/smtp`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    onSuccess: (data) => {
      // L-3: the save itself succeeded, but the backend reports truthfully when
      // its post-save verify() failed and left email disabled — show a warning
      // instead of the success toast in that case.
      if (data?.emailEnabled === false) {
        addToast(data.warning ?? 'Settings saved, but the SMTP connection test failed — email is disabled.', 'error');
      } else {
        addToast('SMTP settings saved.', 'success');
      }
      // After save, return to masked state; clear the password field
      setChangingPassword(false);
      setPassword('');
      setShowPassword(false);
      // Refetch so isConfigured / passwordConfigured reflect the just-saved
      // config — otherwise the "Send test email" button stays disabled and the
      // "not configured" banner persists until a full page reload.
      queryClient.invalidateQueries({ queryKey: ['setup', 'smtp'] });
      // The Alerts page asks whether email rules can be created; that answer
      // has just changed.
      queryClient.invalidateQueries({ queryKey: ['alerts', 'email-status'] });
    },
    onError: () => {
      addToast('Could not save SMTP settings. Try again.', 'error');
    },
  });

  const testMutation = useMutation({
    mutationFn: () =>
      fetchJson(`${API_BASE}/setup/smtp/test`, { method: 'POST' }),
    onSuccess: () => {
      setTestEmailError('');
      addToast(`Test email sent.`, 'success');
    },
    onError: (err) => {
      setTestEmailError(`Test email failed: ${err.message}. Check your SMTP settings.`);
    },
  });

  function handleSubmit(e) {
    e.preventDefault();

    const body = {
      host,
      port: port ? Number(port) : undefined,
      user,
      from,
      secure,
    };

    // Include the password whenever the editable field is shown and the user
    // typed one: first-time setup (passwordConfigured === false) OR an explicit
    // Change of an existing secret. Without the first-time case the typed password
    // is silently dropped and SMTP never gets a password (passwordConfigured stays
    // false → "Email is not configured"). D-01: a blank password is never sent, so
    // it never clears the stored secret.
    if ((changingPassword || !data?.passwordConfigured) && password) {
      body.password = password;
    }

    saveMutation.mutate(body);
  }

  if (isLoading) {
    return (
      <SettingsGroup title="Email (SMTP)">
        <p className={`${GROUP_NOTE_CLASS} flex items-center gap-2`}>
          <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          Loading…
        </p>
      </SettingsGroup>
    );
  }

  const fromEnv = (field) => envFields.includes(field);

  return (
    <SettingsGroup title="Email (SMTP)">
      {/* SMTP not configured notice */}
      {!isConfigured && (
        <div className="px-4 py-3">
          <div className="flex items-start gap-2 p-3 bg-hc-warning-bg border border-hc-warning-border rounded-lg">
            <AlertCircle size={16} className="text-hc-warning-text shrink-0 mt-0.5" />
            <p className="text-xs text-hc-warning-text">
              SMTP is not configured. Invites will only be available as copyable links.
              Password reset by email will not work until SMTP is set up.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="divide-y divide-hc-panel-border">
        <SettingsRow
          label="Host"
          control={fromEnv('host') ? <EnvNote /> : (
            <div className={TEXT_FIELD_WRAP}>
              <input
                type="text"
                aria-label="Host"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                className={TEXT_FIELD_CLASS}
                placeholder="smtp.example.com"
                autoComplete="off"
              />
            </div>
          )}
        />
        <SettingsRow
          label="Port"
          description="587 for STARTTLS, 465 for implicit TLS."
          control={fromEnv('port') ? <EnvNote /> : (
            <input
              type="number"
              aria-label="Port"
              value={port}
              onChange={(e) => setPort(e.target.value)}
              className={INPUT_CLASS}
              placeholder="587"
            />
          )}
        />
        <SettingsRow
          label="From"
          description="The address invites, password resets and alert emails are sent from."
          control={fromEnv('from') ? <EnvNote /> : (
            <div className={TEXT_FIELD_WRAP}>
              <input
                type="email"
                aria-label="From"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className={TEXT_FIELD_CLASS}
                placeholder="noreply@example.com"
              />
            </div>
          )}
        />
        <SettingsRow
          label="Username"
          control={fromEnv('user') ? <EnvNote /> : (
            <div className={TEXT_FIELD_WRAP}>
              <input
                type="text"
                aria-label="Username"
                value={user}
                onChange={(e) => setUser(e.target.value)}
                className={TEXT_FIELD_CLASS}
                autoComplete="off"
              />
            </div>
          )}
        />
        {/* Password — masked field (D-01, EMAIL-04) */}
        <SettingsRow
          label="Password"
          control={fromEnv('password') ? <EnvNote /> : data?.passwordConfigured && !changingPassword ? (
            <div className="flex items-center gap-3">
              <span className="text-xs text-hc-muted font-mono">•••• configured</span>
              <button
                type="button"
                onClick={() => setChangingPassword(true)}
                className={LINK_CLASS}
              >
                Change
              </button>
            </div>
          ) : (
            <div className={`relative ${TEXT_FIELD_WRAP}`}>
              <input
                id="smtp-password"
                aria-label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${TEXT_FIELD_CLASS} pr-10`}
                placeholder="••••••••"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-hc-muted hover:text-hc-fg"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          )}
        />
        <SettingsRow
          label="Use TLS"
          description="Turn on only for port 465 (implicit TLS). Leave off for STARTTLS on 587."
          control={fromEnv('secure') ? <EnvNote /> : (
            <Toggle checked={secure} ariaLabel="Use TLS" onChange={setSecure} />
          )}
        />

        <div className="px-4 py-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Send test email button (D-03) */}
            <button
              type="button"
              disabled={!isConfigured || testMutation.isPending}
              onClick={() => {
                setTestEmailError('');
                testMutation.mutate();
              }}
              className={`${SECONDARY_BUTTON_CLASS} inline-flex items-center gap-2`}
            >
              {testMutation.isPending
                ? <Loader2 size={14} className="animate-spin" />
                : <Send size={14} />}
              Send test email
            </button>

            <button
              type="submit"
              disabled={saveMutation.isPending}
              className={`${PRIMARY_BUTTON_CLASS} inline-flex items-center justify-center`}
            >
              {saveMutation.isPending
                ? <Loader2 size={16} className="animate-spin" />
                : 'Save settings'}
            </button>
          </div>
          {testEmailError && (
            <p role="alert" className="text-xs text-hc-danger-text">{testEmailError}</p>
          )}
        </div>
      </form>
    </SettingsGroup>
  );
}
