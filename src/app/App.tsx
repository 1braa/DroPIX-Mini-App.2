import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/features/auth/store';
import { isInTelegram } from '@/shared/tg/sdk';
import { AgeGate, ErrorScreen, NotInTelegram, Splash } from '@/shared/ui/Screens';
import { BottomNav } from '@/shared/ui/BottomNav';
import { useRealtime } from './useRealtime';
import { Home } from '@/pages/Home';
import { Cases } from '@/pages/Cases';
import { CaseView } from '@/pages/CaseView';
import { Deposit } from '@/pages/Deposit';
import { Inventory } from '@/pages/Inventory';
import { Withdraw } from '@/pages/Withdraw';
import { Bonuses } from '@/pages/Bonuses';
import { Fair } from '@/pages/Fair';
import { History } from '@/pages/History';
import { TopBar } from '@/shared/ui/TopBar';
import { Tasks } from '@/pages/Tasks';
import { Profile } from '@/pages/Profile';

export default function App() {
  const { status, profile, errorCode, login, confirmAge } = useAuth();
  const [ageBusy, setAgeBusy] = useState(false);
  const inTg = isInTelegram();

  useEffect(() => { if (inTg) void login(); }, [inTg, login]);
  useRealtime(status === 'ready' && Boolean(profile?.age_confirmed));

  if (!inTg) return <NotInTelegram />;
  if (status === 'loading') return <Splash />;
  if (status === 'error') return <ErrorScreen code={errorCode} onRetry={() => void login()} />;
  if (profile?.status !== 'active') return <ErrorScreen code="account_frozen" onRetry={() => void login()} />;
  if (!profile.age_confirmed) {
    return <AgeGate busy={ageBusy} onConfirm={async () => { setAgeBusy(true); try { await confirmAge(); } finally { setAgeBusy(false); } }} />;
  }

  return (
    <BrowserRouter>
      <div className="mx-auto max-w-md px-4">
      <TopBar />
      <main className="pb-32 pt-3">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/cases" element={<Cases />} />
          <Route path="/cases/:id" element={<CaseView />} />
          <Route path="/deposit" element={<Deposit />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/withdraw/:id" element={<Withdraw />} />
          <Route path="/bonuses" element={<Bonuses />} />
          <Route path="/fair" element={<Fair />} />
          <Route path="/history" element={<History />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/profile" element={<Profile />} />
        </Routes>
      </main>
      </div>
      <BottomNav />
    </BrowserRouter>
  );
}
