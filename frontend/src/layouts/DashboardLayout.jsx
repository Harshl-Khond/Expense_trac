import React, { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/apiClient';
import { 
  LayoutDashboard, FileText, ArrowLeftRight, Receipt, Calendar, 
  FileSpreadsheet, Bell, HelpCircle, User, LogOut, Menu, X, ShieldCheck, ClipboardList, Users, CheckCircle2,
  BarChart3, Settings
} from 'lucide-react';

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 768);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    // Prevent browser-level scrolling by locking html and body height to 100% and hiding overflow
    const originalBodyOverflow = document.body.style.overflow;
    const originalBodyHeight = document.body.style.height;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    const originalHtmlHeight = document.documentElement.style.height;

    document.body.style.overflow = 'hidden';
    document.body.style.height = '100vh';
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.height = '100vh';

    return () => {
      // Restore original styles on unmount
      document.body.style.overflow = originalBodyOverflow;
      document.body.style.height = originalBodyHeight;
      document.documentElement.style.overflow = originalHtmlOverflow;
      document.documentElement.style.height = originalHtmlHeight;
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [location.pathname, isMobile]);

  useEffect(() => {
    if (user) {
      const fetchUnreadCount = async () => {
        try {
          const res = await apiClient.get('/notifications/unread');
          setUnreadCount(res.data.length);
        } catch (err) {
          console.error("Failed to fetch notification count", err);
        }
      };

      fetchUnreadCount();
      const interval = setInterval(fetchUnreadCount, 30000); // refresh every 30s
      return () => clearInterval(interval);
    }
  }, [user, location.pathname]);

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'ADMIN': return 'bg-danger text-white';
      case 'MANAGER': return 'bg-warning text-dark';
      case 'FINANCE': return 'bg-success text-white';
      case 'AUDITOR': return 'bg-info text-dark';
      default: return 'bg-primary text-white';
    }
  };

  const sidebarLinks = {
    EMPLOYEE: [
      { path: '/employee/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
      { path: '/employee/requests', label: 'Expense Requests', icon: <FileText size={20} /> },
      { path: '/employee/advances', label: 'Advance Funds', icon: <ArrowLeftRight size={20} /> },
      { path: '/employee/reimbursements', label: 'Reimbursements', icon: <Receipt size={20} /> },
      { path: '/employee/expenses', label: 'Expenses', icon: <Calendar size={20} /> },
      { path: '/employee/reports', label: 'Reports', icon: <FileSpreadsheet size={20} /> },
      { 
        path: '/employee/notifications', 
        label: 'Notifications', 
        icon: <Bell size={20} />, 
        badge: unreadCount > 0 ? unreadCount : null 
      },
      { path: '/employee/support', label: 'Support', icon: <HelpCircle size={20} /> },
      { path: '/employee/profile', label: 'Profile', icon: <User size={20} /> }
    ],

    MANAGER: [
      { path: '/manager/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
      { path: '/manager/approvals', label: 'Approvals', icon: <ClipboardList size={20} /> },
      { path: '/manager/pre-approvals', label: 'Pre-Approvals', icon: <FileText size={20} /> },
      { path: '/manager/advances', label: 'Cash Advances', icon: <ArrowLeftRight size={20} /> },
      { path: '/manager/reimbursements', label: 'Reimbursements', icon: <Receipt size={20} /> },
      { path: '/manager/analytics', label: 'Team Analytics', icon: <BarChart3 size={20} /> },
      { 
        path: '/manager/notifications', 
        label: 'Notifications', 
        icon: <Bell size={20} />, 
        badge: unreadCount > 0 ? unreadCount : null 
      },
      { path: '/manager/employee-list', label: 'Employee List', icon: <Users size={20} /> }
    ],

    FINANCE: [
      { path: '/finance/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
      { path: '/finance/verification', label: 'Verification Center', icon: <ClipboardList size={20} /> },
      { path: '/finance/payments', label: 'Payments Center', icon: <ArrowLeftRight size={20} /> },
      { path: '/finance/approved', label: 'Approved Expenses', icon: <CheckCircle2 size={20} /> },
      // { path: '/finance/bill-verification', label: 'Bill Verification', icon: <Receipt size={20} /> },
      { path: '/finance/outstanding-advances', label: 'Outstanding Advances', icon: <Calendar size={20} /> },
      { path: '/finance/clarifications', label: 'Clarification Center', icon: <HelpCircle size={20} /> },
      { path: '/finance/reports', label: 'Finance Reports', icon: <FileSpreadsheet size={20} /> },
      // { path: '/finance/compliance', label: 'Compliance & Audit', icon: <ShieldCheck size={20} /> },
      { 
        path: '/finance/notifications', 
        label: 'Notifications', 
        icon: <Bell size={20} />, 
        badge: unreadCount > 0 ? unreadCount : null 
      },
      { path: '/finance/activity-history', label: 'Activity History', icon: <ClipboardList size={20} /> },
      { path: '/finance/profile', label: 'Profile', icon: <User size={20} /> }
    ],

    AUDITOR: [
      { path: '/auditor/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
      { 
        label: 'Audit Review', 
        icon: <ClipboardList size={20} />, 
        children: [
          { path: '/auditor/audit-review/expenses', label: 'Expenses' },
          { path: '/auditor/audit-review/reimbursements', label: 'Reimbursements' },
          { path: '/auditor/audit-review/advances', label: 'Advances' },
          { path: '/auditor/audit-review/settlements', label: 'Settlements' }
        ]
      },
      { path: '/auditor/compliance', label: 'Compliance Center', icon: <ShieldCheck size={20} /> },
      { path: '/auditor/payments', label: 'Payment Audit', icon: <ArrowLeftRight size={20} /> },
      { path: '/auditor/audit', label: 'Audit Logs', icon: <ClipboardList size={20} /> },
      { path: '/auditor/user-activity', label: 'User Activity', icon: <Users size={20} /> },
      { path: '/auditor/findings', label: 'Audit Findings', icon: <CheckCircle2 size={20} /> },
      { path: '/auditor/reports', label: 'Reports', icon: <FileSpreadsheet size={20} /> },
      { 
        path: '/auditor/notifications', 
        label: 'Notifications', 
        icon: <Bell size={20} />, 
        badge: unreadCount > 0 ? unreadCount : null 
      },
      { path: '/auditor/profile', label: 'Profile', icon: <User size={20} /> }
    ],

    ADMIN: [
      { path: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
      {
        label: 'User Management',
        icon: <Users size={20} />,
        children: [
          { path: '/admin/users', label: 'Users' },
          { path: '/admin/pending-approvals', label: 'Pending Approvals' },
          { path: '/admin/roles', label: 'Roles' },
          { path: '/admin/permissions', label: 'Permissions' }
        ]
      },
      { path: '/admin/workflows', label: 'Workflow Management', icon: <ClipboardList size={20} /> },
      {
        label: 'Expense Config',
        icon: <Receipt size={20} />,
        children: [
          { path: '/admin/categories', label: 'Categories' },
          { path: '/admin/master-data', label: 'Master Data' }
        ]
      },
      { path: '/admin/notifications', label: 'Notifications', icon: <Bell size={20} /> },
      { path: '/admin/audit-logs', label: 'Audit Logs', icon: <ClipboardList size={20} /> },
      { path: '/admin/reports', label: 'Reports', icon: <FileSpreadsheet size={20} /> },
      { path: '/admin/support', label: 'Support', icon: <HelpCircle size={20} /> },
      { path: '/admin/security', label: 'Security', icon: <ShieldCheck size={20} /> },
      {
        label: 'System Settings',
        icon: <Settings size={20} />,
        children: [
          { path: '/admin/settings/company', label: 'Company' },
          { path: '/admin/settings/authentication', label: 'Authentication' },
          { path: '/admin/settings/email', label: 'Email' }
        ]
      },
      { path: '/admin/profile', label: 'Profile', icon: <User size={20} /> }
    ]
  };

  const links = sidebarLinks[user.role] || [];

  const sidebarStyles = isMobile 
    ? {
        position: 'fixed',
        top: 0,
        left: 0,
        height: '100vh',
        zIndex: 1100,
        width: '280px',
        transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
        opacity: sidebarOpen ? 1 : 0,
        transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        boxShadow: sidebarOpen ? '10px 0 30px rgba(15, 23, 42, 0.15)' : 'none'
      }
    : {
        width: sidebarOpen ? '280px' : '0px',
        opacity: sidebarOpen ? 1 : 0,
        overflow: 'hidden',
        transition: 'width 0.3s ease, opacity 0.3s ease'
      };

  return (
    <div className={`d-flex vh-100 bg-light text-dark overflow-hidden ${
      user.role === 'ADMIN' ? 'admin-theme' : user.role === 'MANAGER' ? 'manager-theme' : user.role === 'AUDITOR' ? 'auditor-theme' : ''
    }`}>
      {/* Mobile Sidebar Backdrop Scrim */}
      {isMobile && sidebarOpen && (
        <div 
          className="sidebar-backdrop" 
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(3px)',
            zIndex: 1050,
            transition: 'opacity 0.25s ease'
          }}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`sidebar flex-shrink-0 ${
          sidebarOpen ? 'sidebar-open' : 'sidebar-closed'
        }`}
        style={sidebarStyles}
      >
        <div className="d-flex align-items-center justify-content-between p-3 border-bottom border-secondary" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
          <Link to="/" className="d-flex align-items-center gap-2 text-decoration-none text-white">
            <div className="p-2 bg-white rounded text-teal" style={{ color: 'var(--primary)' }}>
              <Receipt size={20} />
            </div>
            <span className="fw-bold fs-5 tracking-wide text-white">ExpenseFlow</span>
          </Link>
          <button 
            className="btn btn-sm btn-link text-white d-md-none"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-3" style={{ maxHeight: 'calc(100vh - 70px)', overflowY: 'auto' }}>
          <div className="d-flex align-items-center gap-3 mb-4 p-2 rounded" style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div className="p-2 bg-white rounded-circle text-teal d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px', color: 'var(--primary)' }}>
              <User size={20} />
            </div>
            <div className="overflow-hidden text-white">
              <h6 className="mb-0 text-truncate fw-semibold text-white">{user.full_name}</h6>
              <span className={`badge ${getRoleBadgeColor(user.role)} mt-1`}>
                {user.role}
              </span>
            </div>
          </div>

          <nav className="nav flex-column gap-1">
            {links.map((link, idx) => {
              if (link.children) {
                // Render sub-menu!
                const isChildActive = link.children.some(child => location.pathname === child.path);
                return (
                  <div key={idx} className="mb-2">
                    <div className="d-flex align-items-center gap-3 px-3 py-2 text-white-50 small fw-bold text-uppercase mt-2" style={{ letterSpacing: '1px', fontSize: '0.75rem' }}>
                      {link.icon}
                      <span>{link.label}</span>
                    </div>
                    <div className="ps-3 flex-column d-flex gap-1 border-start ms-4" style={{ borderColor: 'rgba(255,255,255,0.15)' }}>
                      {link.children.map(child => {
                        const isSubActive = location.pathname === child.path;
                        return (
                          <Link
                            key={child.path}
                            to={child.path}
                            className={`nav-link py-1.5 px-3 rounded small transition-all ${
                              isSubActive ? 'active bg-white text-dark shadow-sm' : 'text-white-50'
                            }`}
                            style={{
                              backgroundColor: isSubActive ? 'rgba(255,255,255,0.15)' : 'transparent',
                              color: isSubActive ? '#ffffff' : 'rgba(255,255,255,0.7)',
                              textDecoration: 'none',
                              fontSize: '0.85rem'
                            }}
                          >
                            {child.label}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`nav-link d-flex align-items-center justify-content-between px-3 py-2.5 rounded transition-all ${
                    isActive 
                      ? 'active bg-white text-dark shadow-sm' 
                      : 'text-white-50 hover-bg-white-10'
                  }`}
                  style={{
                    backgroundColor: isActive ? 'rgba(255,255,255,0.15)' : 'transparent',
                    color: '#ffffff',
                    textDecoration: 'none'
                  }}
                >
                  <div className="d-flex align-items-center gap-3">
                    {link.icon}
                    <span>{link.label}</span>
                  </div>
                  {link.badge && (
                    <span className="badge bg-danger rounded-pill px-2 py-1" style={{ fontSize: '0.75rem' }}>
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
            
            <button
              onClick={handleLogout}
              className="nav-link d-flex align-items-center gap-3 px-3 py-2.5 rounded text-white-50 border-0 bg-transparent text-start w-100 mt-4 hover-bg-danger-soft"
              style={{ color: '#ffb3b3', textDecoration: 'none' }}
            >
              <LogOut size={20} style={{ color: '#ffb3b3' }} />
              <span style={{ color: '#ffb3b3' }}>Sign Out</span>
            </button>
          </nav>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="d-flex flex-column flex-grow-1 overflow-auto bg-light">
        {/* Top Header */}
        <header className="navbar navbar-expand border-bottom px-4 py-3 sticky-top" style={{ backgroundColor: '#ffffff', borderColor: 'var(--border-color)' }}>
          <div className="container-fluid p-0 d-flex justify-content-between align-items-center">
            <button 
              className="btn btn-sm btn-link text-dark p-0 d-flex align-items-center"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Menu size={22} />
            </button>

            <div className="d-flex align-items-center gap-3">
              {unreadCount > 0 && (
                <Link to={`/${user.role.toLowerCase()}/notifications`} className="position-relative p-2 text-dark hover-text-teal">
                  <Bell size={20} />
                  <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger border border-light" style={{ fontSize: '0.65rem', padding: '0.25em 0.5em' }}>
                    {unreadCount}
                  </span>
                </Link>
              )}
              <span className="text-muted small d-none d-md-inline">
                Welcome, <strong>{user.full_name}</strong>
              </span>
              <button 
                onClick={handleLogout}
                className="btn btn-sm btn-outline-danger d-flex align-items-center gap-2"
                style={{ borderRadius: '8px' }}
              >
                <LogOut size={16} />
                <span className="d-none d-sm-inline">Sign Out</span>
              </button>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-grow-1 p-4 bg-dark-workspace" style={{ backgroundColor: 'var(--bg-page)' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
