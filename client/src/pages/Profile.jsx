import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function Profile() {
  const { user, setUser } = useAuth();
  const { addToast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  const handleProfileSave = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/auth/profile', { name });
      setUser(res.data.user);
      localStorage.setItem('nexora_user', JSON.stringify(res.data.user));
      addToast('Profile updated', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update profile', 'error');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/change-password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      addToast('Password changed successfully', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to change password', 'error');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">My Profile</h2>
        <p className="text-sm text-[#94A3B8]">Manage your account details and password</p>
      </div>

      <div className="bg-[#141C2E] border border-slate-800 rounded-2xl p-6">
        <h3 className="text-lg font-semibold mb-4">Account Information</h3>
        <form onSubmit={handleProfileSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Email</label>
              <input
                type="text"
                disabled
                value={user?.email || ''}
                className="w-full px-3 py-2 bg-[#090D18]/50 border border-slate-800 rounded-xl text-sm text-[#94A3B8]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Role</label>
            <span className="inline-block px-3 py-1 rounded-lg text-xs font-medium bg-[#6366F1]/20 text-[#6366F1]">
              {user?.role}
            </span>
          </div>
          <button type="submit" className="px-4 py-2 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium">
            Save Profile
          </button>
        </form>
      </div>

      <div className="bg-[#141C2E] border border-slate-800 rounded-2xl p-6">
        <h3 className="text-lg font-semibold mb-4">Change Password</h3>
        <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Current Password</label>
            <input
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">New Password (min 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm"
            />
          </div>
          <button type="submit" className="px-4 py-2 bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 font-semibold rounded-xl text-sm">
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
