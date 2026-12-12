// Shared class strings for settings controls.
export const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-hc-focus-ring focus-visible:outline-offset-2';

// A button that reads as a text link, e.g. a link from Settings to another page.
export const LINK_CLASS = `text-xs text-hc-accent-text hover:underline ${FOCUS_RING}`;

export const SELECT_CLASS = 'text-sm border border-hc-border-strong rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-hc-focus-ring bg-hc-panel text-hc-fg-strong disabled:opacity-60 disabled:cursor-not-allowed';

export const INPUT_CLASS = `w-24 ${SELECT_CLASS}`;

// A free-text field in a row's control slot: full width when the row stacks on
// a phone, a fixed column beside the label from sm up.
export const TEXT_FIELD_WRAP = 'w-full sm:w-56';
export const TEXT_FIELD_CLASS = `w-full ${SELECT_CLASS}`;

// Buttons inside a settings row.
export const BUTTON_BASE = `text-sm font-medium rounded-lg px-3 py-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${FOCUS_RING}`;
export const PRIMARY_BUTTON_CLASS = `${BUTTON_BASE} bg-hc-accent-strong hover:bg-hc-accent-stronger text-hc-on-accent`;
export const SECONDARY_BUTTON_CLASS = `${BUTTON_BASE} border border-hc-border-strong bg-hc-panel text-hc-fg hover:bg-hc-panel-hover`;
export const DANGER_BUTTON_CLASS = `${BUTTON_BASE} border border-hc-danger-border bg-hc-danger-bg text-hc-danger-text hover:opacity-90`;

// A line of secondary text that stands in for rows (loading, empty, error).
export const GROUP_NOTE_CLASS = 'px-4 py-3 text-xs text-hc-muted';
