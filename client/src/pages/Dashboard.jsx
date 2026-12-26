import { useEffect, useState } from 'react';
import {
  Users,
  UserCheck,
  Package,
  ShoppingCart,
  ShoppingBag,
  TrendingUp,
  TrendingDown,
  DollarSign,
  FileWarning,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api from '../services/api';

const COLORS = ['#6366F1', '#06B6D4', '#22C55E', '#F59E0B', '#EF4444'];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/system/dashboard')
      .then((res) => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-[#94A3B8] py-12 text-center">Loading dashboard metrics...</div>;
  }

  const kpis = data?.kpis || {};
  const cards = [
    { label: 'Total Revenue', value: `₹${Number(kpis.totalRevenue || 0).toLocaleString()}`, icon: TrendingUp, color: 'text-[#22C55E]' },
    { label: 'Total Expenses', value: `₹${Number(kpis.totalExpenses || 0).toLocaleString()}`, icon: TrendingDown, color: 'text-[#EF4444]' },
    { label: 'Net Profit', value: `₹${Number(kpis.netProfit || 0).toLocaleString()}`, icon: DollarSign, color: 'text-[#06B6D4]' },
    { label: 'Total Employees', value: kpis.totalEmployees || 0, icon: Users, color: 'text-[#6366F1]' },
    { label: 'Total Customers', value: kpis.totalCustomers || 0, icon: UserCheck, color: 'text-[#06B6D4]' },
    { label: 'Total Products', value: kpis.totalProducts || 0, icon: Package, color: 'text-[#6366F1]' },
    { label: 'Sales Orders', value: kpis.totalSales || 0, icon: ShoppingCart, color: 'text-[#22C55E]' },
    { label: 'Purchase Orders', value: kpis.totalPurchases || 0, icon: ShoppingBag, color: 'text-[#F59E0B]' },
    { label: 'Pending Invoices', value: kpis.pendingInvoices || 0, icon: FileWarning, color: 'text-[#F59E0B]' },
    { label: 'Low-Stock Items', value: kpis.lowStockCount || 0, icon: AlertTriangle, color: 'text-[#EF4444]' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#F8FAFC]">Executive Dashboard</h2>
        <p className="text-sm text-[#94A3B8]">Real-time enterprise overview from MySQL</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <div key={idx} className="bg-[#141C2E] border border-slate-800/80 rounded-2xl p-4 hover:border-slate-700 transition-colors">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#94A3B8]">{c.label}</span>
                <Icon className={`w-4 h-4 ${c.color}`} />
              </div>
              <p className="text-xl font-bold text-[#F8FAFC]">{c.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#141C2E] border border-slate-800/80 rounded-2xl p-5">
          <h3 className="text-base font-semibold mb-4">Monthly Sales Trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.monthlySales || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#0D1322', borderColor: '#334155', color: '#F8FAFC' }} />
                <Area type="monotone" dataKey="sales" stroke="#6366F1" fill="#6366F1" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#141C2E] border border-slate-800/80 rounded-2xl p-5">
          <h3 className="text-base font-semibold mb-4">Sales by Category</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data?.salesByCategory || []} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {(data?.salesByCategory || []).map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0D1322', borderColor: '#334155', color: '#F8FAFC' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#141C2E] border border-slate-800/80 rounded-2xl p-5">
          <h3 className="text-base font-semibold mb-4">Low-Stock Alerts</h3>
          <div className="space-y-3">
            {(data?.lowStockProducts || []).length === 0 ? (
              <p className="text-sm text-[#94A3B8]">All products are well stocked.</p>
            ) : (
              data.lowStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-[#19243A]/60 border border-slate-800">
                  <div>
                    <p className="text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-[#94A3B8]">{p.sku}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#EF4444]/15 text-[#EF4444]">
                    {p.current_stock} / {p.min_stock_level}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-[#141C2E] border border-slate-800/80 rounded-2xl p-5">
          <h3 className="text-base font-semibold mb-4">Recent Sales</h3>
          <div className="space-y-3">
            {(data?.recentSales || []).length === 0 ? (
              <p className="text-sm text-[#94A3B8]">No recent sales orders.</p>
            ) : (
              data.recentSales.map((s) => (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-[#19243A]/60 border border-slate-800">
                  <div>
                    <p className="text-sm font-medium">{s.order_number}</p>
                    <p className="text-xs text-[#94A3B8]">{s.customer_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-[#22C55E]">₹{Number(s.grand_total).toLocaleString()}</p>
                    <p className="text-xs text-[#94A3B8] uppercase">{s.payment_status}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
