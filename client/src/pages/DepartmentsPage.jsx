import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import { useToast } from '../context/ToastContext';

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', description: '' });
  const { addToast } = useToast();

  const loadData = () => api.get('/departments').then((res) => setDepartments(res.data.data));

  useEffect(() => {
    loadData().catch(() => addToast('Failed to load departments', 'error'));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/departments', form);
      addToast('Department created.');
      setModalOpen(false);
      setForm({ name: '', code: '', description: '' });
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create department', 'error');
    }
  };

  const columns = [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Department Name' },
    { key: 'head_name', label: 'Department Head' },
    { key: 'employee_count', label: 'Active Employees' },
    { key: 'description', label: 'Description' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Departments</h1>
          <p className="text-sm text-[#94A3B8]">Organize teams and department heads</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-medium">
          <Plus className="w-4 h-4" /> Add Department
        </button>
      </div>

      <DataTable columns={columns} data={departments} searchPlaceholder="Search departments..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="New Department">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Department Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Code (e.g. ENG, HR)</label>
            <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" rows={3} />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-semibold">
            Create Department
          </button>
        </form>
      </Modal>
    </div>
  );
}
