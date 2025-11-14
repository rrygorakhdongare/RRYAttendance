import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabase';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Card } from './ui/Card';

const Profile: React.FC = () => {
    const { userProfile, user } = useAuth();
    const [name, setName] = useState(userProfile?.name || '');
    const [department, setDepartment] = useState(userProfile?.department || '');
    const [loadingProfile, setLoadingProfile] = useState(false);
    const [successProfile, setSuccessProfile] = useState<string | null>(null);
    const [errorProfile, setErrorProfile] = useState<string | null>(null);

    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loadingPassword, setLoadingPassword] = useState(false);
    const [successPassword, setSuccessPassword] = useState<string | null>(null);
    const [errorPassword, setErrorPassword] = useState<string | null>(null);


    if (!userProfile) {
        return <div>Loading profile...</div>;
    }

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoadingProfile(true);
        setErrorProfile(null);
        setSuccessProfile(null);

        const { error } = await supabase
            .from('employees')
            .update({ name, department })
            .eq('id', userProfile.id);

        if (error) {
            setErrorProfile(error.message);
        } else {
            setSuccessProfile('Profile updated successfully!');
            // You might want to refresh the userProfile in the auth context here
            // For simplicity, we'll let the user know it's saved. A page refresh will show the new data in the sidebar.
        }
        setLoadingProfile(false);
    };

    const handleUpdatePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            setErrorPassword("Passwords do not match.");
            return;
        }
        if (newPassword.length < 6) {
            setErrorPassword("Password should be at least 6 characters.");
            return;
        }

        setLoadingPassword(true);
        setErrorPassword(null);
        setSuccessPassword(null);

        const { error } = await supabase.auth.updateUser({ password: newPassword });

        if (error) {
            setErrorPassword(error.message);
        } else {
            setSuccessPassword('Password updated successfully!');
            setNewPassword('');
            setConfirmPassword('');
        }
        setLoadingPassword(false);
    };


    return (
        <div className="max-w-2xl mx-auto space-y-8">
            <h1 className="text-3xl font-bold text-gray-800 dark:text-white">My Profile</h1>
            <Card>
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">Personal Information</h2>
                <form onSubmit={handleUpdateProfile} className="space-y-6">
                    <Input
                        label="Email"
                        id="email"
                        type="email"
                        value={user?.email || ''}
                        disabled
                        helpText="Email address cannot be changed."
                    />
                    <Input
                        label="Name"
                        id="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                     <Input
                        label="Department"
                        id="department"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        required
                    />
                    <Input
                        label="Role"
                        id="role"
                        value={userProfile.role}
                        disabled
                    />
                     <Input
                        label="Join Date"
                        id="join_date"
                        value={userProfile.join_date}
                        disabled
                    />

                    {errorProfile && <p className="text-sm text-red-500">{errorProfile}</p>}
                    {successProfile && <p className="text-sm text-green-500">{successProfile}</p>}

                    <div className="pt-2">
                        <Button type="submit" disabled={loadingProfile}>
                            {loadingProfile ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </div>
                </form>
            </Card>

            <Card>
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">Change Password</h2>
                <form onSubmit={handleUpdatePassword} className="space-y-6">
                     <Input
                        label="New Password"
                        id="new_password"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                    />
                     <Input
                        label="Confirm New Password"
                        id="confirm_password"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                    />

                    {errorPassword && <p className="text-sm text-red-500">{errorPassword}</p>}
                    {successPassword && <p className="text-sm text-green-500">{successPassword}</p>}

                    <div className="pt-2">
                        <Button type="submit" disabled={loadingPassword}>
                            {loadingPassword ? 'Updating...' : 'Update Password'}
                        </Button>
                    </div>
                </form>
            </Card>
        </div>
    );
};

export default Profile;