import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Building2,
  CalendarCheck,
  CalendarOff,
  Package,
  UserPlus,
  Truck,
  ShoppingCart,
  ShoppingBag,
  FileText,
  Wallet,
  Banknote,
  BarChart3,
  Bell,
  ShieldAlert,
  UserCog,
  LogOut,
  Menu,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['Super Admin', 'HR Manager', 'Sales Manager', 'Inventory Manager'] },
  { to: '/users', label: 'Users', icon: UserCog, roles: ['Super Admin'] },
  { to: '/employees', label: 'Employees', icon: Users, roles: ['Super Admin', 'HR Manager'] },
  { to: '/departments', label: 'Departments', icon: Building2, roles: ['Super Admin', 'HR Manager'] },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck, roles: ['Super Admin', 'HR Manager'] },
  { to: '/leaves', label: 'Leaves', icon: CalendarOff, roles: ['Super Admin', 'HR Manager'] },
  { to: '/payroll', label: 'Payroll', icon: Banknote, roles: ['Super Admin', 'HR Manager'] },
  { to: '/inventory', label: 'Inventory', icon: Package, roles: ['Super Admin', 'Inventory Manager', 'Sales Manager'] },
  { to: '/customers', label: 'Customers', icon: UserPlus, roles: ['Super Admin', 'Sales Manager'] },
  { to: '/sales', label: 'Sales Orders', icon: ShoppingCart, roles: ['Super Admin', 'Sales Manager'] },
  { to: '/invoices', label: 'Invoices', icon: FileText, roles: ['Super Admin', 'Sales Manager'] },
  { to: '/suppliers', label: 'Suppliers', icon: Truck, roles: ['Super Admin', 'Inventory Manager'] },
  { to: '/purchases', label: 'Purchases', icon: ShoppingBag, roles: ['Super Admin', 'Inventory Manager'] },
  { to: '/finance', label: 'Finance', icon: Wallet, roles: ['Super Admin'] },
  { to: '/reports', label: 'Reports', icon: BarChart3, roles: ['Super Admin', 'HR Manager', 'Sales Manager', 'Inventory Manager'] },
  { to: '/notifications', label: 'Notifications', icon: Bell, roles: ['Super Admin', 'HR Manager', 'Sales Manager', 'Inventory Manager'] },
  { to: '/audit-logs', label: 'Audit Logs', icon: ShieldAlert, roles: ['Super Admin'] },
  { to: '/profile', label: 'My Profile', icon: UserCheck, roles: ['Super Admin', 'HR Manager', 'Sales Manager', 'Inventory Manager'] },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    api
      .get('/notifications')
      .then((res) => {
        const unread = (res.data.data || []).filter((n) => !n.is_read).length;
        setUnreadCount(unread);
      })
      .catch(() => {});
  }, []);

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user?.role_name));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#090D18] text-[#F8FAFC] flex">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 bg-[#0D1322] border-r border-slate-800/80 flex flex-col transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80">
          {!collapsed && (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#6366F1] flex items-center justify-center font-bold text-white">
                N
              </div>
              <span className="font-bold text-lg tracking-tight text-white">Nexora ERP</span>
            </div>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-slate-800"
          >
            {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {visibleNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#6366F1] text-white shadow-sm'
                    : 'text-[#94A3B8] hover:text-white hover:bg-[#141C2E]'
                }`
              }
            >
              <item.icon className="w-5 h-5 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-800/80">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-[#0D1322]/80 backdrop-blur-md border-b border-slate-800/80 px-4 lg:px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm text-[#94A3B8] hidden sm:inline">
              Enterprise Resource Planning
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/notifications')}
              className="relative p-2 rounded-xl bg-[#141C2E] border border-slate-800 text-[#94A3B8] hover:text-white transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#EF4444] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <div
              onClick={() => navigate('/profile')}
              className="flex items-center gap-3 cursor-pointer pl-2 pr-3 py-1.5 rounded-xl hover:bg-[#141C2E] transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-[#6366F1]/20 border border-[#6366F1]/40 flex items-center justify-center text-sm font-bold text-[#6366F1]">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium text-[#F8FAFC] leading-none">{user?.name}</p>
                <p className="text-xs text-[#06B6D4] mt-1 leading-none">{user?.role_name}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
