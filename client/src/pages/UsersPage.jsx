import { useEffect, useState } from 'react';
import { Plus, KeyRound, Power } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import { useToast } from '../context/ToastContext';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [resetModal, setResetModal] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', role_id: '' });
  const { addToast } = useToast();

  const loadData = async () => {
    const [uRes, rRes] = await Promise.all([api.get('/users'), api.get('/users/roles')]);
    setUsers(uRes.data.data);
    setRoles(rRes.data.data);
  };

  useEffect(() => {
    loadData().catch(() => addToast('Failed to load users', 'error'));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users', form);
      addToast('User created successfully.');
      setModalOpen(false);
      setForm({ name: '', email: '', password: '', role_id: '' });
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create user', 'error');
    }
  };

  const handleToggle = async (id) => {
    try {
      const res = await api.patch(`/users/${id}/toggle-status`);
      addToast(res.data.message);
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Action failed', 'error');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/users/${resetModal.id}/reset-password`, { newPassword });
      addToast('Password reset successfully.');
      setResetModal(null);
      setNewPassword('');
    } catch (err) {
      addToast(err.response?.data?.message || 'Reset failed', 'error');
    }
  };

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    {
      key: 'role_name',
      label: 'Role',
      render: (r) => <span className="px-2.5 py-1 rounded-lg bg-[#6366F1]/15 text-[#6366F1] text-xs font-medium">{r.role_name}</span>,
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${r.is_active ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-[#EF4444]/15 text-[#EF4444]'}`}>
          {r.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (r) => (
        <div className="flex items-center gap-2">
          <button onClick={() => setResetModal(r)} title="Reset Password" className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#06B6D4]">
            <KeyRound className="w-4 h-4" />
          </button>
          <button onClick={() => handleToggle(r.id)} title="Toggle Status" className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#F59E0B]">
            <Power className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">User Management</h1>
          <p className="text-sm text-[#94A3B8]">Manage system users, roles, and access</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Add User
        </button>
      </div>

      <DataTable columns={columns} data={users} searchPlaceholder="Search users..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create New User">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Full Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Email</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Password</label>
            <input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Role</label>
            <select required value={form.role_id} onChange={(e) => setForm({ ...form, role_id: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
              <option value="">Select Role</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-semibold">
            Create User
          </button>
        </form>
      </Modal>

      <Modal isOpen={!!resetModal} onClose={() => setResetModal(null)} title={`Reset Password: ${resetModal?.name}`}>
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">New Password</label>
            <input type="password" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#06B6D4] hover:bg-[#0891B2] text-white text-sm font-semibold">
            Reset Password
          </button>
        </form>
      </Modal>
    </div>
  );
}
