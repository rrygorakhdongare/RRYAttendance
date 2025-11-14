// Fix: Create Dashboard.tsx component which was missing.
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabase';
import { AttendanceStatus, Attendance } from '../types';
import { Card } from './ui/Card';
import { Spinner } from './ui/Spinner';
import { Button } from './ui/Button';
import CheckInModal from './ui/CheckInModal';
import { AttendanceChart } from './ui/AttendanceChart';

const ClockIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>);
const UserCheckIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>);
const UserXIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" y1="8" x2="22" y2="13"/><line x1="22" y1="8" x2="17" y2="13"/></svg>);
const FileTextIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>);


interface AdminDashboardStats {
    total: number;
    present: number;
    absent: number;
    leave: number;
}

const Dashboard: React.FC = () => {
    const { userProfile } = useAuth();
    const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
    const [adminStats, setAdminStats] = useState<AdminDashboardStats | null>(null);
    const [chartData, setChartData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [checkInAction, setCheckInAction] = useState<'checkin' | 'checkout' | null>(null);
    const today = new Date().toISOString().slice(0, 10);

    const fetchData = useCallback(async () => {
        if (!userProfile) return;
        setLoading(true);

        // Fetch user's attendance for today
        const { data: attendanceData, error: attendanceError } = await supabase
            .from('attendance')
            .select('*')
            .eq('employee_id', userProfile.id)
            .eq('date', today)
            .single();

        if (attendanceData) {
            setTodayAttendance(attendanceData);
        } else {
            setTodayAttendance(null);
        }
        if (attendanceError && attendanceError.code !== 'PGRST116') { // PGRST116 is "exact one row not found"
             console.error("Error fetching user attendance:", attendanceError);
        }

        // If admin, fetch company-wide stats and chart data
        if (userProfile.role === 'admin') {
            // Fetch total employees
            const { count: total, error: totalError } = await supabase.from('employees').select('*', { count: 'exact', head: true });
            if (totalError) console.error("Error fetching total employees:", totalError);

            // Fetch today's attendance for overview cards
            const { data: todayAttendances, error: todayAttendancesError } = await supabase.from('attendance').select('status').eq('date', today);
            if (todayAttendancesError) console.error("Error fetching today's attendances:", todayAttendancesError);
            
            if (todayAttendances) {
                 setAdminStats({
                    total: total || 0,
                    present: todayAttendances.filter(a => a.status === 'Present').length,
                    absent: todayAttendances.filter(a => a.status === 'Absent').length,
                    leave: todayAttendances.filter(a => a.status === 'Leave').length,
                });
            } else {
                 setAdminStats({ total: total || 0, present: 0, absent: 0, leave: 0 });
            }

            // Fetch last 7 days of attendance for the chart
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
            const { data: weeklyData, error: weeklyError } = await supabase
                .from('attendance')
                .select('date, status')
                .gte('date', sevenDaysAgo.toISOString().slice(0,10));
            
            if (weeklyError) console.error("Error fetching weekly data:", weeklyError);

            if (weeklyData) {
                const dates: { [key: string]: { Present: number, Absent: number, Leave: number } } = {};
                for (let i = 0; i < 7; i++) {
                    const d = new Date();
                    d.setDate(d.getDate() - i);
                    dates[d.toISOString().slice(0, 10)] = { Present: 0, Absent: 0, Leave: 0 };
                }

                weeklyData.forEach(record => {
                    if (dates[record.date] && record.status) {
                        dates[record.date][record.status]++;
                    }
                });

                const sortedDates = Object.keys(dates).sort((a,b) => new Date(a).getTime() - new Date(b).getTime());

                setChartData({
                    labels: sortedDates.map(d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
                    datasets: [
                        { label: 'Present', data: sortedDates.map(d => dates[d].Present), backgroundColor: 'rgba(34, 197, 94, 0.7)' },
                        { label: 'Absent', data: sortedDates.map(d => dates[d].Absent), backgroundColor: 'rgba(239, 68, 68, 0.7)' },
                        { label: 'Leave', data: sortedDates.map(d => dates[d].Leave), backgroundColor: 'rgba(234, 179, 8, 0.7)' },
                    ]
                });
            }
        }
        setLoading(false);
    }, [userProfile, today]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleActionSuccess = () => {
        setCheckInAction(null);
        fetchData();
    }
    
    if (loading) {
        return <div className="flex justify-center items-center h-full"><Spinner size="lg" /></div>;
    }

    const isCheckedIn = todayAttendance?.status === 'Present' && todayAttendance.check_in_time && !todayAttendance.check_out_time;
    const isCheckedOut = todayAttendance?.status === 'Present' && !!todayAttendance.check_out_time;
    const canCheckIn = !todayAttendance || todayAttendance.status === 'Absent' || todayAttendance.status === 'Leave';


    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Welcome, {userProfile?.name}!</h1>
            
            {userProfile?.role === 'employee' && (
            <Card>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                    <div>
                        <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-200">Your Attendance Today ({today})</h2>
                         {isCheckedIn ? (
                            <p className="text-lg text-gray-600 dark:text-gray-300">
                                Status: <span className="font-bold text-green-500">Checked In</span> at {todayAttendance.check_in_time}
                            </p>
                        ) : isCheckedOut ? (
                            <p className="text-lg text-gray-600 dark:text-gray-300">
                                Status: <span className="font-bold">Checked Out</span> | Check-in: {todayAttendance.check_in_time} | Check-out: {todayAttendance.check_out_time}
                            </p>
                        ) : (
                            <p className="text-lg text-gray-600 dark:text-gray-300">Your attendance is not marked for today.</p>
                        )}
                    </div>
                    <div className="mt-4 sm:mt-0">
                        {canCheckIn && (
                            <Button onClick={() => setCheckInAction('checkin')}>
                                <UserCheckIcon/> <span className="ml-2">Check In</span>
                            </Button>
                        )}
                         {isCheckedIn && (
                            <Button onClick={() => setCheckInAction('checkout')} variant="secondary">
                                <UserXIcon/> <span className="ml-2">Check Out</span>
                            </Button>
                        )}
                    </div>
                </div>
            </Card>
            )}

            {userProfile?.role === 'admin' && adminStats && (
                 <div className="space-y-6">
                     <div>
                        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Company Overview ({today})</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <Card>
                                <div className="flex items-center">
                                    <UserCheckIcon />
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Present</p>
                                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{adminStats.present} / {adminStats.total}</p>
                                    </div>
                                </div>
                            </Card>
                            <Card>
                                <div className="flex items-center">
                                    <UserXIcon />
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Absent</p>
                                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{adminStats.absent}</p>
                                    </div>
                                </div>
                            </Card>
                            <Card>
                                <div className="flex items-center">
                                    <FileTextIcon />
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">On Leave</p>
                                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{adminStats.leave}</p>
                                    </div>
                                </div>
                            </Card>
                        </div>
                     </div>
                     {chartData && <AttendanceChart data={chartData} />}
                 </div>
            )}
             {checkInAction && <CheckInModal action={checkInAction} onClose={() => setCheckInAction(null)} onActionSuccess={handleActionSuccess} />}
        </div>
    );
};

export default Dashboard;