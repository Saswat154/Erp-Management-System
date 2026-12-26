import { useEffect, useState } from 'react';
import { Plus, KeyRound, UserX } from 'lucide-react';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role_id: '' });
  const { addToast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [uRes, rRes] = await Promise.all([api.get('/users'), api.get('/users/roles')]);
      setUsers(uRes.data.data);
      setRoles(rRes.data.data);
    } catch {
      addToast('Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users', form);
      addToast('User created successfully', 'success');
      setModalOpen(false);
      setForm({ name: '', email: '', password: '', role_id: '' });
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error creating user', 'error');
    }
  };

  const handleDeactivate = async (id) => {
    try {
      await api.delete(`/users/${id}`);
      addToast('User deactivated', 'success');
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to deactivate', 'error');
    }
  };

  const handleResetPassword = async (id) => {
    const newPassword = prompt('Enter new password (min 6 characters):');
    if (!newPassword || newPassword.length < 6) return;
    try {
      await api.put(`/users/${id}/reset-password`, { newPassword });
      addToast('Password reset successfully', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Reset failed', 'error');
    }
  };

  const columns = [
    { header: 'Name', accessor: 'name' },
    { header: 'Email', accessor: 'email' },
    {
      header: 'Role',
      accessor: 'role_name',
      render: (row) => (
        <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[#6366F1]/15 text-[#6366F1]">
          {row.role_name}
        </span>
      ),
    },
    {
      header: 'Status',
      accessor: 'is_active',
      render: (row) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${row.is_active ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-[#EF4444]/15 text-[#EF4444]'}`}>
          {row.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      header: 'Actions',
      sortable: false,
      render: (row) => (
        <div className="flex items-center gap-2">
          <button onClick={() => handleResetPassword(row.id)} title="Reset Password" className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#06B6D4]">
            <KeyRound className="w-4 h-4" />
          </button>
          {row.is_active ? (
            <button onClick={() => handleDeactivate(row.id)} title="Deactivate" className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#EF4444]">
              <UserX className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Users & Roles</h2>
          <p className="text-sm text-[#94A3B8]">Manage system access and role assignments</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add User
        </button>
      </div>

      <DataTable columns={columns} data={users} loading={loading} searchPlaceholder="Search users..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create New User">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Full Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Email</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Password</label>
            <input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Role</label>
            <select required value={form.role_id} onChange={(e) => setForm({ ...form, role_id: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm">
              <option value="">Select Role</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium">
            Create User
          </button>
        </form>
      </Modal>
    </div>
  );
}
