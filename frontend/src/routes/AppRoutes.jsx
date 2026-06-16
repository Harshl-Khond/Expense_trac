import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

// Layouts
import AuthLayout from '../layouts/AuthLayout';
import DashboardLayout from '../layouts/DashboardLayout';

// Auth Pages
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import VerifyOtp from '../pages/auth/VerifyOtp';
import ForgotPassword from '../pages/auth/ForgotPassword';

// Admin Pages
import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminUsers from '../pages/admin/AdminUsers';
import AdminPendingApprovals from '../pages/admin/AdminPendingApprovals';
import AdminRoles from '../pages/admin/AdminRoles';
import AdminPermissions from '../pages/admin/AdminPermissions';
import AdminWorkflows from '../pages/admin/AdminWorkflows';
import AdminCategories from '../pages/admin/AdminCategories';
import AdminMasterData from '../pages/admin/AdminMasterData';
import AdminNotifications from '../pages/admin/AdminNotifications';
import AdminAuditLogs from '../pages/admin/AdminAuditLogs';
import AdminReports from '../pages/admin/AdminReports';
import AdminSupport from '../pages/admin/AdminSupport';
import AdminSecurity from '../pages/admin/AdminSecurity';
import AdminSettings from '../pages/admin/AdminSettings';

// Employee Pages
import EmployeeDashboard from '../pages/employee/EmployeeDashboard';
import EmployeeExpenses from '../pages/employee/EmployeeExpenses';
import EmployeeAdvances from '../pages/employee/EmployeeAdvances';
import NewRequest from '../pages/employee/NewRequest';
import NewReimbursement from '../pages/employee/NewReimbursement';
import Reports from '../pages/employee/Reports';
import Notifications from '../pages/employee/Notifications';
import Support from '../pages/employee/Support';
import Profile from '../pages/employee/Profile';
import RequestTracker from '../pages/employee/RequestTracker';

// Manager Pages
import ManagerDashboard from '../pages/manager/ManagerDashboard';
import ManagerApprovals from '../pages/manager/ManagerApprovals';
import ManagerEmployeeList from '../pages/manager/ManagerEmployeeList';
import ManagerAnalytics from '../pages/manager/ManagerAnalytics';
import ManagerAdvances from '../pages/manager/ManagerAdvances';
import ManagerReimbursements from '../pages/manager/ManagerReimbursements';
import ManagerPreApprovals from '../pages/manager/ManagerPreApprovals';
import ManagerNotifications from '../pages/manager/ManagerNotifications';

// Finance Pages
import FinanceDashboard from '../pages/finance/FinanceDashboard';
import FinancePayments from '../pages/finance/FinancePayments';
import FinanceReports from '../pages/finance/FinanceReports';
import FinanceVerification from '../pages/finance/FinanceVerification';
import FinanceBillVerification from '../pages/finance/FinanceBillVerification';
import FinanceOutstandingAdvances from '../pages/finance/FinanceOutstandingAdvances';
import FinanceClarifications from '../pages/finance/FinanceClarifications';
import FinanceCompliance from '../pages/finance/FinanceCompliance';
import FinanceActivityHistory from '../pages/finance/FinanceActivityHistory';
import FinanceApprovedExpenses from '../pages/finance/FinanceApprovedExpenses';


