/**
 * What a signed-in user sees when a preference cannot be saved to their account.
 *
 * The provider retries a transient failure. When it gives up, or the server rejects the
 * request outright, it used to do nothing: the screen kept the new value, the account kept
 * the old one, and the next load quietly put the old one back.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from './Toast.jsx';
import { UserPreferencesProvider } from './UserPreferencesProvider.jsx';
import { usePreference } from '../hooks/usePreference.js';
import { fetchJson } from '../lib/api.js';
import { useAuth } from '../hooks/useAuth.js';

vi.mock('../lib/api.js', () => ({
  API_BASE: '/api',
  fetchJson: vi.fn(),
  withApiAuthHeaders: (h = {}) => h,
}));

vi.mock('../hooks/useAuth.js', () => ({
  useAuth: vi.fn(),
}));

const FAILED = 'Failed to save your preferences';
const raw = (v) => v;

function Probe() {
  const [theme, setTheme] = usePreference('theme', 'light', {
    localStorageKey: 'hc_test_theme', serialize: raw, deserialize: raw,
  });
  const [density, setDensity] = usePreference('density', 'cosy', {
    localStorageKey: 'hc_test_density', serialize: raw, deserialize: raw,
  });
  return (
    <>
      <output aria-label="theme">{theme}</output>
      <output aria-label="density">{density}</output>
      <button type="button" onClick={() => setTheme('light')}>light</button>
      <button type="button" onClick={() => setTheme('system')}>system</button>
      <button type="button" onClick={() => setDensity('compact')}>compact</button>
    </>
  );
}

function renderProbe() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <UserPreferencesProvider>
          <Probe />
        </UserPreferencesProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

const fail = (status) => Promise.reject(Object.assign(new Error(`HTTP ${status}`), { status }));
const puts = () => fetchJson.mock.calls.filter(([, opts]) => opts?.method === 'PUT');
const theme = () => screen.getByLabelText('theme').textContent;
const click = (name) => act(() => { screen.getByRole('button', { name }).click(); });
const advance = (ms) => act(() => vi.advanceTimersByTimeAsync(ms));

// The account holds theme: 'dark' and nothing for density.
function serve(onPut) {
  fetchJson.mockImplementation((url, opts) => (opts?.method === 'PUT'
    ? onPut(JSON.parse(opts.body).prefs)
    : Promise.resolve({ prefs: { theme: 'dark' } })));
}

async function renderLoaded() {
  renderProbe();
  await advance(0);
  expect(theme()).toBe('dark');
}

describe('a preference that cannot be saved to the account', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    useAuth.mockReturnValue({ user: { id: 42, role: 'member', email: 'u@example.test' } });
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('says so and returns to the saved value when the server rejects it', async () => {
    serve(() => fail(400));
    await renderLoaded();

    click('light');
    expect(theme()).toBe('light');
    await advance(600);

    expect(puts()).toHaveLength(1);
    expect(screen.getByText(FAILED)).toBeInTheDocument();
    expect(theme()).toBe('dark');
    expect(localStorage.getItem('hc_test_theme')).toBe('dark');
  });

  it('says so once, only after the last retry of a transient failure', async () => {
    serve(() => fail(502));
    await renderLoaded();

    click('light');
    await advance(600);
    expect(puts()).toHaveLength(1);
    expect(screen.queryByText(FAILED)).toBeNull();
    expect(theme()).toBe('light');

    // Retries follow at 2 s, 4 s and 6 s; a toast stays up for 3 s.
    await advance(6_500);
    expect(puts()).toHaveLength(3);
    expect(screen.queryByText(FAILED)).toBeNull();
    await advance(6_000);
    expect(puts()).toHaveLength(4);
    expect(screen.getAllByText(FAILED)).toHaveLength(1);
    expect(theme()).toBe('dark');
  });

  it('says nothing when a retry gets through', async () => {
    let attempts = 0;
    serve((sent) => {
      attempts += 1;
      return attempts === 1 ? fail(502) : Promise.resolve({ prefs: { theme: 'dark', ...sent } });
    });
    await renderLoaded();

    click('light');
    await advance(30_000);

    expect(puts()).toHaveLength(2);
    expect(screen.queryByText(FAILED)).toBeNull();
    expect(theme()).toBe('light');
  });

  it('leaves a newer change to the same preference alone', async () => {
    let rejectFirst;
    let attempts = 0;
    serve((sent) => {
      attempts += 1;
      if (attempts === 1) return new Promise((_resolve, reject) => { rejectFirst = reject; });
      return Promise.resolve({ prefs: { theme: 'dark', ...sent } });
    });
    await renderLoaded();

    click('light');
    await advance(600);            // first save is in flight
    click('system');
    await advance(600);            // second is queued behind it
    await act(async () => { rejectFirst(Object.assign(new Error('HTTP 400'), { status: 400 })); });
    await advance(600);

    expect(screen.getByText(FAILED)).toBeInTheDocument();
    expect(theme()).toBe('system');
    expect(puts().map(([, opts]) => JSON.parse(opts.body).prefs)).toEqual([{ theme: 'light' }, { theme: 'system' }]);
  });

  it('leaves a newer change alone while it is still waiting to be sent', async () => {
    let rejectFirst;
    let attempts = 0;
    serve((sent) => {
      attempts += 1;
      if (attempts === 1) return new Promise((_resolve, reject) => { rejectFirst = reject; });
      return Promise.resolve({ prefs: { theme: 'dark', ...sent } });
    });
    await renderLoaded();

    click('light');
    await advance(600);            // first save is in flight
    click('system');               // buffered, not yet sent
    await act(async () => { rejectFirst(Object.assign(new Error('HTTP 400'), { status: 400 })); });

    expect(theme()).toBe('system');
    await advance(600);
    expect(theme()).toBe('system');
  });

  // The account has never held this preference, so there is no saved value to return to:
  // the choice stays on this device, as it does for a signed-out visitor.
  it('says so but keeps a preference the account has never held', async () => {
    serve(() => fail(400));
    await renderLoaded();

    click('compact');
    await advance(600);

    expect(screen.getByText(FAILED)).toBeInTheDocument();
    expect(screen.getByLabelText('density').textContent).toBe('compact');
  });

  it('says nothing to the next person when the user has signed out', async () => {
    let rejectFirst;
    serve(() => new Promise((_resolve, reject) => { rejectFirst = reject; }));
    const view = renderProbe();
    await advance(0);

    click('light');
    await advance(600);
    useAuth.mockReturnValue({ user: null });
    view.rerender(
      <QueryClientProvider client={new QueryClient()}>
        <ToastProvider>
          <UserPreferencesProvider>
            <Probe />
          </UserPreferencesProvider>
        </ToastProvider>
      </QueryClientProvider>,
    );
    await act(async () => { rejectFirst(Object.assign(new Error('HTTP 401'), { status: 401 })); });
    await advance(600);

    expect(screen.queryByText(FAILED)).toBeNull();
  });
});
