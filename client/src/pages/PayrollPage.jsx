import { useEffect, useState } from 'react';
import { Plus, CheckCircle } from 'lucide-react';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function PayrollPage() {
  const [salaries, setSalaries] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ employee_id: '', pay_month: new Date().toISOString().slice(0, 7), basic_salary: '', allowances: 0, deductions: 0 });
  const { addToast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pRes, eRes] = await Promise.all([api.get('/finance/payroll'), api.get('/hr/employees')]);
      setSalaries(pRes.data.data);
      setEmployees(eRes.data.data);
    } catch {
      addToast('Failed to load payroll', 'error');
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
      await api.post('/finance/payroll', form);
      addToast('Payroll record created', 'success');
      setModalOpen(false);
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error creating payroll', 'error');
    }
  };

  const handlePay = async (id) => {
    try {
      await api.put(`/finance/payroll/${id}/pay`);
      addToast('Salary marked as paid', 'success');
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Payment failed', 'error');
    }
  };

  const columns = [
    { header: 'Month', accessor: 'pay_month' },
    { header: 'Employee', accessor: 'employee_name' },
    { header: 'Basic', accessor: 'basic_salary', render: (r) => `₹${Number(r.basic_salary).toLocaleString()}` },
    { header: 'Allowances', accessor: 'allowances', render: (r) => `₹${Number(r.allowances).toLocaleString()}` },
    { header: 'Deductions', accessor: 'deductions', render: (r) => `₹${Number(r.deductions).toLocaleString()}` },
    { header: 'Net Salary', accessor: 'net_salary', render: (r) => <span className="font-semibold text-[#06B6D4]">₹{Number(r.net_salary).toLocaleString()}</span> },
    {
      header: 'Status',
      accessor: 'payment_status',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium uppercase ${r.payment_status === 'paid' ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-[#F59E0B]/15 text-[#F59E0B]'}`}>
          {r.payment_status}
        </span>
      ),
    },
    {
      header: 'Actions',
      sortable: false,
      render: (r) => r.payment_status === 'pending' ? (
        <button onClick={() => handlePay(r.id)} className="px-2.5 py-1 rounded-lg bg-[#22C55E]/15 text-[#22C55E] hover:bg-[#22C55E]/25 text-xs flex items-center gap-1">
          <CheckCircle className="w-3.5 h-3.5" /> Pay
        </button>
      ) : '—',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Payroll</h2>
          <p className="text-sm text-[#94A3B8]">Calculate net salaries and process monthly payouts</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="px-4 py-2 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium flex items-center gap-2">
          <Plus className="w-4 h-4" /> Generate Payroll
        </button>
      </div>

      <DataTable columns={columns} data={salaries} loading={loading} searchPlaceholder="Search payroll..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Generate Payroll">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Employee</label>
            <select required value={form.employee_id} onChange={(e) => {
              const emp = employees.find((x) => String(x.id) === e.target.value);
              setForm({ ...form, employee_id: e.target.value, basic_salary: emp?.basic_salary || '' });
            }} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm">
              <option value="">Select Employee</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.first_name} {e.last_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Pay Month</label>
            <input type="month" required value={form.pay_month} onChange={(e) => setForm({ ...form, pay_month: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Basic</label>
              <input type="number" required value={form.basic_salary} onChange={(e) => setForm({ ...form, basic_salary: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Allowances</label>
              <input type="number" value={form.allowances} onChange={(e) => setForm({ ...form, allowances: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Deductions</label>
              <input type="number" value={form.deductions} onChange={(e) => setForm({ ...form, deductions: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium">
            Save Payroll
          </button>
        </form>
      </Modal>
    </div>
  );
}
