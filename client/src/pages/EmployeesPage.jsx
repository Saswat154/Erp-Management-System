import { useEffect, useState } from 'react';
import { Plus, Edit } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import { useToast } from '../context/ToastContext';

const EMPTY_FORM = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  department_id: '',
  designation: '',
  joining_date: new Date().toISOString().slice(0, 10),
  basic_salary: '',
  status: 'active',
};

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const { addToast } = useToast();

  const loadData = async () => {
    const [eRes, dRes] = await Promise.all([api.get('/employees'), api.get('/departments')]);
    setEmployees(eRes.data.data);
    setDepartments(dRes.data.data);
  };

  useEffect(() => {
    loadData().catch(() => addToast('Failed to load employees', 'error'));
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (emp) => {
    setEditingId(emp.id);
    setForm({
      first_name: emp.first_name,
      last_name: emp.last_name,
      email: emp.email,
      phone: emp.phone || '',
      department_id: emp.department_id || '',
      designation: emp.designation,
      joining_date: emp.joining_date?.slice(0, 10) || '',
      basic_salary: emp.basic_salary,
      status: emp.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/employees/${editingId}`, form);
        addToast('Employee updated.');
      } else {
        await api.post('/employees', form);
        addToast('Employee added.');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Operation failed', 'error');
    }
  };

  const columns = [
    { key: 'employee_code', label: 'ID' },
    { key: 'first_name', label: 'Name', render: (r) => `${r.first_name} ${r.last_name}` },
    { key: 'email', label: 'Email' },
    { key: 'department_name', label: 'Department' },
    { key: 'designation', label: 'Designation' },
    { key: 'basic_salary', label: 'Salary', render: (r) => `₹${Number(r.basic_salary).toLocaleString('en-IN')}` },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize ${r.status === 'active' ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-[#F59E0B]/15 text-[#F59E0B]'}`}>
          {r.status.replace('_', ' ')}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (r) => (
        <button onClick={() => openEdit(r)} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#06B6D4]">
          <Edit className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Employees</h1>
          <p className="text-sm text-[#94A3B8]">Manage employee profiles, departments, and salaries</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-medium">
          <Plus className="w-4 h-4" /> Add Employee
        </button>
      </div>

      <DataTable columns={columns} data={employees} searchPlaceholder="Search employees..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Employee' : 'Add Employee'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">First Name</label>
              <input required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Last Name</label>
              <input required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Email</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Department</label>
              <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Designation</label>
              <input required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Joining Date</label>
              <input type="date" required value={form.joining_date} onChange={(e) => setForm({ ...form, joining_date: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Basic Salary</label>
              <input type="number" required value={form.basic_salary} onChange={(e) => setForm({ ...form, basic_salary: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
                <option value="active">Active</option>
                <option value="on_leave">On Leave</option>
                <option value="resigned">Resigned</option>
                <option value="terminated">Terminated</option>
              </select>
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-semibold">
            {editingId ? 'Update Employee' : 'Save Employee'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
