# Settings

Open **Settings** from the account menu at the right of the top navigation bar — the avatar when sign-in is on, or a cog that opens Settings directly when it is off — or from the floating navigation button on phones and tablets.

Settings is grouped by who a setting belongs to. **You** holds your own settings; **This home** holds the settings every member of the household shares. The sections are listed down the left side on wider screens and in a drop-down menu on phones:

| Group | Section | Shown | Contains |
|-------|---------|-------|----------|
| **You** | **Appearance** | Always (opens by default) | Theme, temperature unit, the date and the Alerts link, palette |
| **You** | **Preferences** | Always | Notifications (toasts), Timeline grouping, Quiet hours |
| **You** | **Account** | Login enabled | Change password, Active Sessions |
| **This home** | **General** | Admins, or everyone when login is disabled | Devices, Data and Alerts defaults |
| **This home** | **Users & email** | Login enabled, admins only | Users, Pending invites, Email (SMTP) |
| **This home** | **Advanced** | Admins, or everyone when login is disabled | Log level, Danger Zone |
| | **About** | Always | Version, update status, changelog, help links |

A member who is not an admin sees **You** and **About** only: the household sections are not listed for someone who cannot change them.

## How settings save

- A switch or a drop-down saves as soon as you change it.
- A typed number (retention, thresholds, timeouts, the Timeline windows) shows an **Apply** button beside the field once you change it. Nothing is saved until you click **Apply** or press Enter; **Cancel** puts the saved value back.
- A saved household setting confirms with a "Setting saved" toast, if you have [toast notifications](#notifications) on.
- If a save fails, the setting returns to its saved value and a "Failed to save setting" toast says so. A personal preference is retried a few times first; if it still cannot be saved you see "Failed to save your preferences" and it returns to the value your account holds.
- If the household settings cannot be loaded, the page says **Some settings could not be loaded** with a **Try again** link, and the affected fields read "Unavailable" until they load.

## Appearance

Theme (Light / Dark / System), temperature unit (°C / °F), whether the date and the Alerts link are shown, and the palette. See [Appearance](appearance.md).

## Preferences

![Settings › Preferences with the Notifications, Timeline and Quiet hours groups](../screenshots/settings-preferences.png)

When you're signed in, everything on this page is saved to your account and follows you to any browser or device. With login disabled, one shared household setting is used.

### Notifications

| Setting | Description |
|---------|-------------|
| **Toast notifications** | Brief pop-up messages for saves, deletes and other actions. When off, the other toast settings are greyed out. |
| **Live event toasts** | A pop-up when chosen accessories change state (for example, a light turning on). Not shown while you're on the Timeline, which already shows the event. |
| **Toast position** | Bottom Right (default), Bottom Left, Bottom Center, Top Right, Top Left, or Top Center |
| **Toast duration** | 2, 3 (default), 5 or 7 seconds |
| **Max visible toasts** | 1, 2, 3 (default) or 5 |

Which accessories trigger live toasts is a household choice: an admin goes to **Devices › Manage Accessories** and clicks the bell icon next to each device. HomeKit and Matter devices are both supported. The **Live Toasts** button on that page is the same switch as **Live event toasts** here.

### Timeline

These settings control how the [Timeline](timeline.md#scenes-and-episodes) groups events.

| Setting | Default | Range | Description |
|---------|---------|-------|-------------|
| **Episode capture interval** | 3 min | 1–30 min | Scenes that start within this window of each other can be grouped into an episode |
| **Scene grouping window** | 5 sec | 1–30 sec | Events within this many seconds of each other form one scene |
| **Episode minimum events** | 3 | 1–20 | A group needs at least this many events to become an episode |

### Quiet hours

| Setting | Description |
|---------|-------------|
| **Quiet hours** | Turns the window on or off. Activity in this window is flagged on the dashboard and the Timeline. |
| **Start** / **End** | The window, in your local time. Shown only while Quiet hours is on. |

Accessories you've excluded (from the dashboard's Quiet Hours panel) appear as badges under the window while Quiet hours is on; click one to include it again.

Quiet hours only flag activity. They don't stop or trigger [alerts](alerts.md); a rule's own quiet period does that.

## Account (login enabled)

### Change password

Update your password. You need to enter your current password.

### Active Sessions

Lists your signed-in sessions with the browser/device and IP address recorded at login. You can revoke any of them, including the one you're using; a revoked session stops working immediately. See [Accounts & Users](accounts.md#active-sessions).

## General

![Settings › General with the Devices, Data and Alerts groups](../screenshots/settings-general.png)

Household settings. Shown to admins, or to everyone when login is disabled.

### Devices

#### HomeKit auto-scan

Scans for HomeKit accessories on your network every hour in the background. Manual scans from **Devices › Add Accessories** still work when this is off.

#### Scheduled Repair

Automatically re-pairs HomeKit devices that lose their connection overnight. When enabled, the listener looks for devices with reconnection errors or that haven't been seen recently, and re-discovers and re-subscribes to them. Devices with a saved PIN are fully re-paired.

| Setting | Description |
|---------|-------------|
| **Scheduled Repair** | Turns the daily repair on or off |
| **Repair hour** | Hour of day to run the repair, shown in your local time. Shown only while Scheduled Repair is on. |

The last run time and result (repaired/failed counts) are shown underneath. **Manage accessories** opens **Devices › Manage Accessories**. See also [Device Setup](devices.md#scheduled-repair).

### Data

| Setting | Description |
|---------|-------------|
| **Retention cutoff** | How many days to keep events in the main `event_logs` table. Older events are removed by the daily retention sweep. Changes apply without a restart. When you lower it, the field says what the next sweep will archive or delete before you apply. |
| **Archive before delete** | When on, expired events are copied to `event_logs_archive` before removal. When off, they are permanently deleted. If archive data exists, a download link lets you export it. |
| **Stale accessory threshold** | Hours without events before an accessory is marked "stale" on the dashboard and device list |

### Alerts

| Setting | Description |
|---------|-------------|
| **Default quiet period** | The quiet period new alert rules start with (0–10080 minutes). The rule form fills it in, and a rule created over the API without `quietMinutes` gets it too. Existing rules keep their own value. |
| **Webhook timeout** | How long a webhook delivery waits for a response (1000–30000 ms, default 5000). If `ALERTS_WEBHOOK_TIMEOUT_MS` is set on the listener, that value is used instead and the field is locked. |

Alert rules themselves are managed on the [Alerts](alerts.md) page; **Manage rules on the Alerts page** takes you there.

## Users & email (login enabled, admins only)

### Users and Pending invites

Invite members, change roles (admin/member), and disable accounts. Invitations waiting to be accepted are listed under **Pending invites**, where you can resend or revoke them. A last-admin guard stops you demoting or disabling the only admin. Invites need [Email (SMTP)](email.md) configured. See [Accounts & Users](accounts.md).

### Email (SMTP)

SMTP settings for outgoing email: host, port, username/password, From address, TLS, and a test-email button. Any field set by an environment variable (`SMTP_HOST` and so on) is shown as "Set via environment variable" and can't be changed here. See [Email (SMTP)](email.md).

## Advanced

![Settings › Advanced with the log level selector and the Danger Zone](../screenshots/settings-advanced.png)

Shown to admins, or to everyone when login is disabled.

### Log level

Controls how much the listener writes to its Docker logs. Changes apply instantly, without a restart.

| Level | Description |
|-------|-------------|
| **Error** | Errors only |
| **Warn** | Errors and warnings |
| **Info** | Normal operation (default) |
| **Debug** | Verbose output for troubleshooting |

### Danger Zone

A collapsible section for destructive actions. Each one asks for confirmation.

- **Remove pairings** — unpair individual HomeKit or Matter accessories. Event history is **not** deleted; only the pairing keys are removed and the subscription stops. **Remove All Pairings** (shown when several devices are paired) asks you to type `DELETE`.
- **Delete accessory data** — delete stored event history for individual accessories. Filter by all accessories, currently paired, or no longer paired. Deleting history does not unpair the device.
- **Wipe All Data** — permanently deletes all event data. Asks you to type `DELETE`. This can't be undone.

## About

![Settings › About with version, update status, and links](../screenshots/settings-about.png)

| Item | Description |
|------|-------------|
| **Version** | The version of the web UI you're running |
| **Update** | **Up to date**, a link such as **v0.4.1 available** that opens the release notes, **Couldn't check for updates** if the check failed, or **Update check is off** |
| **What's new** | Opens the changelog. A dot appears after an upgrade until you've read the new notes (the changelog also opens by itself the first time you load a new version). |
| **Documentation** | Opens this guide |
| **Report an issue** | Opens the project's issue tracker on GitHub |

On desktop, a dot on the avatar (or the cog) at the right of the navigation bar means there are changelog notes you haven't read, and the **Settings** item in the account menu says **New version**. An "*version* available" link appears in the top bar when an update is out.

### Update check

The listener checks the project's releases on GitHub and GitLab (`GET /api/updates/latest`), and caches the answer for 12 hours. Your browser only talks to your own HomeChronicle server — it never contacts GitHub, GitLab or any other site directly.

- Stable versions only offer stable updates. If you run a beta, newer betas are offered too.
- If the listener can't reach either GitHub or GitLab, About shows **Couldn't check for updates** rather than claiming you're up to date.
- To turn the check off for everyone, set `UPDATE_CHECK_ENABLED=false` on the listener (see [Environment Variables](environment-variables.md)).
- To turn it off in one browser only, run `localStorage.setItem('hc_disable_update_check', 'true')` in the browser console.

## Per-user preferences

When you're signed in, these are saved to your account and follow you to any browser or device:

- Theme, palette, temperature unit, and whether the date and the Alerts link are shown
- Dashboard layout, panel sizes, hidden panels, date ranges and the Sync toggle
- Muted devices on the Timeline
- Toast settings
- Timeline grouping settings
- Quiet-hours settings

A change made just before you sign out or close the tab is still saved. Signing out removes these preferences from that browser.

With login disabled, preferences are stored in each browser's `localStorage` and aren't synced.
