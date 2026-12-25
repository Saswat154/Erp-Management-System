import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import UsersPage from './pages/UsersPage';
import EmployeesPage from './pages/EmployeesPage';
import DepartmentsPage from './pages/DepartmentsPage';
import AttendancePage from './pages/AttendancePage';
import LeavesPage from './pages/LeavesPage';
import PayrollPage from './pages/PayrollPage';
import InventoryPage from './pages/InventoryPage';
import CustomersPage from './pages/CustomersPage';
import SuppliersPage from './pages/SuppliersPage';
import SalesPage from './pages/SalesPage';
import InvoicesPage from './pages/InvoicesPage';
import PurchasesPage from './pages/PurchasesPage';
import FinancePage from './pages/FinancePage';
import ReportsPage from './pages/ReportsPage';
import NotificationsPage from './pages/NotificationsPage';
import AuditLogsPage from './pages/AuditLogsPage';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="reports" element={<ReportsPage />} />

              <Route path="users" element={<ProtectedRoute allowedRoles={['Super Admin']}><UsersPage /></ProtectedRoute>} />
              <Route path="finance" element={<ProtectedRoute allowedRoles={['Super Admin']}><FinancePage /></ProtectedRoute>} />
              <Route path="audit-logs" element={<ProtectedRoute allowedRoles={['Super Admin']}><AuditLogsPage /></ProtectedRoute>} />

              <Route path="employees" element={<ProtectedRoute allowedRoles={['Super Admin', 'HR Manager']}><EmployeesPage /></ProtectedRoute>} />
              <Route path="departments" element={<ProtectedRoute allowedRoles={['Super Admin', 'HR Manager']}><DepartmentsPage /></ProtectedRoute>} />
              <Route path="attendance" element={<ProtectedRoute allowedRoles={['Super Admin', 'HR Manager']}><AttendancePage /></ProtectedRoute>} />
              <Route path="leaves" element={<ProtectedRoute allowedRoles={['Super Admin', 'HR Manager']}><LeavesPage /></ProtectedRoute>} />
              <Route path="payroll" element={<ProtectedRoute allowedRoles={['Super Admin', 'HR Manager']}><PayrollPage /></ProtectedRoute>} />

              <Route path="inventory" element={<ProtectedRoute allowedRoles={['Super Admin', 'Inventory Manager', 'Sales Manager']}><InventoryPage /></ProtectedRoute>} />
              <Route path="customers" element={<ProtectedRoute allowedRoles={['Super Admin', 'Sales Manager']}><CustomersPage /></ProtectedRoute>} />
              <Route path="sales" element={<ProtectedRoute allowedRoles={['Super Admin', 'Sales Manager']}><SalesPage /></ProtectedRoute>} />
              <Route path="invoices" element={<ProtectedRoute allowedRoles={['Super Admin', 'Sales Manager']}><InvoicesPage /></ProtectedRoute>} />

              <Route path="suppliers" element={<ProtectedRoute allowedRoles={['Super Admin', 'Inventory Manager']}><SuppliersPage /></ProtectedRoute>} />
              <Route path="purchases" element={<ProtectedRoute allowedRoles={['Super Admin', 'Inventory Manager']}><PurchasesPage /></ProtectedRoute>} />
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
