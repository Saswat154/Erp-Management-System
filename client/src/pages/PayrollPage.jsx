import { useEffect, useState } from 'react';
import { Plus, CheckCircle } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import { useToast } from '../context/ToastContext';

export default function PayrollPage() {
  const [salaries, setSalaries] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    employee_id: '',
    pay_month: new Date().toISOString().slice(0, 7),
    basic_salary: 0,
    allowances: 0,
    deductions: 0,
  });
  const { addToast } = useToast();

  const loadData = async () => {
    const [pRes, eRes] = await Promise.all([api.get('/payroll'), api.get('/employees')]);
    setSalaries(pRes.data.data);
    setEmployees(eRes.data.data);
  };

  useEffect(() => {
    loadData().catch(() => addToast('Failed to load payroll', 'error'));
  }, []);

  const handleEmployeeSelect = (empId) => {
    const emp = employees.find((e) => String(e.id) === String(empId));
    setForm({ ...form, employee_id: empId, basic_salary: emp ? emp.basic_salary : 0 });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/payroll', form);
      addToast('Payroll record generated.');
      setModalOpen(false);
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to generate payroll', 'error');
    }
  };

  const handlePay = async (id) => {
    try {
      await api.patch(`/payroll/${id}/pay`);
      addToast('Salary marked as paid.');
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Payment failed', 'error');
    }
  };

  const columns = [
    { key: 'pay_month', label: 'Month' },
    { key: 'employee_code', label: 'Emp ID' },
    { key: 'employee_name', label: 'Employee' },
    { key: 'basic_salary', label: 'Basic', render: (r) => `₹${Number(r.basic_salary).toLocaleString('en-IN')}` },
    { key: 'allowances', label: 'Allowances', render: (r) => `₹${Number(r.allowances).toLocaleString('en-IN')}` },
    { key: 'deductions', label: 'Deductions', render: (r) => `₹${Number(r.deductions).toLocaleString('en-IN')}` },
    { key: 'net_salary', label: 'Net Salary', render: (r) => <span className="font-semibold text-[#06B6D4]">₹{Number(r.net_salary).toLocaleString('en-IN')}</span> },
    {
      key: 'payment_status',
      label: 'Status',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize ${r.payment_status === 'paid' ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-[#F59E0B]/15 text-[#F59E0B]'}`}>
          {r.payment_status}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (r) =>
        r.payment_status === 'pending' ? (
          <button onClick={() => handlePay(r.id)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#22C55E]/20 text-[#22C55E] text-xs font-medium hover:bg-[#22C55E]/30">
            <CheckCircle className="w-3.5 h-3.5" /> Pay
          </button>
        ) : (
          'Paid'
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Payroll Management</h1>
          <p className="text-sm text-[#94A3B8]">Calculate net salaries (Basic + Allowances - Deductions) and process payments</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-medium">
          <Plus className="w-4 h-4" /> Generate Payroll
        </button>
      </div>

      <DataTable columns={columns} data={salaries} searchPlaceholder="Search payroll..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Generate Monthly Payroll">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Employee</label>
            <select required value={form.employee_id} onChange={(e) => handleEmployeeSelect(e.target.value)} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
              <option value="">Select Employee</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Pay Month (YYYY-MM)</label>
            <input type="month" required value={form.pay_month} onChange={(e) => setForm({ ...form, pay_month: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Basic</label>
              <input type="number" required value={form.basic_salary} onChange={(e) => setForm({ ...form, basic_salary: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Allowances</label>
              <input type="number" value={form.allowances} onChange={(e) => setForm({ ...form, allowances: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Deductions</label>
              <input type="number" value={form.deductions} onChange={(e) => setForm({ ...form, deductions: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#19243A] flex justify-between text-sm">
            <span className="text-[#94A3B8]">Net Salary:</span>
            <span className="font-bold text-[#22C55E]">
              ₹{(Number(form.basic_salary) + Number(form.allowances) - Number(form.deductions)).toLocaleString('en-IN')}
            </span>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-semibold">
            Generate
          </button>
        </form>
      </Modal>
    </div>
  );
}
