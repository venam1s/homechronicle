import DevicesGroup from './DevicesGroup.jsx';
import DataGroup from './DataGroup.jsx';
import AlertDefaultsGroup from './AlertDefaultsGroup.jsx';
import ConfigLoadNotice from './ConfigLoadNotice.jsx';

// Household settings: Devices, Data, Alerts.
export default function GeneralSection({ setup, onNavigate }) {
  return (
    <>
      <ConfigLoadNotice
        failed={setup.retentionConfigFailed || setup.repairConfigFailed || setup.alertsConfigFailed}
        onRetry={setup.retryConfigLoad}
      />
      <DevicesGroup setup={setup} onNavigate={onNavigate} />
      <DataGroup setup={setup} />
      <AlertDefaultsGroup setup={setup} onNavigate={onNavigate} />
    </>
  );
}
