import { useMemo, useState } from 'react';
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
import { COURSE_META } from './data/curriculum';
import type { CertificateRecord } from './types';

function isCertificatePreviewRequested(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return (params.get('preview') || '').trim().toLowerCase() === 'certificate';
}

function buildSamplePreviewCertificate(sampleName: string): CertificateRecord {
  const cleanName = sampleName.trim() || 'Jordan Martinez';
  const startedAt = '2026-11-29T16:15:00.000Z';
  const completedAt = '2026-11-30T19:42:18.000Z';

  return {
    verificationId: 'SAMPLE-PREVIEW-ONLY',
    userId: 'instructor-preview',
    studentName: cleanName,
    studentEmail: 'preview@barstow.edu',
    studentId: 'SAMPLE',
    courseName: `${COURSE_META.courseCode}: ${COURSE_META.courseTitle} (Ch. 18)`,
    institution: COURSE_META.institution,
    issuedAt: completedAt,
    firstStartedAt: startedAt,
    completedAt,
    totalElapsedSeconds: 3258,
    finalScore: 100,
    level0Score: 10,
    levelScores: { 1: 18, 2: 18, 3: 18, 4: 18, 5: 18 },
    qualitativeFeedback: {
      headline: 'Exemplary CompTIA Network+ Diagnostic Mastery',
      strengthsSummary: `${cleanName} demonstrated disciplined, methodical network troubleshooting across all six Cisco Packet Tracer practicum labs—consistently interviewing users first, applying Bottom-Up and Divide-and-Conquer isolation across Layers 1–7, producing clear Step 7 change documentation for the RADIUS DHCP gateway fix, and executing a textbook Tier-2/3 District Router Group escalation with verified LAN proofs.`,
      growthTips: [
        'Continue capturing before-and-after CLI baseline outputs (show ip interface brief, show ip route, ipconfig /all) to accelerate change reviews in multi-campus enterprise networks.',
        'Practice correlating syslog and SNMP alerts alongside Packet Tracer CLI outputs to reduce mean time to isolate intermittent Layer 2/3 faults.',
        'Keep refining concise executive summaries inside Tier-2 escalation tickets so senior network engineers can act immediately without repeating Tier-1 tests.',
      ],
    },
  };
}

function HelpDeskShell() {
  const { user, loading } = useAuth();
  const { activeView, record } = useLabProgress();
  const [previewMode, setPreviewMode] = useState<boolean>(() => isCertificatePreviewRequested());
  const [previewName, setPreviewName] = useState<string>('Jordan Martinez');

  const previewCert = useMemo(
    () => (previewMode ? buildSamplePreviewCertificate(previewName) : undefined),
    [previewMode, previewName]
  );

  const handleExitPreview = () => {
    setPreviewMode(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('preview');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
  };

  if (previewMode && previewCert) {
    return (
      <div className="min-h-screen bg-slate-100 pb-12 text-slate-900 transition-colors dark:bg-[#0b1117] dark:text-slate-100">
        <CompletionCertificate
          previewCert={previewCert}
          previewName={previewName}
          onPreviewNameChange={setPreviewName}
          onExitPreview={handleExitPreview}
        />
      </div>
    );
  }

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
