
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { useAuth } from '../hooks/useAuth';
import { LeaveRequest, LeaveType } from '../types';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { Input } from './ui/Input';
import { Spinner } from './ui/Spinner';
import { Card } from './ui/Card';

const PlusIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>);

const LeaveRequestForm: React.FC<{ onSave: (data: Partial<LeaveRequest>) => void; onCancel: () => void; isSaving: boolean }> = ({ onSave, onCancel, isSaving }) => {
    const today = new Date().toISOString().slice(0, 10);
    const [formData, setFormData] = useState({
        start_date: today,
        end_date: today,
        leave_type: 'Sick' as LeaveType,
        reason: '',
    });
    const [error, setError] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (name === 'start_date' && value > formData.end_date) {
            setFormData(prev => ({ ...prev, end_date: value }));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.reason.trim()) {
            setError('Reason is required.');
            return;
        }
        onSave(formData);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input name="start_date" label="Start Date" type="date" value={formData.start_date} onChange={handleChange} min={today} required />
                <Input name="end_date" label="End Date" type="date" value={formData.end_date} onChange={handleChange} min={formData.start_date} required />
            </div>
             <div>
              <label htmlFor="leave_type" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Leave Type</label>
              <select id="leave_type" name="leave_type" value={formData.leave_type} onChange={handleChange} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white">
                  <option>Sick</option>
                  <option>Vacation</option>
                  <option>Personal</option>
                  <option>Other</option>
              </select>
            </div>
            <div>
                 <label htmlFor="reason" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Reason</label>
                <textarea id="reason" name="reason" rows={3} value={formData.reason} onChange={handleChange} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"></textarea>
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
             <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>Cancel</Button>
                <Button type="submit" disabled={isSaving}>{isSaving ? 'Submitting...' : 'Submit Request'}</Button>
            </div>
        </form>
    );
};


const LeaveRequests: React.FC = () => {
    const { userProfile } = useAuth();
    const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const fetchLeaveRequests = useCallback(async () => {
        if (!userProfile) return;
        setLoading(true);
        setError(null);
        const { data, error } = await supabase
            .from('leave_requests')
            .select('*')
            .eq('employee_id', userProfile.id)
            .order('created_at', { ascending: false });
        
        if (error) {
            setError(error.message);
        } else {
            setLeaveRequests(data || []);
        }
        setLoading(false);
    }, [userProfile]);

    useEffect(() => {
        fetchLeaveRequests();
    }, [fetchLeaveRequests]);

    const handleSaveRequest = async (requestData: Partial<LeaveRequest>) => {
        if (!userProfile) return;
        setIsSaving(true);
        setError(null);
        const { error } = await supabase
            .from('leave_requests')
            .insert({ ...requestData, employee_id: userProfile.id, status: 'Pending' });

        if(error) setError(error.message);

        setIsSaving(false);
        setIsModalOpen(false);
        fetchLeaveRequests();
    };

    const handleWithdrawRequest = async (id: string) => {
        if (window.confirm('Are you sure you want to withdraw this leave request?')) {
            setError(null);
            const { error } = await supabase.from('leave_requests').delete().eq('id', id);
            if (error) setError(error.message);
            fetchLeaveRequests();
        }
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

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white">My Leave Requests</h1>
                <Button onClick={() => setIsModalOpen(true)}>
                    <PlusIcon/>
                    <span className="ml-2">Request Leave</span>
                </Button>
            </div>

            {error && <div className="p-4 bg-red-100 text-red-700 rounded-md">{error}</div>}

            <Card className="p-0">
                <div className="overflow-x-auto">
                    {loading ? <div className="flex justify-center p-8"><Spinner/></div> :
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Date Range</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Type</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Reason</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {leaveRequests.length > 0 ? leaveRequests.map(req => (
                                <tr key={req.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{req.start_date} to {req.end_date}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{req.leave_type}</td>
                                    <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300 max-w-xs truncate">{req.reason}</td>
                                    <td className="px-6 py-4 whitespace-nowrap"><span className={getStatusBadge(req.status)}>{req.status}</span></td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                        {req.status === 'Pending' && (
                                            <Button variant="ghost" size="sm" onClick={() => handleWithdrawRequest(req.id)}>Withdraw</Button>
                                        )}
                                    </td>
                                </tr>
                            )) : (
                                <tr><td colSpan={5} className="text-center p-8 text-gray-500 dark:text-gray-400">No leave requests found.</td></tr>
                            )}
                        </tbody>
                    </table>
                    }
                </div>
            </Card>

            {isModalOpen && (
                <Modal title="New Leave Request" onClose={() => setIsModalOpen(false)}>
                    <LeaveRequestForm onSave={handleSaveRequest} onCancel={() => setIsModalOpen(false)} isSaving={isSaving} />
                </Modal>
            )}
        </div>
    );
};

export default LeaveRequests;
