import { LINK_CLASS } from './fieldStyles.js';

// Shown above a settings page when a household config it reads could not be loaded.
export default function ConfigLoadNotice({ failed, onRetry }) {
  if (!failed) return null;
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-4 flex-wrap rounded-xl border border-hc-panel-border bg-hc-panel px-4 py-3"
    >
      <span className="text-sm text-hc-danger-text">Some settings could not be loaded.</span>
      <button type="button" onClick={onRetry} className={LINK_CLASS}>Try again</button>
    </div>
  );
}
