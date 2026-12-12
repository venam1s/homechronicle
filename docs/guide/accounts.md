# Accounts & Users

Login is **optional**. By default `AUTH_ENABLED=true` activates the multi-user session system. Set `AUTH_ENABLED=false` to disable it entirely — the app reverts to the single-operator mode gated only by `API_TOKEN` (the v1.3 behavior). No user or session data is created in that case.

![Sign in page with email and password fields](../screenshots/login-page.png)

## First-Run Admin Claim

When auth is on and no admin account exists, the first visit to the app presents a one-time setup screen to create the admin account (`POST /claim-admin`). This step is race-safe and can only succeed once. All subsequent accounts are invite-only — there is no public registration.

## Sessions & Passwords

- Browser auth uses a DB-backed session stored in an HttpOnly cookie (`hc_session`).
- Passwords are hashed with **argon2id**.
- **Remember me** at login extends the session lifetime:
  - Default: `SESSION_MAX_AGE_DEFAULT` (7 days — 604 800 000 ms)
  - Remember me: `SESSION_MAX_AGE_REMEMBER` (30 days — 2 592 000 000 ms)
- Set `SESSION_COOKIE_SECURE=true` on HTTPS deployments so the cookie is only transmitted over encrypted connections. Leave it at the default (`false`) for plain HTTP on a home LAN.

See [Security](security.md) for the session auth model and CSRF protection details, and [Environment Variables](environment-variables.md) for all auth/session variables.

## User Management

![User management panel with member list, invite controls, and role settings](../screenshots/settings-users.png)

Only admins can manage users. From **Settings › Users & email › Users**:

| Action | Notes |
|--------|-------|
| **Invite member** | Sends an email with a signup link. The invite doubles as email verification. |
| **Change role** | Promote a member to admin or demote an admin to member. A last-admin guard prevents demoting/disabling the only admin. |
| **Disable account** | Prevents login without deleting the account. |

Roles are `admin` and `member`. Email must be configured before invites or password resets work — see [Email (SMTP)](email.md).

Password reset is email-based: choose **Forgot password?** on the sign-in page and a reset link is sent to the account's email. Signed-in users can change their password in **Settings › Account › Change password**.

## Members vs. Admins

| Capability | Admin | Member |
|------------|-------|--------|
| View events, timeline, analytics | Yes | Yes |
| Create/own alert rules (webhook or email) | Yes | Yes |
| Set email alert recipient | Any address | Own account email only |
| Settings › Preferences (personal toasts, Timeline grouping, quiet hours) | Yes | Yes |
| Settings › General (auto-scan, scheduled repair, retention, alert defaults) | Yes | No |
| Appearance, toast, per-user preferences | Yes | Yes |
| SMTP configuration (Settings › Users & email) | Yes | No |
| User management (Settings › Users & email) | Yes | No |
| Pair, unpair, repair and scan for devices (Devices › Add Accessories, Repair All) | Yes | No |
| Settings › Advanced (log level, Danger Zone) | Yes | No |

For alert rule ownership and the email recipient constraint see [Alerts](alerts.md#who-sees-which-rules).

## Active Sessions

![Active sessions list showing device user agents, IP addresses, and revoke buttons](../screenshots/settings-account-sessions.png)

Each user can view their own active sessions — including the browser/device user agent and IP address captured at login — under **Settings › Account › Active Sessions**. Sessions can be revoked individually, or all at once except the one you're using with **Log out other devices**. Revoke is owner-only; admins cannot revoke other users' sessions.

## Household Model

All accounts share the same event data. HomeChronicle is a household system — accounts provide access control and audit, not per-user data isolation. Every user sees the same device list, timeline, and analytics.

**Per-user preferences** (theme, palette, dashboard layout and ranges, muted devices, toast settings, Timeline grouping, quiet hours) are saved per account and synced across your devices when you are signed in. See [Settings](settings.md#per-user-preferences) for details.
