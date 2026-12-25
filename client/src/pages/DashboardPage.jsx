import { useEffect, useState } from 'react';
import {
  Users,
  UserPlus,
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
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../services/api';
import StatCard from '../components/common/StatCard';

const COLORS = ['#6366F1', '#06B6D4', '#22C55E', '#F59E0B', '#EF4444'];

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard')
      .then((res) => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-[#94A3B8] py-12 text-center">Loading dashboard metrics...</div>;
  }

  if (!data) {
    return <div className="text-[#EF4444] py-12 text-center">Failed to load dashboard data.</div>;
  }

  const { kpis, lowStockProducts, monthlySales, monthlyExpenses, salesByCategory, attendanceOverview, recentTransactions, recentActivities } = data;

  const revenueVsExpense = monthlySales.map((m) => {
    const exp = monthlyExpenses.find((e) => e.month === m.month);
    return {
      month: m.month,
      revenue: Number(m.revenue),
      expenses: Number(exp?.expenses || 0),
    };
  });

  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#F8FAFC]">Executive Dashboard</h1>
        <p className="text-sm text-[#94A3B8] mt-1">Real-time overview of your enterprise operations</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Employees" value={kpis.totalEmployees} icon={Users} accent="indigo" />
        <StatCard title="Customers" value={kpis.totalCustomers} icon={UserPlus} accent="cyan" />
        <StatCard title="Products" value={kpis.totalProducts} icon={Package} accent="indigo" />
        <StatCard title="Sales Orders" value={kpis.totalSales} icon={ShoppingCart} accent="green" />
        <StatCard title="Purchases" value={kpis.totalPurchases} icon={ShoppingBag} accent="amber" />
        <StatCard title="Total Revenue" value={fmt(kpis.totalRevenue)} icon={TrendingUp} accent="green" />
        <StatCard title="Total Expenses" value={fmt(kpis.totalExpenses)} icon={TrendingDown} accent="red" />
        <StatCard title="Net Profit" value={fmt(kpis.netProfit)} icon={DollarSign} accent={kpis.netProfit >= 0 ? 'green' : 'red'} />
        <StatCard title="Pending Invoices" value={kpis.pendingInvoices} icon={FileWarning} accent="amber" />
        <StatCard title="Low Stock Items" value={kpis.lowStockCount} icon={AlertTriangle} accent="red" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#141C2E] border border-slate-800/80 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC] mb-4">Revenue vs Expenses (Last 6 Months)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueVsExpense}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#19243A', border: '1px solid #334155', borderRadius: '12px', color: '#F8FAFC' }} />
                <Bar dataKey="revenue" name="Revenue" fill="#6366F1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#EF4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#141C2E] border border-slate-800/80 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC] mb-4">Sales by Category</h3>
          <div className="h-64">
            {salesByCategory.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-[#94A3B8]">No sales data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={salesByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {salesByCategory.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#19243A', border: '1px solid #334155', borderRadius: '12px', color: '#F8FAFC' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Monthly Sales Trend + Attendance Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#141C2E] border border-slate-800/80 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC] mb-4">Monthly Sales Trend</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySales}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#19243A', border: '1px solid #334155', borderRadius: '12px', color: '#F8FAFC' }} />
                <Area type="monotone" dataKey="revenue" stroke="#06B6D4" fill="#06B6D4" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#141C2E] border border-slate-800/80 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC] mb-4">Today's Attendance</h3>
          {attendanceOverview.length === 0 ? (
            <p className="text-sm text-[#94A3B8] py-8 text-center">No attendance marked today.</p>
          ) : (
            <div className="space-y-3">
              {attendanceOverview.map((a) => (
                <div key={a.status} className="flex items-center justify-between p-3 rounded-xl bg-[#19243A]">
                  <span className="text-sm capitalize text-[#F8FAFC]">{a.status.replace('_', ' ')}</span>
                  <span className="text-sm font-bold text-[#06B6D4]">{a.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Low Stock, Recent Transactions, Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[#141C2E] border border-slate-800/80 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC] mb-4">Low-Stock Alerts</h3>
          {lowStockProducts.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">All products are well-stocked.</p>
          ) : (
            <div className="space-y-2.5">
              {lowStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-[#19243A] border border-[#EF4444]/20">
                  <div>
                    <p className="text-sm font-medium text-[#F8FAFC]">{p.name}</p>
                    <p className="text-xs text-[#94A3B8]">{p.sku}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#EF4444]/15 text-[#EF4444] text-xs font-semibold">
                    {p.current_stock} / {p.min_stock_level}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#141C2E] border border-slate-800/80 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC] mb-4">Recent Transactions</h3>
          {recentTransactions.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">No recent transactions.</p>
          ) : (
            <div className="space-y-2.5">
              {recentTransactions.map((t) => (
                <div key={t.id} className="flex items-center justify-between p-3 rounded-xl bg-[#19243A]">
                  <div>
                    <p className="text-sm font-medium capitalize text-[#F8FAFC]">{t.reference_type.replace('_', ' ')}</p>
                    <p className="text-xs text-[#94A3B8]">{new Date(t.payment_date).toLocaleDateString()}</p>
                  </div>
                  <span className={`text-sm font-semibold ${t.payment_type === 'incoming' ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                    {t.payment_type === 'incoming' ? '+' : '-'}{fmt(t.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#141C2E] border border-slate-800/80 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC] mb-4">Recent Activities</h3>
          {recentActivities.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">No recent activities.</p>
          ) : (
            <div className="space-y-2.5">
              {recentActivities.map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-[#19243A]">
                  <p className="text-xs font-semibold text-[#06B6D4]">{a.action}</p>
                  <p className="text-xs text-[#F8FAFC] mt-0.5">{a.details}</p>
                  <p className="text-[11px] text-[#94A3B8] mt-1">{a.user_name || 'System'}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
