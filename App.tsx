
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import Login from './components/Login';
import Setup from './components/Setup';
import Dashboard from './components/Dashboard';
import Employees from './components/Employees';
import Attendance from './components/Attendance';
import Profile from './components/Profile';
import Sidebar from './components/Sidebar';
import { Spinner } from './components/ui/Spinner';
import Reports from './components/Reports';
import MyAttendance from './components/MyAttendance';
import LeaveRequests from './components/LeaveRequests';
import LeaveManagement from './components/LeaveManagement';
import { Button } from './components/ui/Button';

const App: React.FC = () => {
  const { session, userProfile, loading, profileError, signOut } = useAuth();
  const [showLoginSuccess, setShowLoginSuccess] = useState(false);

  useEffect(() => {
    // Show login success message only once per session
    if (session && userProfile && !sessionStorage.getItem('loginSuccessMessageShown')) {
      setShowLoginSuccess(true);
      sessionStorage.setItem('loginSuccessMessageShown', 'true');

      const timer = setTimeout(() => {
        setShowLoginSuccess(false);
      }, 4000); // Hide after 4 seconds

      return () => clearTimeout(timer);
    }
  }, [session, userProfile]);


  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100 dark:bg-gray-900">
        <Spinner size="lg" />
      </div>
    );
  }
  
  if (profileError && session) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-100 dark:bg-gray-900 text-center p-4">
        <h1 className="text-2xl font-bold text-red-500 mb-4">Setup Required</h1>
        <p className="text-gray-700 dark:text-gray-300 mb-2 max-w-xl">
          {profileError}
        </p>
        {profileError.includes("Database not set up") || profileError.includes("No user profile found") ? (
          <div className="space-y-4">
            <p className="text-gray-700 dark:text-gray-300 mb-6 max-w-xl">
              Click the button below to set up the application with an admin account.
            </p>
            <Button onClick={() => window.location.href = '/setup'}>Go to Setup</Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-gray-700 dark:text-gray-300 mb-6 max-w-xl">
              This usually happens when database permissions are not configured correctly. Please check that your Row Level Security (RLS) policies on the <code>employees</code> table allow authenticated users to view their own profile. A common policy for this uses the check: <code>auth.uid() = id</code>.
            </p>
            <code className="bg-gray-200 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 p-4 rounded-md text-left text-sm text-gray-800 dark:text-gray-200 mb-6 w-full max-w-lg">
                <span className="font-semibold block mb-1 text-gray-600 dark:text-gray-400">Database Error Details:</span> {profileError}
            </code>
            <Button onClick={signOut}>Sign Out</Button>
          </div>
        )}
      </div>
    );
  }

  if (!session || !userProfile) {
    return (
      <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/setup" element={<Setup onSuccess={() => window.location.reload()} />} />
          <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
      </HashRouter>
    );
  }

  return (
    <HashRouter>
      {showLoginSuccess && (
        <div className="fixed top-5 right-5 bg-green-500 text-white py-2 px-4 rounded-lg shadow-lg z-50 animate-fade-in-out">
          <p>Authentication successful. Welcome, {userProfile.name}!</p>
        </div>
      )}
      <div className="flex h-screen bg-gray-100 dark:bg-gray-800">
        <Sidebar />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/my-attendance" element={<MyAttendance />} />
            <Route path="/leave-requests" element={<LeaveRequests />} />
            
            {userProfile.role === 'admin' && (
              <>
                <Route path="/employees" element={<Employees />} />
                <Route path="/attendance" element={<Attendance />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/leave-management" element={<LeaveManagement />} />
              </>
            )}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  );
};

export default App;