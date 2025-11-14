
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { Button } from './ui/Button';

const UserIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
);
const UsersIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
);
const CalendarIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
);
const LayoutDashboardIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
);
const BarChartIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>
);
const LogOutIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
);
const FilePlusIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
);
const ClipboardCheckIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg>
);
const SunIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
);
const MoonIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
);


const Sidebar: React.FC = () => {
    const { userProfile, signOut } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();

    const handleSignOut = async () => {
        await signOut();
        navigate('/login');
    };

    const navLinkClasses = ({ isActive }: { isActive: boolean }) =>
        `flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${isActive
            ? 'bg-gray-200 text-gray-900 dark:bg-gray-700 dark:text-white'
            : 'text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white'
        }`;

    return (
        <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-gray-900 border-r dark:border-gray-700">
            <div className="flex items-center justify-center h-16 border-b dark:border-gray-700">
                <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Attendance</h1>
            </div>
            <nav className="flex-1 p-4 space-y-2">
                <NavLink to="/" className={navLinkClasses}>
                    <LayoutDashboardIcon />
                    <span className="ml-3">Dashboard</span>
                </NavLink>
                <NavLink to="/profile" className={navLinkClasses}>
                    <UserIcon />
                    <span className="ml-3">Profile</span>
                </NavLink>
                <NavLink to="/my-attendance" className={navLinkClasses}>
                    <CalendarIcon />
                    <span className="ml-3">My Attendance</span>
                </NavLink>
                <NavLink to="/leave-requests" className={navLinkClasses}>
                    <FilePlusIcon />
                    <span className="ml-3">Leave Requests</span>
                </NavLink>

                {userProfile?.role === 'admin' && (
                    <>
                        <NavLink to="/employees" className={navLinkClasses}>
                            <UsersIcon />
                            <span className="ml-3">Employees</span>
                        </NavLink>
                        <NavLink to="/attendance" className={navLinkClasses}>
                            <CalendarIcon />
                            <span className="ml-3">Attendance</span>
                        </NavLink>
                        <NavLink to="/reports" className={navLinkClasses}>
                            <BarChartIcon />
                            <span className="ml-3">Reports</span>
                        </NavLink>
                        <NavLink to="/leave-management" className={navLinkClasses}>
                            <ClipboardCheckIcon />
                            <span className="ml-3">Leave Management</span>
                        </NavLink>
                    </>
                )}
            </nav>
            <div className="p-4 border-t dark:border-gray-700">
                 <div className="mb-4">
                    <p className="text-sm font-semibold text-gray-800 dark:text-white">{userProfile?.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{userProfile?.email}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{userProfile?.role}</p>
                    <div className="flex items-center mt-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-green-500 mr-2"></span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">Authenticated</span>
                    </div>
                </div>
                <div className="flex items-center space-x-2">
                    <Button variant="outline" className="w-full" onClick={handleSignOut}>
                        <LogOutIcon />
                        <span className="ml-3">Logout</span>
                    </Button>
                     <Button variant="outline" onClick={toggleTheme} className="px-3">
                        {theme === 'light' ? <MoonIcon /> : <SunIcon />}
                        <span className="sr-only">Toggle theme</span>
                    </Button>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
