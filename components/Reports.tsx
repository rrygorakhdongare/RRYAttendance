import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { Employee, Attendance, AttendanceStatus } from '../types';
import { Card } from './ui/Card';
import { Spinner } from './ui/Spinner';
import { Button } from './ui/Button';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

interface ReportData {
    employee: Employee;
    attendance: { [day: number]: AttendanceStatus };
    summary: {
        Present: number;
        Absent: number;
        Leave: number;
    };
}

const FileDownIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>);

const Reports: React.FC = () => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [reportData, setReportData] = useState<ReportData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const months = useMemo(() => ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], []);


    const fetchReportData = useCallback(async () => {
        setLoading(true);
        setError(null);

        const firstDayOfMonth = new Date(year, month, 1).toISOString().slice(0, 10);
        const lastDayOfMonth = new Date(year, month + 1, 0).toISOString().slice(0, 10);
        
        try {
            const { data: employees, error: empError } = await supabase.from('employees').select('*');
            if (empError) throw empError;

            const { data: attendances, error: attError } = await supabase
                .from('attendance')
                .select('*')
                .gte('date', firstDayOfMonth)
                .lte('date', lastDayOfMonth);
            if (attError) throw attError;

            const processedData = employees.map(employee => {
                const empAttendance = attendances.filter(a => a.employee_id === employee.id);
                const attendanceMap: { [day: number]: AttendanceStatus } = {};
                empAttendance.forEach(att => {
                    const day = new Date(att.date).getUTCDate();
                    attendanceMap[day] = att.status;
                });

                const summary = {
                    Present: empAttendance.filter(a => a.status === 'Present').length,
                    Absent: empAttendance.filter(a => a.status === 'Absent').length,
                    Leave: empAttendance.filter(a => a.status === 'Leave').length,
                };
                
                return { employee, attendance: attendanceMap, summary };
            });

            setReportData(processedData);

        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }

    }, [year, month]);

    useEffect(() => {
        fetchReportData();
    }, [fetchReportData]);

    const daysInMonth = useMemo(() => new Date(year, month + 1, 0).getDate(), [year, month]);
    const dayHeaders = useMemo(() => Array.from({ length: daysInMonth }, (_, i) => (i + 1).toString()), [daysInMonth]);

    const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setCurrentDate(new Date(year, parseInt(e.target.value), 1));
    };

    const handleYearChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newYear = parseInt(e.target.value)
        if (!isNaN(newYear) && newYear > 1900 && newYear < 2100) {
           setCurrentDate(new Date(newYear, month, 1));
        }
    };
    
    const getStatusClass = (status?: AttendanceStatus) => {
        switch (status) {
            case 'Present': return 'bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200';
            case 'Absent': return 'bg-red-200 dark:bg-red-800 text-red-800 dark:text-red-200';
            case 'Leave': return 'bg-yellow-200 dark:bg-yellow-800 text-yellow-800 dark:text-yellow-200';
            default: return 'bg-gray-100 dark:bg-gray-700';
        }
    };

    const handleDownloadPDF = () => {
        const doc = new jsPDF({ orientation: 'landscape' });
        const monthName = months[month];
        const fileName = `Attendance_Report_${monthName}_${year}.pdf`;

        doc.text(`Monthly Attendance Report - ${monthName} ${year}`, 14, 16);

        const head = [['Employee', ...dayHeaders, 'P', 'A', 'L']];
        const body = reportData.map(data => [
            data.employee.name,
            ...dayHeaders.map(day => data.attendance[parseInt(day)]?.charAt(0) || '-'),
            data.summary.Present,
            data.summary.Absent,
            data.summary.Leave,
        ]);

        autoTable(doc, {
            head,
            body,
            startY: 22,
            theme: 'grid',
            headStyles: { fillColor: [75, 85, 99] }, // gray-600
            styles: { fontSize: 7, cellPadding: 1.5 },
            didParseCell: (data) => {
                if (data.section === 'body' && data.column.index > 0 && data.column.index <= daysInMonth) {
                    const cellText = data.cell.text[0];
                    if (cellText === 'P') data.cell.styles.fillColor = '#dcfce7'; // green-100
                    if (cellText === 'A') data.cell.styles.fillColor = '#fee2e2'; // red-100
                    if (cellText === 'L') data.cell.styles.fillColor = '#fef9c3'; // yellow-100
                }
            }
        });

        doc.save(fileName);
    };

    const handleDownloadExcel = () => {
        const monthName = months[month];
        const fileName = `Attendance_Report_${monthName}_${year}.xlsx`;

        const header = ['Employee', ...dayHeaders, 'Present', 'Absent', 'Leave'];
        const data = reportData.map(data => [
            data.employee.name,
            ...dayHeaders.map(day => data.attendance[parseInt(day)]?.charAt(0) || '-'),
            data.summary.Present,
            data.summary.Absent,
            data.summary.Leave,
        ]);

        const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Attendance');
        XLSX.writeFile(wb, fileName);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Monthly Report</h1>
                <div className="flex items-center gap-2 flex-wrap">
                    <select value={month} onChange={handleMonthChange} className="p-2 border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                        {months.map((m, i) => <option key={i} value={i}>{m}</option>)}
                    </select>
                    <input type="number" value={year} onChange={handleYearChange} className="p-2 w-24 border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>
                    <Button variant="outline" onClick={handleDownloadPDF} disabled={loading || reportData.length === 0}>
                        <FileDownIcon /> <span className="ml-2">PDF</span>
                    </Button>
                    <Button variant="outline" onClick={handleDownloadExcel} disabled={loading || reportData.length === 0}>
                        <FileDownIcon /> <span className="ml-2">Excel</span>
                    </Button>
                </div>
            </div>

            {error && <div className="p-4 bg-red-100 text-red-700 rounded-md">{error}</div>}

            <Card className="p-0">
                <div className="overflow-x-auto">
                    {loading ? <div className="flex justify-center p-8"><Spinner size="lg" /></div> :
                    <table className="min-w-full text-sm text-center">
                        <thead className="bg-gray-50 dark:bg-gray-700 text-xs text-gray-500 dark:text-gray-300 uppercase">
                            <tr>
                                <th className="sticky left-0 bg-gray-50 dark:bg-gray-700 px-4 py-3 text-left">Employee</th>
                                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => (
                                    <th key={day} className="px-2 py-3 w-8">{day}</th>
                                ))}
                                <th className="px-2 py-3 text-green-600">P</th>
                                <th className="px-2 py-3 text-red-600">A</th>
                                <th className="px-2 py-3 text-yellow-600">L</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                           {reportData.map(({ employee, attendance, summary }) => (
                               <tr key={employee.id}>
                                   <td className="sticky left-0 bg-white dark:bg-gray-800 px-4 py-2 text-left font-medium text-gray-900 dark:text-white whitespace-nowrap">{employee.name}</td>
                                   {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => (
                                        <td key={day} className={`py-2 ${getStatusClass(attendance[day])}`}>
                                            {attendance[day]?.charAt(0) || '-'}
                                        </td>
                                    ))}
                                    <td className="px-2 py-2 font-semibold text-green-700 dark:text-green-300">{summary.Present}</td>
                                    <td className="px-2 py-2 font-semibold text-red-700 dark:text-red-300">{summary.Absent}</td>
                                    <td className="px-2 py-2 font-semibold text-yellow-700 dark:text-yellow-300">{summary.Leave}</td>
                               </tr>
                           ))}
                        </tbody>
                    </table>
                    }
                     {!loading && reportData.length === 0 && (
                        <div className="p-8 text-center text-gray-500 dark:text-gray-400">No employee data found.</div>
                    )}
                </div>
            </Card>
        </div>
    );
};

export default Reports;