// Auditor Pages
import AuditorDashboard from '../pages/auditor/AuditorDashboard';
import AuditorReports from '../pages/auditor/AuditorReports';
import AuditorAuditLogs from '../pages/auditor/AuditorAuditLogs';
import AuditorReviewExpenses from '../pages/auditor/AuditorReviewExpenses';
import AuditorReviewReimbursements from '../pages/auditor/AuditorReviewReimbursements';
import AuditorReviewAdvances from '../pages/auditor/AuditorReviewAdvances';
import AuditorReviewSettlements from '../pages/auditor/AuditorReviewSettlements';
import AuditorCompliance from '../pages/auditor/AuditorCompliance';
import AuditorPayments from '../pages/auditor/AuditorPayments';
import AuditorUserActivity from '../pages/auditor/AuditorUserActivity';
import AuditorFindings from '../pages/auditor/AuditorFindings';
import AuditorNotifications from '../pages/auditor/AuditorNotifications';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Root Direct */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      {/* Employee Dashboard Routes */}
      <Route
        path="/employee"
        element={
          <ProtectedRoute allowedRoles={['EMPLOYEE']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<EmployeeDashboard />} />
        <Route path="requests" element={<NewRequest />} />
        <Route path="advances" element={<EmployeeAdvances />} />
        <Route path="reimbursements" element={<NewReimbursement />} />
        <Route path="expenses" element={<EmployeeExpenses />} />
        <Route path="reports" element={<Reports />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="support" element={<Support />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      {/* Manager Dashboard Routes */}
      <Route
        path="/manager"
        element={
          <ProtectedRoute allowedRoles={['MANAGER']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<ManagerDashboard />} />
        <Route path="approvals" element={<ManagerApprovals />} />
        <Route path="employee-list" element={<ManagerEmployeeList />} />
        <Route path="analytics" element={<ManagerAnalytics />} />
        <Route path="advances" element={<ManagerAdvances />} />
        <Route path="reimbursements" element={<ManagerReimbursements />} />
        <Route path="pre-approvals" element={<ManagerPreApprovals />} />
        <Route path="notifications" element={<ManagerNotifications />} />
      </Route>

      {/* Finance Dashboard Routes */}
      <Route
        path="/finance"
        element={
          <ProtectedRoute allowedRoles={['FINANCE']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<FinanceDashboard />} />
        <Route path="verification" element={<FinanceVerification />} />
        <Route path="payments" element={<FinancePayments />} />
        <Route path="approved" element={<FinanceApprovedExpenses />} />
        <Route path="bill-verification" element={<FinanceBillVerification />} />
        <Route path="outstanding-advances" element={<FinanceOutstandingAdvances />} />
        <Route path="clarifications" element={<FinanceClarifications />} />
        <Route path="reports" element={<FinanceReports />} />
        <Route path="compliance" element={<FinanceCompliance />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="activity-history" element={<FinanceActivityHistory />} />
        <Route path="profile" element={<Profile />} />
      </Route>



      {/* Auditor Dashboard Routes */}
      <Route
        path="/auditor"
        element={
          <ProtectedRoute allowedRoles={['AUDITOR']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<AuditorDashboard />} />
        <Route path="audit-review/expenses" element={<AuditorReviewExpenses />} />
        <Route path="audit-review/reimbursements" element={<AuditorReviewReimbursements />} />
        <Route path="audit-review/advances" element={<AuditorReviewAdvances />} />
        <Route path="audit-review/settlements" element={<AuditorReviewSettlements />} />
        <Route path="compliance" element={<AuditorCompliance />} />
        <Route path="payments" element={<AuditorPayments />} />
        <Route path="audit" element={<AuditorAuditLogs />} />
        <Route path="user-activity" element={<AuditorUserActivity />} />
        <Route path="findings" element={<AuditorFindings />} />
        <Route path="reports" element={<AuditorReports />} />
        <Route path="notifications" element={<AuditorNotifications />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      {/* Admin Dashboard Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="pending-approvals" element={<AdminPendingApprovals />} />
        <Route path="roles" element={<AdminRoles />} />
        <Route path="permissions" element={<AdminPermissions />} />
        <Route path="workflows" element={<AdminWorkflows />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="master-data" element={<AdminMasterData />} />
        <Route path="notifications" element={<AdminNotifications />} />
        <Route path="audit-logs" element={<AdminAuditLogs />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="support" element={<AdminSupport />} />
        <Route path="security" element={<AdminSecurity />} />
        <Route path="settings/company" element={<AdminSettings />} />
        <Route path="settings/authentication" element={<AdminSettings />} />
        <Route path="settings/email" element={<AdminSettings />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
