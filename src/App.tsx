import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { ReportFoundItem } from './components/ReportFoundItem';
import { ReportLostItem } from './components/ReportLostItem';
import { Matches } from './components/Matches';
import { HalakhaGuide } from './components/HalakhaGuide';
import { InstallPWA } from './components/InstallPWA';

function AppContent() {
  const { user, loading } = useAuth();
  const [showReportFound, setShowReportFound] = useState(false);
  const [showReportLost, setShowReportLost] = useState(false);
  const [showMatches, setShowMatches] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent"></div>
          <p className="text-gray-600 mt-4 text-lg">טוען...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <>
      <Dashboard
        onReportFound={() => setShowReportFound(true)}
        onReportLost={() => setShowReportLost(true)}
        onShowGuide={() => setShowGuide(true)}
        onShowMatches={() => setShowMatches(true)}
      />

      {showReportFound && (
        <ReportFoundItem
          onClose={() => setShowReportFound(false)}
          onSuccess={() => {
            setShowReportFound(false);
          }}
        />
      )}

      {showReportLost && (
        <ReportLostItem
          onClose={() => setShowReportLost(false)}
          onSuccess={() => {
            setShowReportLost(false);
            setShowMatches(true);
          }}
        />
      )}

      {showMatches && <Matches onClose={() => setShowMatches(false)} />}

      {showGuide && <HalakhaGuide onClose={() => setShowGuide(false)} />}

      <InstallPWA />
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
