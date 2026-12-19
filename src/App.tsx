import React, { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { CRMProvider } from './context/CRMContext';
import { supabase } from './services/supabaseClient';
import { signOutFromSupabase } from './services/supabaseBackend';
import { LandingPage } from './components/landing/LandingPage';
import { AuthFlow, AuthScreenMode } from './components/auth/AuthFlow';
import { WorkspaceSetup } from './components/auth/WorkspaceSetup';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { DashboardView } from './components/modules/DashboardView';
import { LeadsView } from './components/modules/LeadsView';
import { ContactsView } from './components/modules/ContactsView';
import { CompaniesView } from './components/modules/CompaniesView';
import { DealsPipelineView } from './components/modules/DealsPipelineView';
import { TasksCalendarView } from './components/modules/TasksCalendarView';
import { AIStudioView } from './components/modules/AIStudioView';
import { WorkflowsView } from './components/modules/WorkflowsView';
import { AnalyticsView } from './components/modules/AnalyticsView';
import { BusinessView } from './components/modules/BusinessView';
import { TeamView } from './components/modules/TeamView';
import { SettingsView } from './components/modules/SettingsView';
import { NLEntryModal } from './components/modules/NLEntryModal';
import { LUXURY_EASE } from './components/ui/MotionPrimitives';
import { AppScreen, NavModule } from './types/crm';

function CRMShell({
  onOpenWorkspaceSetup,
  onSignOut,
}: {
  onOpenWorkspaceSetup: () => void;
  onSignOut: () => void;
}) {
  const [activeModule, setActiveModule] = useState<NavModule>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [nlModalOpen, setNlModalOpen] = useState(false);

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardView onNavigate={setActiveModule} />;
      case 'leads':
        return <LeadsView />;
      case 'contacts':
        return <ContactsView />;
      case 'companies':
        return <CompaniesView />;
      case 'deals':
        return <DealsPipelineView />;
      case 'activities':
        return <TasksCalendarView initialTab="activities" />;
      case 'tasks':
        return <TasksCalendarView initialTab="tasks" />;
      case 'calendar':
        return <TasksCalendarView initialTab="calendar" />;
      case 'follow-ups':
        return <TasksCalendarView initialTab="follow-ups" />;
      case 'ai-assistant':
        return <AIStudioView initialTab="assistant" />;
      case 'ai-scoring':
        return <AIStudioView initialTab="scoring" />;
      case 'ai-email':
        return <AIStudioView initialTab="email" />;
      case 'ai-meeting':
        return <AIStudioView initialTab="meeting" />;
      case 'ai-content':
        return <AIStudioView initialTab="content" />;
      case 'ai-insights':
        return <AIStudioView initialTab="insights" />;
      case 'ai-intelligence':
        return <AIStudioView initialTab="intelligence" />;
      case 'workflows':
        return <WorkflowsView initialTab="workflows" />;
      case 'workflow-templates':
        return <WorkflowsView initialTab="templates" />;
      case 'workflow-history':
        return <WorkflowsView initialTab="history" />;
      case 'analytics':
        return <AnalyticsView />;
      case 'documents':
        return <BusinessView initialTab="documents" />;
      case 'proposals':
        return <BusinessView initialTab="proposals" />;
      case 'invoices':
        return <BusinessView initialTab="invoices" />;
      case 'products':
        return <BusinessView initialTab="products" />;
      case 'team':
        return <TeamView />;
      case 'integrations':
        return <SettingsView initialTab="integrations" />;
      case 'billing':
        return <SettingsView initialTab="profile" />;
      case 'settings':
        return <SettingsView initialTab="pipeline" />;
      case 'profile':
        return <SettingsView initialTab="profile" />;
      default:
        return <DashboardView onNavigate={setActiveModule} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#090909] luxury-canvas-grid text-white flex">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onOpenWorkspaceSetup={onOpenWorkspaceSetup}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenNLEntry={() => setNlModalOpen(true)}
          onOpenWorkspaceSetup={onOpenWorkspaceSetup}
          onSignOut={onSignOut}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeModule}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: LUXURY_EASE }}
            >
              {renderModule()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <NLEntryModal open={nlModalOpen} onClose={() => setNlModalOpen(false)} />
    </div>
  );
}

function NOVACRMRoot() {
  const [screen, setScreen] = useState<AppScreen>('landing');
  const [authMode, setAuthMode] = useState<AuthScreenMode>('login');
  const [prefillEmail, setPrefillEmail] = useState('');
  const [signupDraft, setSignupDraft] = useState<{ name: string; email: string } | undefined>(undefined);
  const [cameFromApp, setCameFromApp] = useState(false);

  // Automatically open workspace when returning from a Supabase email confirmation or Google OAuth link
  useEffect(() => {
    if (!supabase) return;
    const isAuthCallback =
      window.location.hash.includes('access_token=') ||
      window.location.search.includes('code=');
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session && isAuthCallback) {
        setScreen('app');
      }
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [screen]);

  return (
    <AnimatePresence mode="wait">
      {screen === 'landing' && (
        <motion.div
          key="landing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <LandingPage
            onGetStarted={(email) => {
              setPrefillEmail(email || '');
              setAuthMode('signup');
              setScreen('auth');
            }}
            onSignIn={() => {
              setPrefillEmail('');
              setAuthMode('login');
              setScreen('auth');
            }}
            onExploreDemo={() => setScreen('app')}
          />
        </motion.div>
      )}

      {screen === 'auth' && (
        <motion.div
          key="auth"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <AuthFlow
            initialMode={authMode}
            initialEmail={prefillEmail}
            onBackToLanding={() => setScreen('landing')}
            onLoginSuccess={() => setScreen('app')}
            onSignupVerified={(draft) => {
              setSignupDraft(draft);
              setCameFromApp(false);
              setScreen('workspace-setup');
            }}
          />
        </motion.div>
      )}

      {screen === 'workspace-setup' && (
        <motion.div
          key="workspace-setup"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <WorkspaceSetup
            ownerDraft={signupDraft}
            onComplete={() => {
              setCameFromApp(false);
              setScreen('app');
            }}
            onCancel={cameFromApp ? () => setScreen('app') : undefined}
          />
        </motion.div>
      )}

      {screen === 'app' && (
        <motion.div
          key="app"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <CRMShell
            onOpenWorkspaceSetup={() => {
              setCameFromApp(true);
              setScreen('workspace-setup');
            }}
            onSignOut={() => {
              void signOutFromSupabase();
              setScreen('landing');
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <CRMProvider>
        <NOVACRMRoot />
      </CRMProvider>
    </MotionConfig>
  );
}
