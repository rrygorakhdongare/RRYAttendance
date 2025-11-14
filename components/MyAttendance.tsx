import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabase';
import { Attendance, AttendanceStatus } from '../types';
import { Card } from './ui/Card';
import { Spinner } from './ui/Spinner';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';

const ChevronLeftIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>);
const ChevronRightIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>);
const CheckCircleIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-green-600 dark:text-green-400"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>);


const AttendanceDetailModal: React.FC<{ record: Attendance; onClose: () => void }> = ({ record, onClose }) => {
    return (
        <Modal title={`Details for ${record.date}`} onClose={onClose}>
            <div className="space-y-4">
                <p><strong>Status:</strong> <span className="font-semibold">{record.status}</span></p>
                {record.status === 'Present' && (
                    <div className="space-y-4">
                        <div>
                            <p className="font-semibold">Check-in:</p>
                            <p>Time: {record.check_in_time}</p>
                            {record.check_in_location && <p>Location: {record.check_in_location.latitude}, {record.check_in_location.longitude}</p>}
                            {record.check_in_photo_url && <img src={record.check_in_photo_url} alt="Check-in" className="mt-2 rounded-lg max-h-60" />}
                        </div>
                        {record.check_out_time && (
                             <div>
                                <p className="font-semibold">Check-out:</p>
                                <p>Time: {record.check_out_time}</p>
                                {record.check_out_location && <p>Location: {record.check_out_location.latitude}, {record.check_out_location.longitude}</p>}
                                {record.check_out_photo_url && <img src={record.check_out_photo_url} alt="Check-out" className="mt-2 rounded-lg max-h-60" />}
                            </div>
                        )}
                    </div>
                )}
                 <div className="text-right pt-4">
                    <Button onClick={onClose}>Close</Button>
                </div>
            </div>
        </Modal>
    );
};


const MyAttendance: React.FC = () => {
    const { userProfile } = useAuth();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [attendanceData, setAttendanceData] = useState<Map<number, Attendance>>(new Map());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedRecord, setSelectedRecord] = useState<Attendance | null>(null);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const fetchAttendance = useCallback(async () => {
        if (!userProfile) return;
        setLoading(true);
        setError(null);
        
        const firstDay = new Date(year, month, 1).toISOString().slice(0, 10);
        const lastDay = new Date(year, month + 1, 0).toISOString().slice(0, 10);

        const { data, error } = await supabase
            .from('attendance')
            .select('*')
            .eq('employee_id', userProfile.id)
            .gte('date', firstDay)
            .lte('date', lastDay);

        if (error) {
            setError(error.message);
        } else {
            // FIX: The type of `data` from Supabase is `any[] | null`. If `data` is null, it will cause a runtime error.
            // Also, `item` is of type `any`, which causes a type mismatch with the state `Map<number, Attendance>`.
            // Use optional chaining (`?.`) to handle a null `data` object gracefully.
            // Explicitly type `item` as `Attendance` to ensure the created map is correctly typed.
            const dataMap = new Map(data?.map((item: Attendance) => [new Date(item.date).getUTCDate(), item]));
            setAttendanceData(dataMap);
        }
        setLoading(false);
    }, [userProfile, year, month]);

    useEffect(() => {
        fetchAttendance();
    }, [fetchAttendance]);

    const { daysInMonth, firstDayOfMonth } = useMemo(() => {
        return {
            daysInMonth: new Date(year, month + 1, 0).getDate(),
            firstDayOfMonth: new Date(year, month, 1).getDay(),
        };
    }, [year, month]);

    const changeMonth = (offset: number) => {
        setCurrentDate(new Date(year, month + offset, 1));
    };

    const getStatusClass = (status?: AttendanceStatus) => {
        switch (status) {
            case 'Present': return 'bg-green-100 dark:bg-green-900 border-green-500';
            case 'Absent': return 'bg-red-100 dark:bg-red-900 border-red-500';
            case 'Leave': return 'bg-yellow-100 dark:bg-yellow-900 border-yellow-500';
            default: return 'bg-white dark:bg-gray-800';
        }
    };
    
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-gray-800 dark:text-white">My Attendance</h1>
            
            {error && <div className="p-4 bg-red-100 text-red-700 rounded-md">{error}</div>}

            <Card>
                <div className="flex justify-between items-center mb-4">
                    <Button variant="ghost" onClick={() => changeMonth(-1)}><ChevronLeftIcon/></Button>
                    <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-200">
                        {currentDate.toLocaleString('default', { month: 'long' })} {year}
                    </h2>
                    <Button variant="ghost" onClick={() => changeMonth(1)}><ChevronRightIcon/></Button>
                </div>

                {loading ? <div className="flex justify-center p-8"><Spinner/></div> :
                <div className="grid grid-cols-7 gap-1">
                    {weekdays.map(day => (
                        <div key={day} className="text-center font-bold text-gray-600 dark:text-gray-400 p-2">{day}</div>
                    ))}
                    {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                        <div key={`empty-${i}`}></div>
                    ))}
                    {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
                        const record = attendanceData.get(day);
                        return (
                            <div 
                                key={day} 
                                className={`h-24 p-2 border rounded-md ${getStatusClass(record?.status)} ${record ? 'cursor-pointer hover:bg-opacity-80' : ''} transition-colors`}
                                onClick={() => record && setSelectedRecord(record)}
                            >
                                <div className="font-bold text-gray-800 dark:text-white">{day}</div>
                                {record && (
                                    <div className="text-xs mt-1 flex items-center gap-1">
                                        <span>{record.status}</span>
                                        {record.status === 'Present' && record.check_out_time && <CheckCircleIcon />}
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
                }
            </Card>

            {selectedRecord && <AttendanceDetailModal record={selectedRecord} onClose={() => setSelectedRecord(null)} />}
        </div>
    );
};

export default MyAttendance;
