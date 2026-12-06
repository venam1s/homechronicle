import { useState } from 'react';
import clsx from 'clsx';
import { useSetup } from '../hooks/useSetup.js';
import { useCanManageHome } from '../hooks/useCanManageHome.js';
import AccessoryList from '../components/AccessoryList.jsx';
import AccessoryLegend from '../components/AccessoryLegend.jsx';
import AddDevicesTab from '../components/setup/AddDevicesTab.jsx';
import MyDevicesTab from '../components/setup/MyDevicesTab.jsx';
import Card from '../components/Card.jsx';
import PageContainer from '../components/PageContainer.jsx';

// adminOnly: scanning and pairing are refused by the server for a member, so
// the tab is not offered to one.
const DEVICE_TABS = [
  { id: 'browse', label: 'Browse' },
  { id: 'add', label: 'Add Accessories', adminOnly: true },
  { id: 'devices', label: 'Manage Accessories' },
];

/**
 * DevicesPage.
 *
 * `tab` / `onTabChange` make the active tab CONTROLLED, so a caller can
 * deep-link into one, as Settings' "Manage accessories" link does. Rendered
 * without them it falls back to owning the state. `onNavigate(page, options)`
 * lets a tab link elsewhere in the app.
 */
export default function DevicesPage({ onSelectAccessory, onNavigate, tab: controlledTab, onTabChange }) {
  const [ownTab, setOwnTab] = useState('browse');
  const isControlled = controlledTab != null && typeof onTabChange === 'function';
  const requestedTab = isControlled ? controlledTab : ownTab;
  // Admin-only on the server: auth off means the sole operator.
  const canManageHome = useCanManageHome();
  const tabs = DEVICE_TABS.filter((t) => !t.adminOnly || canManageHome);
  // An unknown tab id (a bad deep link), or one this viewer is not offered,
  // lands on Browse, never a blank page.
  const activeTab = tabs.some((t) => t.id === requestedTab) ? requestedTab : 'browse';
  const setActiveTab = isControlled ? onTabChange : setOwnTab;
  const setup = useSetup();

  return (
    <PageContainer narrow className="space-y-6">
      <div className="flex items-center gap-2 border-b border-hc-panel-border">
        <nav className="flex gap-1 min-w-0 overflow-x-auto">
          {tabs.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={clsx(
                'px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px',
                activeTab === id
                  ? 'border-hc-accent-strong text-hc-accent-text'
                  : 'border-transparent text-hc-muted hover:text-hc-fg hover:border-hc-panel-border',
              )}
            >
              {label}
            </button>
          ))}
        </nav>
        {activeTab === 'browse' && (
          <div className="ml-auto shrink-0 self-center pb-1">
            <AccessoryLegend />
          </div>
        )}
      </div>
      {activeTab === 'browse' && (
        <AccessoryList onSelectAccessory={onSelectAccessory} />
      )}
      {activeTab === 'add' && (
        <Card>
          <Card.Body>
            <AddDevicesTab setup={setup} onSwitchTab={setActiveTab} />
          </Card.Body>
        </Card>
      )}
      {activeTab === 'devices' && (
        <Card>
          <Card.Body>
            <MyDevicesTab setup={setup} canChangeSplit={canManageHome} onNavigate={onNavigate} />
          </Card.Body>
        </Card>
      )}
    </PageContainer>
  );
}
