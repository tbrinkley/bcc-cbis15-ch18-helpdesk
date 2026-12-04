import { Loader2 } from 'lucide-react';
import { ThemeProvider } from './context/ThemeContext';
import { SpeechProvider } from './context/SpeechContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LabProgressProvider, useLabProgress } from './context/LabProgressContext';
import { AuthScreen } from './components/layout/AuthScreen';
import { TopNavBar } from './components/layout/TopNavBar';
import { TopologyBootCamp } from './components/level0/TopologyBootCamp';
import { TicketWorkspace } from './components/workspace/TicketWorkspace';
import { CompletionCertificate } from './components/certificate/CompletionCertificate';

function HelpDeskShell() {
  const { user, loading } = useAuth();
  const { activeView, record } = useLabProgress();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 dark:bg-[#0b1117]">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
          Initializing BCC CBIS 15 Service Desk...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (!record) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 dark:bg-[#0b1117]">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
          Restoring your troubleshooting progress...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 transition-colors dark:bg-[#0b1117] dark:text-slate-100">
      <TopNavBar />
      <main className="pb-12">
        {activeView === 'level0' ? (
          <TopologyBootCamp />
        ) : activeView === 'level1' ? (
          <TicketWorkspace levelId={1} />
        ) : activeView === 'level2' ? (
          <TicketWorkspace levelId={2} />
        ) : activeView === 'level3' ? (
          <TicketWorkspace levelId={3} />
        ) : activeView === 'level4' ? (
          <TicketWorkspace levelId={4} />
        ) : activeView === 'level5' ? (
          <TicketWorkspace levelId={5} />
        ) : (
          <CompletionCertificate />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <SpeechProvider>
        <AuthProvider>
          <LabProgressProvider>
            <HelpDeskShell />
          </LabProgressProvider>
        </AuthProvider>
      </SpeechProvider>
    </ThemeProvider>
  );
}
