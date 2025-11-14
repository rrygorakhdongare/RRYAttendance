
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { LeaveRequest, LeaveRequestStatus } from '../types';
import { Button } from './ui/Button';
import { Spinner } from './ui/Spinner';
import { Card } from './ui/Card';

const LeaveManagement: React.FC = () => {
    const [requests, setRequests] = useState<LeaveRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filter, setFilter] = useState<LeaveRequestStatus | 'All'>('Pending');
    const [updating, setUpdating] = useState<{[key: string]: boolean}>({});

    const fetchRequests = useCallback(async () => {
        setLoading(true);
        setError(null);
        let query = supabase
            .from('leave_requests')
            .select('*, employees(name, department)'); // Join with employees table

        if (filter !== 'All') {
            query = query.eq('status', filter);
        }
        
        const { data, error } = await query.order('created_at', { ascending: false });

        if (error) {
            setError(error.message);
        } else {
            setRequests(data as any[] || []);
        }
        setLoading(false);
    }, [filter]);

    useEffect(() => {
        fetchRequests();
    }, [fetchRequests]);

    const handleUpdateStatus = async (request: LeaveRequest, newStatus: 'Approved' | 'Rejected') => {
        setUpdating(prev => ({ ...prev, [request.id]: true }));
        setError(null);

        // Step 1: Update the leave request status
        const { error: updateError } = await supabase
            .from('leave_requests')
            .update({ status: newStatus })
            .eq('id', request.id);

        if (updateError) {
            setError(updateError.message);
            setUpdating(prev => ({ ...prev, [request.id]: false }));
            return;
        }

        // Step 2: If approved, update attendance records
        if (newStatus === 'Approved') {
            const attendanceRecords = [];
            let currentDate = new Date(request.start_date + 'T00:00:00'); // Ensure UTC parsing
            const endDate = new Date(request.end_date + 'T00:00:00');
            
            while (currentDate <= endDate) {
                attendanceRecords.push({
                    employee_id: request.employee_id,
                    date: currentDate.toISOString().slice(0, 10),
                    status: 'Leave',
                });
                currentDate.setUTCDate(currentDate.getUTCDate() + 1);
            }

            if (attendanceRecords.length > 0) {
                 const { error: attendanceError } = await supabase
                    .from('attendance')
                    .upsert(attendanceRecords, { onConflict: 'employee_id, date' });

                if (attendanceError) {
                    setError(`Leave approved, but failed to update attendance records: ${attendanceError.message}`);
                    // Note: In a real app, you might want to handle this more gracefully, e.g., by rolling back the status update.
                }
            }
        }
        
        setUpdating(prev => ({ ...prev, [request.id]: false }));
        fetchRequests(); // Refresh the list
    };
    
    const getStatusBadge = (status: string) => {
        const baseClasses = 'px-2 inline-flex text-xs leading-5 font-semibold rounded-full';
        switch (status) {
            case 'Pending': return `${baseClasses} bg-yellow-100 text-yellow-800`;
            case 'Approved': return `${baseClasses} bg-green-100 text-green-800`;
            case 'Rejected': return `${baseClasses} bg-red-100 text-red-800`;
            default: return baseClasses;
        }
    };
    
    const FilterButton: React.FC<{ status: LeaveRequestStatus | 'All' }> = ({ status }) => (
        <Button
            variant={filter === status ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setFilter(status)}
        >
            {status}
        </Button>
    );

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Leave Management</h1>
                 <div className="flex space-x-2">
                    <FilterButton status="All" />
                    <FilterButton status="Pending" />
                    <FilterButton status="Approved" />
                    <FilterButton status="Rejected" />
                </div>
            </div>

            {error && <div className="p-4 bg-red-100 text-red-700 rounded-md">{error}</div>}

            <Card className="p-0">
                <div className="overflow-x-auto">
                    {loading ? <div className="flex justify-center p-8"><Spinner/></div> :
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                             <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Employee</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Date Range</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Reason</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                            </tr>
                        </thead>
                         <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                             {requests.length > 0 ? requests.map(req => (
                                <tr key={req.id}>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-gray-900 dark:text-white">{req.employees?.name || 'N/A'}</div>
                                        <div className="text-sm text-gray-500 dark:text-gray-400">{req.employees?.department || ''}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{req.start_date} to {req.end_date}</td>
                                    <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300 max-w-xs truncate">{req.reason}</td>
                                    <td className="px-6 py-4 whitespace-nowrap"><span className={getStatusBadge(req.status)}>{req.status}</span></td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm space-x-2">
                                        {req.status === 'Pending' && (
                                            updating[req.id] ? <Spinner size="sm"/> :
                                            <>
                                                <Button size="sm" className="bg-green-500 hover:bg-green-600" onClick={() => handleUpdateStatus(req, 'Approved')}>Approve</Button>
                                                <Button size="sm" className="bg-red-500 hover:bg-red-600" onClick={() => handleUpdateStatus(req, 'Rejected')}>Reject</Button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            )) : (
                                <tr><td colSpan={5} className="text-center p-8 text-gray-500 dark:text-gray-400">No requests match the current filter.</td></tr>
                            )}
                         </tbody>
                    </table>
                    }
                </div>
            </Card>
        </div>
    );
};

export default LeaveManagement;
