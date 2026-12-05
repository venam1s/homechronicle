// Shown in place of a number field until its config loads: never an invented value.
// When the load failed, the page's ConfigLoadNotice says so and offers the retry.
export default function ConfigPending({ failed = false }) {
  return <span className="text-xs text-hc-muted">{failed ? 'Unavailable' : 'Loading…'}</span>;
}
