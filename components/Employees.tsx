import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { Employee } from '../types';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { Input } from './ui/Input';
import { Spinner } from './ui/Spinner';

const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="12" y1="5" x2="12" y2="19"/>
    <line x1="5" y1="12" x2="19" y2="12"/>
  </svg>
);

const EditIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 20h9"/>
    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
  </svg>
);

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    <line x1="10" y1="11" x2="10" y2="17"/>
    <line x1="14" y1="11" x2="14" y2="17"/>
  </svg>
);


// ------------------ FORM -------------------------

const EmployeeForm: React.FC<{
  employee: Partial<Employee> | null;
  onSave: (employee: Partial<Employee> & { password?: string }) => void;
  onCancel: () => void;
  isSaving: boolean;
}> = ({ employee, onSave, onCancel, isSaving }) => {

  const [formData, setFormData] = useState(
    employee || {
      name: '',
      email: '',
      role: 'employee',
      department: '',
      join_date: new Date().toISOString().slice(0, 10),
      password: '',
    }
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">

      <Input name="name" label="Name" value={formData.name || ''} onChange={handleChange} required />

      <Input name="email" label="Email" type="email" value={formData.email || ''} onChange={handleChange} required disabled={!!employee?.id} />

      {!employee?.id && (
        <Input
          name="password"
          label="Password"
          type="password"
          value={formData.password || ''}
          onChange={handleChange}
          required
          minLength={6}
        />
      )}

      <Input name="department" label="Department" value={formData.department || ''} onChange={handleChange} required />

      <Input name="join_date" label="Join Date" type="date" value={formData.join_date || ''} onChange={handleChange} required />

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Role</label>
        <select
          name="role"
          value={formData.role}
          onChange={handleChange}
          className="mt-1 w-full rounded-md border-gray-300 dark:bg-gray-700"
        >
          <option value="employee">employee</option>
          <option value="admin">admin</option>
        </select>
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isSaving}>{isSaving ? 'Saving...' : 'Save'}</Button>
      </div>

    </form>
  );
};


// ------------------ MAIN COMPONENT -------------------------

const Employees: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) setError(error.message);
    else setEmployees(data || []);

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);


  // ------------------ SAVE EMPLOYEE -------------------------

  const handleSaveEmployee = async (employeeData: Partial<Employee> & { password?: string }) => {
    setIsSaving(true);
    setError(null);
    let operationError: { message: string } | null = null;


    // UPDATE EMPLOYEE (DIRECT DB)
    if (editingEmployee) {
      const { error } = await supabase
        .from('employees')
        .update({
          name: employeeData.name,
          department: employeeData.department,
          join_date: employeeData.join_date,
          role: employeeData.role,
        })
        .eq('id', editingEmployee.id);

      if (error) operationError = error;
    }


    // CREATE EMPLOYEE (EDGE FUNCTION)
    else {
      try {
        // get logged-in user's JWT
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData?.session?.access_token;

        if (!accessToken) {
          operationError = { message: "Not authenticated" };
        } else {
          const response = await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-employee`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${accessToken}`,
              },
              body: JSON.stringify({
                name: employeeData.name,
                email: employeeData.email,
                password: employeeData.password,
                department: employeeData.department,
                join_date: employeeData.join_date,
                role: employeeData.role,
              }),
            }
          );

          const result = await response.json();
          if (!response.ok) operationError = { message: result.error };
        }

      } catch (err: any) {
        operationError = { message: err.message };
      }
    }


    setIsSaving(false);

    if (operationError) setError(operationError.message);
    else {
      handleCloseModal();
      fetchEmployees();
    }
  };


  // ------------------ DELETE EMPLOYEE -------------------------

  const handleDeleteEmployee = async (id: string) => {
    if (!window.confirm("Delete this employee?")) return;

    const { error } = await supabase
      .from('employees')
      .delete()
      .eq('id', id);

    if (error) setError(error.message);
    fetchEmployees();
  };


  // ------------------ UI -------------------------

  const handleOpenModal = (emp: Employee | null = null) => {
    setEditingEmployee(emp);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setEditingEmployee(null);
    setIsModalOpen(false);
  };


  return (
    <div className="space-y-6">

      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Manage Employees</h1>
        <Button onClick={() => handleOpenModal()}>
          <PlusIcon /> <span className="ml-2">Add Employee</span>
        </Button>
      </div>

      {error && <div className="p-4 bg-red-100 text-red-600 rounded">{error}</div>}

      <div className="bg-white dark:bg-gray-800 shadow rounded">
        <div className="overflow-x-auto">

          {loading ? (
            <div className="flex justify-center p-8"><Spinner /></div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium">Department</th>
                  <th className="px-6 py-3 text-left text-xs font-medium">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium">Join Date</th>
                  <th className="px-6 py-3 text-right text-xs font-medium">Actions</th>
                </tr>
              </thead>

              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {employees.map(emp => (
                  <tr key={emp.id}>
                    <td className="px-6 py-4">
                      <div className="font-semibold">{emp.name}</div>
                      <div className="text-sm text-gray-500">{emp.email}</div>
                    </td>

                    <td className="px-6 py-4">{emp.department}</td>

                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs ${
                        emp.role === 'admin' ? 'bg-indigo-100 text-indigo-800' : 'bg-gray-200 text-gray-700'
                      }`}>
                        {emp.role}
                      </span>
                    </td>

                    <td className="px-6 py-4">{emp.join_date}</td>

                    <td className="px-6 py-4 text-right space-x-2">
                      <button onClick={() => handleOpenModal(emp)} className="text-indigo-600">
                        <EditIcon />
                      </button>
                      <button onClick={() => handleDeleteEmployee(emp.id)} className="text-red-600">
                        <TrashIcon />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          )}

        </div>
      </div>

      {isModalOpen && (
        <Modal title={editingEmployee ? "Edit Employee" : "Add Employee"} onClose={handleCloseModal}>
          <EmployeeForm
            employee={editingEmployee}
            onSave={handleSaveEmployee}
            onCancel={handleCloseModal}
            isSaving={isSaving}
          />
        </Modal>
      )}

    </div>
  );
};

export default Employees;
