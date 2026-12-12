import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Monitor } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { useSessions, useRevokeSession } from '../hooks/useAuth.js';
import { useToast } from './Toast.jsx';
import SettingsGroup from './settings/SettingsGroup.jsx';
import SettingsRow from './settings/SettingsRow.jsx';
import { DANGER_BUTTON_CLASS, GROUP_NOTE_CLASS, SECONDARY_BUTTON_CLASS } from './settings/fieldStyles.js';

// Abbreviate a raw user_agent into a short "Browser on OS" label (SEC-05 / D-02).
// Rendered as text (React-escaped) — never via dangerouslySetInnerHTML (T-23-XSS).
function deviceLabel(ua) {
  if (!ua) return 'Unknown device';
  let browser = 'Browser';
  if (/Edg\//.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/.test(ua)) browser = 'Opera';
  else if (/Chrome\//.test(ua)) browser = 'Chrome';
  else if (/Firefox\//.test(ua)) browser = 'Firefox';
  else if (/Safari\//.test(ua)) browser = 'Safari';

  let os = '';
  if (/Windows/.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/.test(ua)) os = 'macOS';
  else if (/Android/.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS';
  else if (/Linux/.test(ua)) os = 'Linux';

  return os ? `${browser} on ${os}` : browser;
}

function fmtDate(ts) {
  if (!ts) return '—';
  try {
    return format(new Date(ts), 'PP p');
  } catch {
    return '—';
  }
}

function fmtRelative(ts) {
  if (!ts) return '—';
  try {
    return formatDistanceToNow(new Date(ts), { addSuffix: true });
  } catch {
    return '—';
  }
}

/**
 * Active Sessions panel (SEC-05) — Settings → Account.
 * Lists the caller's own sessions, marks the current one "This device" (no revoke),
 * allows per-row revoke (scoped pending) and a bulk "Log out other devices" action
 * that iterates the existing CSRF-protected DELETE over non-current sessions (D-03).
 */
export default function ActiveSessionsPanel() {
  const { data, isLoading, isError } = useSessions();
  const revoke = useRevokeSession();
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const [pendingSessionId, setPendingSessionId] = useState(null);
  const [bulkPending, setBulkPending] = useState(false);

  const sessions = data?.sessions ?? [];
  const others = sessions.filter((s) => !s.current);

  function handleRevoke(id) {
    setPendingSessionId(id);
    revoke.mutate(id, {
      onError: () => addToast('Could not revoke that session.', 'error'),
      onSettled: () => setPendingSessionId((cur) => (cur === id ? null : cur)),
    });
  }

  async function handleBulkRevoke() {
    setBulkPending(true);
    try {
      // allSettled (not all): one failed revoke must not abandon the rest, and a
      // partial silent failure on a "log out other devices" action is a trust gap.
      const results = await Promise.allSettled(others.map((s) => revoke.mutateAsync(s.id)));
      const failed = results.filter((r) => r.status === 'rejected').length;
      if (failed > 0) {
        addToast(
          `Could not log out ${failed} of ${others.length} other device${others.length === 1 ? '' : 's'}.`,
          'error',
        );
      }
    } finally {
      // Always refetch so the list reflects reality even if every revoke failed —
      // the per-mutation onSuccess only invalidates for the ones that succeeded.
      queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
      setBulkPending(false);
    }
  }

  return (
    <SettingsGroup title="Active Sessions">
      {isLoading && <p className={GROUP_NOTE_CLASS}>Loading sessions…</p>}
      {isError && <p className="px-4 py-3 text-xs text-hc-danger-text">Could not load sessions.</p>}
      {!isLoading && !isError && sessions.length === 0 && (
        <p className={GROUP_NOTE_CLASS}>No active sessions.</p>
      )}

      {sessions.map((s) => {
        const label = deviceLabel(s.user_agent);
        const rowPending = pendingSessionId === s.id;
        return (
          <SettingsRow
            key={s.id}
            label={(
              <span className="flex flex-wrap items-center gap-2">
                <Monitor size={14} className="text-hc-muted shrink-0" aria-hidden="true" />
                <span>{label}</span>
                {s.current && (
                  <span className="px-2 py-0.5 rounded-full bg-hc-panel-mid text-xs font-normal text-hc-fg-strong border border-hc-panel-border">
                    This device
                  </span>
                )}
              </span>
            )}
            description={(
              <>
                <span className="block">IP: {s.ip_address || '—'}</span>
                <span className="block">
                  Signed in {fmtDate(s.created_at)} · Last active {fmtRelative(s.last_seen_at)} · Expires {fmtDate(s.expires_at)}
                </span>
              </>
            )}
            control={!s.current && (
              <button
                type="button"
                onClick={() => handleRevoke(s.id)}
                disabled={rowPending || bulkPending}
                aria-label={`Revoke ${label} session`}
                className={`${DANGER_BUTTON_CLASS} inline-flex items-center gap-2`}
              >
                {rowPending ? <Loader2 size={14} className="animate-spin" /> : null}
                Revoke
              </button>
            )}
          />
        );
      })}

      {sessions.length > 0 && (
        <SettingsRow
          label="Other devices"
          description="Sign out everywhere except this device."
          control={(
            <button
              type="button"
              onClick={handleBulkRevoke}
              disabled={others.length === 0 || bulkPending}
              className={`${SECONDARY_BUTTON_CLASS} inline-flex items-center gap-2`}
            >
              {bulkPending ? <Loader2 size={14} className="animate-spin" /> : null}
              Log out other devices
            </button>
          )}
        />
      )}
    </SettingsGroup>
  );
}
