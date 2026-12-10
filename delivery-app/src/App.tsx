import { AppProvider, useApp } from './context/AppContext';
import { LoginScreen } from './components/LoginScreen';
import { ShipmentList } from './components/ShipmentList';
import { OfflineBanner } from './components/OfflineBanner';

function Shell() {
  const { session, offline, pending } = useApp();
  return (
    <div className="min-h-full">
      {offline && <OfflineBanner pending={pending} />}
      {session ? <ShipmentList /> : <LoginScreen />}
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}

export default App;
