import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarCheck,
  CalendarOff,
  Package,
  UserCheck,
  Truck,
  ShoppingCart,
  ShoppingBag,
  FileText,
  Wallet,
  Banknote,
  BarChart3,
  Bell,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  UserCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['Super Admin', 'HR Manager', 'Sales Manager', 'Inventory Manager'] },
  { to: '/users', label: 'Users & Roles', icon: ShieldCheck, roles: ['Super Admin'] },
  { to: '/employees', label: 'Employees', icon: Users, roles: ['Super Admin', 'HR Manager'] },
  { to: '/departments', label: 'Departments', icon: Building2, roles: ['Super Admin', 'HR Manager'] },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck, roles: ['Super Admin', 'HR Manager'] },
  { to: '/leaves', label: 'Leave Management', icon: CalendarOff, roles: ['Super Admin', 'HR Manager'] },
  { to: '/inventory', label: 'Inventory', icon: Package, roles: ['Super Admin', 'Inventory Manager', 'Sales Manager'] },
  { to: '/customers', label: 'Customers', icon: UserCheck, roles: ['Super Admin', 'Sales Manager'] },
  { to: '/suppliers', label: 'Suppliers', icon: Truck, roles: ['Super Admin', 'Inventory Manager'] },
  { to: '/sales', label: 'Sales Orders', icon: ShoppingCart, roles: ['Super Admin', 'Sales Manager'] },
  { to: '/invoices', label: 'Invoices', icon: FileText, roles: ['Super Admin', 'Sales Manager'] },
  { to: '/purchases', label: 'Purchases', icon: ShoppingBag, roles: ['Super Admin', 'Inventory Manager'] },
  { to: '/finance', label: 'Finance & P&L', icon: Wallet, roles: ['Super Admin'] },
  { to: '/payroll', label: 'Payroll', icon: Banknote, roles: ['Super Admin', 'HR Manager'] },
  { to: '/reports', label: 'Reports & Export', icon: BarChart3, roles: ['Super Admin', 'HR Manager', 'Sales Manager', 'Inventory Manager'] },
  { to: '/notifications', label: 'Notifications', icon: Bell, roles: ['Super Admin', 'HR Manager', 'Sales Manager', 'Inventory Manager'] },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    api.get('/system/notifications')
      .then((res) => {
        const unread = (res.data.data || []).filter((n) => !n.is_read).length;
        setUnreadCount(unread);
      })
      .catch(() => {});
  }, []);

  const visibleNav = navItems.filter((item) => item.roles.includes(user?.role));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#090D18] text-[#F8FAFC] flex">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 bg-[#0D1322] border-r border-slate-800/80 flex flex-col transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80">
          {!collapsed && (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#6366F1] flex items-center justify-center font-bold text-white">
                N
              </div>
              <span className="font-bold text-lg tracking-tight">Nexora ERP</span>
            </div>
          )}
          {collapsed && (
            <div className="w-8 h-8 mx-auto rounded-lg bg-[#6366F1] flex items-center justify-center font-bold text-white">
              N
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-slate-800"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#94A3B8] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#6366F1] text-white shadow-md shadow-[#6366F1]/20'
                      : 'text-[#94A3B8] hover:text-white hover:bg-[#19243A]'
                  }`
                }
              >
                <Icon className="w-5 h-5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/80 space-y-1">
          <NavLink
            to="/profile"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive ? 'bg-[#19243A] text-white' : 'text-[#94A3B8] hover:text-white hover:bg-[#19243A]'
              }`
            }
          >
            <UserCircle className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="truncate">Profile</span>}
          </NavLink>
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
        <header className="h-16 bg-[#0D1322]/80 backdrop-blur-md border-b border-slate-800/80 px-4 lg:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm font-medium text-[#94A3B8] hidden sm:block">
              Enterprise Resource Planning
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <NavLink
              to="/notifications"
              className="relative p-2 rounded-xl text-[#94A3B8] hover:text-white hover:bg-[#19243A] transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#EF4444]" />
              )}
            </NavLink>
            <div className="flex items-center gap-3 pl-3 border-l border-slate-800">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-[#F8FAFC]">{user?.name}</p>
                <p className="text-xs text-[#06B6D4]">{user?.role}</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-[#19243A] border border-slate-700 flex items-center justify-center text-sm font-semibold text-[#6366F1]">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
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
