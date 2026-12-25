import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function ProfilePage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', { name });
      addToast('Profile updated successfully.');
    } catch (err) {
      addToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      return addToast('New passwords do not match.', 'error');
    }
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      addToast('Password changed successfully.');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      addToast(err.response?.data?.message || 'Password change failed', 'error');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#F8FAFC]">My Profile</h1>
        <p className="text-sm text-[#94A3B8]">Manage your account details and password</p>
      </div>

      <div className="bg-[#141C2E] border border-slate-800 rounded-2xl p-6">
        <h2 className="text-base font-semibold text-[#F8FAFC] mb-4">Account Information</h2>
        <form onSubmit={handleProfileUpdate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Email</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3 py-2 bg-[#090D18]/60 border border-slate-800 rounded-xl text-sm text-[#94A3B8]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Role</label>
            <span className="inline-block px-3 py-1 rounded-lg bg-[#6366F1]/20 text-[#6366F1] text-xs font-semibold">
              {user?.role_name}
            </span>
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-medium">
            Save Changes
          </button>
        </form>
      </div>

      <div className="bg-[#141C2E] border border-slate-800 rounded-2xl p-6">
        <h2 className="text-base font-semibold text-[#F8FAFC] mb-4">Change Password</h2>
        <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Current Password</label>
            <input
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={passwords.confirmPassword}
              onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
              className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-[#F8FAFC]"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#06B6D4] hover:bg-[#0891B2] text-white text-sm font-medium">
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
