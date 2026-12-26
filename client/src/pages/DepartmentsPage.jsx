import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', description: '' });
  const { addToast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/hr/departments');
      setDepartments(res.data.data);
    } catch {
      addToast('Failed to load departments', 'error');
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
      await api.post('/hr/departments', form);
      addToast('Department created', 'success');
      setModalOpen(false);
      setForm({ name: '', code: '', description: '' });
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error creating department', 'error');
    }
  };

  const columns = [
    { header: 'Code', accessor: 'code' },
    { header: 'Department Name', accessor: 'name' },
    { header: 'Head', accessor: 'head_name', render: (r) => r.head_name || '—' },
    { header: 'Active Employees', accessor: 'employee_count' },
    { header: 'Description', accessor: 'description', render: (r) => r.description || '—' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Departments</h2>
          <p className="text-sm text-[#94A3B8]">Organize teams and department heads</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="px-4 py-2 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Department
        </button>
      </div>

      <DataTable columns={columns} data={departments} loading={loading} searchPlaceholder="Search departments..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Department">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Department Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Code</label>
            <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="e.g. ENG" className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium">
            Save Department
          </button>
        </form>
      </Modal>
    </div>
  );
}
