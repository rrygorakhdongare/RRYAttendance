
import React, { useState } from 'react';
import { supabase } from '../services/supabase';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Spinner } from './ui/Spinner';

const Setup: React.FC<{ onSuccess: () => void }> = ({ onSuccess }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSetup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (authError) throw authError;

      if (authData.user) {
        const { error: profileError } = await supabase.from('employees').insert({
          id: authData.user.id,
          name,
          email,
          department,
          role: 'admin',
          join_date: new Date().toISOString().slice(0, 10),
        });

        if (profileError) {
            // In a real app, you might want to delete the auth user here for cleanup.
            throw new Error(`Auth account created, but profile setup failed: ${profileError.message}. Please fix this manually in your Supabase project.`);
        }

        setSuccess('Admin account created successfully! Redirecting to login...');
        setTimeout(() => {
            onSuccess();
        }, 2000);

      } else {
        throw new Error('User was not created. Please try again.');
      }
    } catch (err: any) {
      setError(err.error_description || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 dark:text-white">
          Welcome!
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
            Create the first administrator account to get started.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white dark:bg-gray-800 py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {success ? (
            <div className="text-center">
                <p className="text-green-500">{success}</p>
                <div className="flex justify-center mt-4">
                    <Spinner />
                </div>
            </div>
          ) : (
          <form className="space-y-6" onSubmit={handleSetup}>
             <Input
                id="name"
                name="name"
                label="Full Name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={loading}
              />
            <Input
              id="email"
              name="email"
              label="Email address"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
            <Input
              id="department"
              name="department"
              label="Department"
              type="text"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              disabled={loading}
            />
            <Input
              id="password"
              name="password"
              label="Password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              helpText="Must be at least 6 characters long."
            />
            <Input
              id="confirm-password"
              name="confirm-password"
              label="Confirm Password"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={loading}
            />

            {error && <p className="text-red-500 text-sm">{error}</p>}

            <div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Creating Account...' : 'Create Admin Account'}
              </Button>
            </div>
          </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Setup;
