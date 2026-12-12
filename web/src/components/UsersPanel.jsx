import { useState } from 'react';
import { MoreHorizontal, UserPlus } from 'lucide-react';
import {
  useUsers,
  useInvites,
  useSetUserRole,
  useDisableUser,
  useEnableUser,
  useRemoveUser,
  useRevokeInvite,
  useResendInvite,
} from '../hooks/useUsers.js';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from './Toast.jsx';
import InviteCreateModal from './InviteCreateModal.jsx';
import SettingsGroup from './settings/SettingsGroup.jsx';
import SettingsRow from './settings/SettingsRow.jsx';
import { BUTTON_BASE, FOCUS_RING, GROUP_NOTE_CLASS, SECONDARY_BUTTON_CLASS } from './settings/fieldStyles.js';

const BADGE_CLASS = 'inline-flex items-center px-2 py-0.5 rounded-full text-xs border';
const CONFIRM_DANGER_CLASS = `${BUTTON_BASE} bg-hc-danger-text text-hc-on-danger hover:opacity-90`;
const ROW_ACTION_CLASS = `text-xs transition-colors ${FOCUS_RING}`;
const ROW_CONTROLS_CLASS = 'flex flex-wrap items-center gap-2 sm:justify-end';

// -- Helpers --

function formatExpiry(expiresAt) {
  if (!expiresAt) return '';
  const msLeft = new Date(expiresAt) - Date.now();
  if (msLeft <= 0) return 'Expired';
  const hoursLeft = Math.ceil(msLeft / (1000 * 60 * 60));
  return `Expires in ${hoursLeft}h`;
}

function RoleBadge({ role }) {
  const isAdmin = role === 'admin';
  return (
    <span
      className={`${BADGE_CLASS} bg-hc-panel-mid border-hc-panel-border ${
        isAdmin ? 'text-hc-fg-strong font-semibold' : 'text-hc-muted-light font-normal'
      }`}
    >
      {isAdmin ? 'Admin' : 'Member'}
    </span>
  );
}

function StatusBadge({ status }) {
  const isActive = status === 'active';
  return (
    <span
      className={`${BADGE_CLASS} ${
        isActive
          ? 'bg-hc-success-bg text-hc-success-text border-hc-success-border'
          : 'bg-hc-danger-bg text-hc-danger-text border-hc-danger-border'
      }`}
    >
      {isActive ? 'Active' : 'Disabled'}
    </span>
  );
}

// A row's description while it asks for confirmation: the email stays, the
// question sits under it in body colour.
function ConfirmText({ email, children }) {
  return (
    <>
      {email && <span className="block truncate">{email}</span>}
      <span className="block mt-1 text-hc-fg">{children}</span>
    </>
  );
}

// -- UserRow --

