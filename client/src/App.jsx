import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import UsersPage from './pages/UsersPage';
import EmployeesPage from './pages/EmployeesPage';
import DepartmentsPage from './pages/DepartmentsPage';
import AttendancePage from './pages/AttendancePage';
import LeavesPage from './pages/LeavesPage';
import InventoryPage from './pages/InventoryPage';
import CustomersPage from './pages/CustomersPage';
import SuppliersPage from './pages/SuppliersPage';
import SalesPage from './pages/SalesPage';
import InvoicesPage from './pages/InvoicesPage';
import PurchasesPage from './pages/PurchasesPage';
import FinancePage from './pages/FinancePage';
import PayrollPage from './pages/PayrollPage';
import ReportsPage from './pages/ReportsPage';
import NotificationsPage from './pages/NotificationsPage';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-[#090D18] flex items-center justify-center text-[#94A3B8]">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="profile" element={<Profile />} />
              <Route path="users" element={<ProtectedRoute allowedRoles={['Super Admin']}><UsersPage /></ProtectedRoute>} />
              <Route path="employees" element={<ProtectedRoute allowedRoles={['Super Admin', 'HR Manager']}><EmployeesPage /></ProtectedRoute>} />
              <Route path="departments" element={<ProtectedRoute allowedRoles={['Super Admin', 'HR Manager']}><DepartmentsPage /></ProtectedRoute>} />
              <Route path="attendance" element={<ProtectedRoute allowedRoles={['Super Admin', 'HR Manager']}><AttendancePage /></ProtectedRoute>} />
              <Route path="leaves" element={<ProtectedRoute allowedRoles={['Super Admin', 'HR Manager']}><LeavesPage /></ProtectedRoute>} />
              <Route path="inventory" element={<ProtectedRoute allowedRoles={['Super Admin', 'Inventory Manager', 'Sales Manager']}><InventoryPage /></ProtectedRoute>} />
              <Route path="customers" element={<ProtectedRoute allowedRoles={['Super Admin', 'Sales Manager']}><CustomersPage /></ProtectedRoute>} />
              <Route path="suppliers" element={<ProtectedRoute allowedRoles={['Super Admin', 'Inventory Manager']}><SuppliersPage /></ProtectedRoute>} />
              <Route path="sales" element={<ProtectedRoute allowedRoles={['Super Admin', 'Sales Manager']}><SalesPage /></ProtectedRoute>} />
              <Route path="invoices" element={<ProtectedRoute allowedRoles={['Super Admin', 'Sales Manager']}><InvoicesPage /></ProtectedRoute>} />
              <Route path="purchases" element={<ProtectedRoute allowedRoles={['Super Admin', 'Inventory Manager']}><PurchasesPage /></ProtectedRoute>} />
              <Route path="finance" element={<ProtectedRoute allowedRoles={['Super Admin']}><FinancePage /></ProtectedRoute>} />
              <Route path="payroll" element={<ProtectedRoute allowedRoles={['Super Admin', 'HR Manager']}><PayrollPage /></ProtectedRoute>} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
