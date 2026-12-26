import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    department_id: '',
    designation: '',
    joining_date: '',
    basic_salary: '',
  });
  const { addToast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [eRes, dRes] = await Promise.all([api.get('/hr/employees'), api.get('/hr/departments')]);
      setEmployees(eRes.data.data);
      setDepartments(dRes.data.data);
    } catch {
      addToast('Failed to load employees', 'error');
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
      await api.post('/hr/employees', form);
      addToast('Employee added', 'success');
      setModalOpen(false);
      setForm({ first_name: '', last_name: '', email: '', phone: '', department_id: '', designation: '', joining_date: '', basic_salary: '' });
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error adding employee', 'error');
    }
  };

  const columns = [
    { header: 'Code', accessor: 'employee_code' },
    { header: 'Name', accessor: 'first_name', render: (r) => `${r.first_name} ${r.last_name}` },
    { header: 'Email', accessor: 'email' },
    { header: 'Department', accessor: 'department_name', render: (r) => r.department_name || '—' },
    { header: 'Designation', accessor: 'designation' },
    { header: 'Salary', accessor: 'basic_salary', render: (r) => `₹${Number(r.basic_salary).toLocaleString()}` },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => (
        <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[#22C55E]/15 text-[#22C55E] uppercase">
          {r.status}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Employees</h2>
          <p className="text-sm text-[#94A3B8]">Manage employee directory, roles, and salaries</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="px-4 py-2 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Employee
        </button>
      </div>

      <DataTable columns={columns} data={employees} loading={loading} searchPlaceholder="Search employees..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Employee">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">First Name</label>
              <input required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Last Name</label>
              <input required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Email</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Department</label>
              <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm">
                <option value="">Select Department</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Designation</label>
              <input required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Joining Date</label>
              <input type="date" required value={form.joining_date} onChange={(e) => setForm({ ...form, joining_date: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Basic Salary</label>
              <input type="number" required value={form.basic_salary} onChange={(e) => setForm({ ...form, basic_salary: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium">
            Save Employee
          </button>
        </form>
      </Modal>
    </div>
  );
}
