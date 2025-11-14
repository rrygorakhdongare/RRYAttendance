
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { Attendance as AttendanceType, Employee, AttendanceStatus } from '../types';
import { Button } from './ui/Button';
import { Spinner } from './ui/Spinner';

type AttendanceRecord = {
    employee_id: string;
    name: string;
    department: string;
    attendance_id: string | null;
    status: AttendanceStatus | null;
    check_in_time: string | null;
    check_out_time: string | null;
}

const Attendance: React.FC = () => {
    const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
    const [records, setRecords] = useState<AttendanceRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [savingStatus, setSavingStatus] = useState<{[key: string]: boolean}>({});
    const [error, setError] = useState<string | null>(null);

    const fetchAttendanceData = useCallback(async () => {
        setLoading(true);
        setError(null);

        const { data: employees, error: empError } = await supabase.from('employees').select('*');
        if (empError) {
            setError(empError.message);
            setLoading(false);
            return;
        }

        const { data: attendances, error: attError } = await supabase.from('attendance').select('*').eq('date', date);
        if (attError) {
            setError(attError.message);
            setLoading(false);
            return;
        }

        const combinedRecords = employees.map((emp: Employee) => {
            const attendance = attendances.find(att => att.employee_id === emp.id);
            return {
                employee_id: emp.id,
                name: emp.name,
                department: emp.department,
                attendance_id: attendance?.id || null,
                status: attendance?.status as AttendanceStatus | null,
                check_in_time: attendance?.check_in_time || null,
                check_out_time: attendance?.check_out_time || null,
            };
        });

        setRecords(combinedRecords);
        setLoading(false);
    }, [date]);

    useEffect(() => {
        fetchAttendanceData();
    }, [fetchAttendanceData]);

    const handleStatusChange = async (employee_id: string, newStatus: AttendanceStatus) => {
        setSavingStatus(prev => ({ ...prev, [employee_id]: true }));
        const record = records.find(r => r.employee_id === employee_id);
        if (!record) return;

        const now = new Date().toLocaleTimeString('en-US', { hour12: false });
        
        const payload: Partial<AttendanceType> = {
            employee_id: employee_id,
            date: date,
            status: newStatus,
            check_in_time: newStatus === 'Present' && !record.check_in_time ? now : record.check_in_time,
            check_out_time: record.status === 'Present' && newStatus !== 'Present' ? now : record.check_out_time,
        };

        if(newStatus !== 'Present'){
            payload.check_in_time = null;
            payload.check_out_time = null;
        }

        let error = null;
        if(record.attendance_id) {
            const { error: updateError } = await supabase.from('attendance').update(payload).eq('id', record.attendance_id);
            error = updateError;
        } else {
            const { error: insertError } = await supabase.from('attendance').insert(payload);
            error = insertError;
        }

        if(error) setError(error.message);
        
        await fetchAttendanceData();
        setSavingStatus(prev => ({ ...prev, [employee_id]: false }));
    }

    const getStatusColor = (status: string | null) => {
        switch (status) {
            case 'Present': return 'bg-green-500 hover:bg-green-600';
            case 'Absent': return 'bg-red-500 hover:bg-red-600';
            case 'Leave': return 'bg-yellow-500 hover:bg-yellow-600';
            default: return 'bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500';
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Mark Attendance</h1>
                <input 
                    type="date" 
                    value={date} 
                    onChange={e => setDate(e.target.value)}
                    className="p-2 border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
            </div>

            {error && <div className="p-4 bg-red-100 text-red-700 rounded-md">{error}</div>}
            
            <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg">
                <div className="overflow-x-auto">
                    {loading ? <div className="flex justify-center p-8"><Spinner/></div> :
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                             <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Employee</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                            </tr>
                        </thead>
                         <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {records.map(rec => (
                                <tr key={rec.employee_id}>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-gray-900 dark:text-white">{rec.name}</div>
                                        <div className="text-sm text-gray-500 dark:text-gray-400">{rec.department}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full text-white ${getStatusColor(rec.status)}`}>
                                            {rec.status || 'Not Marked'}
                                        </span>
                                        {(rec.check_in_time || rec.check_out_time) && 
                                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                {rec.check_in_time && `In: ${rec.check_in_time}`} {rec.check_out_time && `Out: ${rec.check_out_time}`}
                                            </div>
                                        }
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <div className="flex items-center space-x-2">
                                            {savingStatus[rec.employee_id] ? <Spinner size="sm"/> :
                                            <>
                                                <Button size="sm" onClick={() => handleStatusChange(rec.employee_id, 'Present')} disabled={rec.status === 'Present'} className="bg-green-500 hover:bg-green-600 disabled:bg-green-300">Present</Button>
                                                <Button size="sm" onClick={() => handleStatusChange(rec.employee_id, 'Absent')} disabled={rec.status === 'Absent'} className="bg-red-500 hover:bg-red-600 disabled:bg-red-300">Absent</Button>
                                                <Button size="sm" onClick={() => handleStatusChange(rec.employee_id, 'Leave')} disabled={rec.status === 'Leave'} className="bg-yellow-500 hover:bg-yellow-600 disabled:bg-yellow-300">Leave</Button>
                                            </>
                                            }
                                        </div>
                                    </td>
                                </tr>
                            ))}
                         </tbody>
                    </table>
                    }
                </div>
            </div>
        </div>
    );
};

export default Attendance;