function UserRow({ user, currentUser, isLastAdmin, onExpand, expanded }) {
  const { addToast } = useToast();
  const setRoleMutation = useSetUserRole();
  const disableMutation = useDisableUser();
  const enableMutation = useEnableUser();
  const removeMutation = useRemoveUser();

  const isSelf = user.id === currentUser?.id;
  const isAdmin = user.role === 'admin';
  const isCurrent = isSelf;

  // Guard conditions
  const disableGuardSelf = isSelf;
  const disableGuardLastAdmin = isAdmin && isLastAdmin;
  const removeGuardSelf = isSelf;
  const removeGuardLastAdmin = isAdmin && isLastAdmin;
  const roleChangeGuardLastAdmin = isAdmin && isLastAdmin;

  const [confirmAction, setConfirmAction] = useState(null); // 'disable' | 'remove'

  // Without a display name the label already is the email: don't print it twice.
  const emailLine = user.name ? user.email : null;
  const nameLabel = (
    <span className="flex flex-wrap items-center gap-2">
      <span className="truncate">{user.name || user.email}</span>
      {isCurrent && <span className="text-xs font-normal text-hc-muted">You</span>}
    </span>
  );

  function handleRoleChange() {
    const newRole = user.role === 'admin' ? 'member' : 'admin';
    setRoleMutation.mutate({ id: user.id, role: newRole });
    onExpand(null);
  }

  function handleEnable() {
    enableMutation.mutate(user.id);
    onExpand(null);
  }

  if (confirmAction === 'disable') {
    return (
      <SettingsRow
        label={nameLabel}
        description={(
          <ConfirmText email={emailLine}>
            Disable this user? They won&apos;t be able to sign in and their active sessions will end.
          </ConfirmText>
        )}
        control={(
          <div className={ROW_CONTROLS_CLASS}>
            <button
              type="button"
              onClick={() => { disableMutation.mutate(user.id); setConfirmAction(null); onExpand(null); }}
              disabled={disableMutation.isPending}
              className={CONFIRM_DANGER_CLASS}
            >
              Yes, disable
            </button>
            <button type="button" onClick={() => setConfirmAction(null)} className={SECONDARY_BUTTON_CLASS}>
              Keep user
            </button>
          </div>
        )}
      />
    );
  }

  if (confirmAction === 'remove') {
    return (
      <SettingsRow
        label={nameLabel}
        description={(
          <ConfirmText email={emailLine}>
            Permanently remove this user? This cannot be undone.
          </ConfirmText>
        )}
        control={(
          <div className={ROW_CONTROLS_CLASS}>
            <button
              type="button"
              onClick={() => { removeMutation.mutate(user.id); setConfirmAction(null); onExpand(null); }}
              disabled={removeMutation.isPending}
              className={CONFIRM_DANGER_CLASS}
            >
              Yes, remove
            </button>
            <button type="button" onClick={() => setConfirmAction(null)} className={SECONDARY_BUTTON_CLASS}>
              Keep user
            </button>
          </div>
        )}
      />
    );
  }

  return (
    <SettingsRow
      label={nameLabel}
      description={emailLine && <span className="block truncate">{emailLine}</span>}
      control={(
        <div className={ROW_CONTROLS_CLASS}>
          <RoleBadge role={user.role} />
          <StatusBadge status={user.status} />
          {!expanded ? (
            <button
              type="button"
              aria-label="User actions"
              onClick={() => onExpand(user.id)}
              className={`p-1 rounded text-hc-muted hover:text-hc-fg hover:bg-hc-panel-hover transition-colors ${FOCUS_RING}`}
            >
              <MoreHorizontal size={16} />
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              {/* Change role */}
              <button
                type="button"
                onClick={roleChangeGuardLastAdmin ? undefined : handleRoleChange}
                disabled={roleChangeGuardLastAdmin || setRoleMutation.isPending}
                title={roleChangeGuardLastAdmin ? 'Cannot demote the only admin. Promote another user first.' : undefined}
                className={`${ROW_ACTION_CLASS} text-hc-muted hover:text-hc-fg disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                {user.role === 'admin' ? 'Make member' : 'Make admin'}
              </button>

              {/* Disable / Enable */}
              {user.status === 'active' ? (
                <button
                  type="button"
                  onClick={() => setConfirmAction('disable')}
                  disabled={disableGuardSelf || disableGuardLastAdmin}
                  title={
                    disableGuardSelf
                      ? 'You cannot disable your own account.'
                      : disableGuardLastAdmin
                        ? 'Cannot disable the only admin. Promote another user first.'
                        : undefined
                  }
                  className={`${ROW_ACTION_CLASS} text-hc-warning-text hover:underline disabled:opacity-40 disabled:cursor-not-allowed disabled:no-underline`}
                >
                  Disable
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleEnable}
                  disabled={enableMutation.isPending}
                  className={`${ROW_ACTION_CLASS} text-hc-muted hover:text-hc-fg disabled:opacity-50`}
                >
                  Enable
                </button>
              )}

              {/* Remove */}
              <button
                type="button"
                onClick={() => setConfirmAction('remove')}
                disabled={removeGuardSelf || removeGuardLastAdmin}
                title={
                  removeGuardSelf
                    ? 'You cannot remove your own account.'
                    : removeGuardLastAdmin
                      ? 'Cannot remove the only admin. Promote another user first.'
                      : undefined
                }
                className={`${ROW_ACTION_CLASS} text-hc-danger-text hover:underline disabled:opacity-40 disabled:cursor-not-allowed disabled:no-underline`}
              >
                Remove
              </button>

              {/* Collapse */}
              <button
                type="button"
                aria-label="Close user actions"
                onClick={() => onExpand(null)}
                className={`${ROW_ACTION_CLASS} text-hc-muted hover:text-hc-fg`}
              >
                ✕
              </button>
            </div>
          )}
        </div>
      )}
    />
  );
}

// -- InviteRow --

function InviteRow({ invite }) {
  const { addToast } = useToast();
  const revokeMutation = useRevokeInvite();
  const resendMutation = useResendInvite();
  const [confirmRevoke, setConfirmRevoke] = useState(false);

  const expiryText = formatExpiry(invite.expiresAt || invite.expires_at);
  const isExpired = expiryText === 'Expired';

  function handleResend() {
    resendMutation.mutate(invite.id, {
      onSuccess: () => addToast(`Invite resent to ${invite.email}.`, 'success'),
    });
  }

  if (confirmRevoke) {
    return (
      <SettingsRow
        label={<span className="block truncate">{invite.email}</span>}
        description={<ConfirmText>Revoke this invite?</ConfirmText>}
        control={(
          <div className={ROW_CONTROLS_CLASS}>
            <button
              type="button"
              onClick={() => { revokeMutation.mutate(invite.id); setConfirmRevoke(false); }}
              disabled={revokeMutation.isPending}
              className={CONFIRM_DANGER_CLASS}
            >
              Yes, revoke
            </button>
            <button type="button" onClick={() => setConfirmRevoke(false)} className={SECONDARY_BUTTON_CLASS}>
              Keep invite
            </button>
          </div>
        )}
      />
    );
  }

  return (
    <SettingsRow
      label={<span className="block truncate">{invite.email}</span>}
      description={<span className={isExpired ? 'text-hc-warning-text' : undefined}>{expiryText}</span>}
      control={(
        <div className={ROW_CONTROLS_CLASS}>
          <RoleBadge role={invite.role} />
          <button
            type="button"
            onClick={handleResend}
            disabled={resendMutation.isPending}
            className={`${ROW_ACTION_CLASS} text-hc-muted hover:text-hc-fg disabled:opacity-50`}
          >
            Resend
          </button>
          <button
            type="button"
            onClick={() => setConfirmRevoke(true)}
            className={`${ROW_ACTION_CLASS} text-hc-danger-text hover:underline`}
          >
            Revoke
          </button>
        </div>
      )}
    />
  );
}

// -- UsersPanel --

export default function UsersPanel() {
  const { user: currentUser } = useAuth();
  const { data: users = [], isLoading: usersLoading } = useUsers();
  const { data: invites = [], isLoading: invitesLoading } = useInvites();
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [expandedUserId, setExpandedUserId] = useState(null);

  const activeAdminCount = users.filter(
    (u) => u.role === 'admin' && u.status === 'active'
  ).length;

  function handleExpand(userId) {
    setExpandedUserId(userId);
  }

  return (
    <div className="space-y-4">
      <SettingsGroup
        title="Users"
        actions={(
          <button
            type="button"
            onClick={() => setShowInviteModal(true)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-hc-accent-strong text-hc-on-accent hover:bg-hc-accent-stronger transition-colors ${FOCUS_RING}`}
          >
            <UserPlus size={14} aria-hidden="true" />
            Invite user
          </button>
        )}
      >
        {usersLoading ? (
          <p className={GROUP_NOTE_CLASS}>Loading…</p>
        ) : users.length === 0 ? (
          <p className={GROUP_NOTE_CLASS}>
            No other users yet. Use &apos;Invite user&apos; to add household members.
          </p>
        ) : (
          users.map((user) => {
            const isLastAdmin =
              user.role === 'admin' && user.status === 'active' && activeAdminCount <= 1;
            return (
              <UserRow
                key={user.id}
                user={user}
                currentUser={currentUser}
                isLastAdmin={isLastAdmin}
                expanded={expandedUserId === user.id}
                onExpand={handleExpand}
              />
            );
          })
        )}
      </SettingsGroup>

      <SettingsGroup title="Pending invites">
        {invitesLoading ? (
          <p className={GROUP_NOTE_CLASS}>Loading…</p>
        ) : invites.length === 0 ? (
          <p className={GROUP_NOTE_CLASS}>No pending invites.</p>
        ) : (
          invites.map((invite) => (
            <InviteRow key={invite.id} invite={invite} />
          ))
        )}
      </SettingsGroup>

      {/* Invite modal */}
      {showInviteModal && (
        <InviteCreateModal onClose={() => setShowInviteModal(false)} />
      )}
    </div>
  );
}
