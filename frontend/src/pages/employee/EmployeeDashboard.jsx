import React, { useEffect, useState } from 'react';
import reportApi from '../../api/reportApi';
import { Wallet, Hourglass, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { 
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, 
  ArcElement, Title, Tooltip, Legend 
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const EmployeeDashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const data = await reportApi.getEmployeeDashboard();
        setMetrics(data);
      } catch (err) {
        setError('Failed to load dashboard metrics.');
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5">
        <div className="spinner-border text-teal" role="status">
          <span className="visually-hidden">Loading Dashboard...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  const cards = metrics?.cards || {
    total_expenses: 0,
    pending_claims: 0,
    approved_claims: 0,
    advance_requests: 0
  };

  const chartCategories = metrics?.charts?.categories || {};
  const chartMonthly = metrics?.charts?.monthly || [];

  // Monthly Expenses Chart Data
  const monthlyData = {
    labels: chartMonthly.map(m => m.month),
    datasets: [
      {
        label: 'Paid Expenses (INR)',
        data: chartMonthly.map(m => m.amount),
        backgroundColor: 'rgba(0, 136, 122, 0.6)',
        borderColor: '#00887A',
        borderWidth: 1,
        borderRadius: 6,
      }
    ]
  };

  // Category Chart Data
  const categoriesData = {
    labels: Object.keys(chartCategories).map(cat => cat.toUpperCase()),
    datasets: [
      {
        data: Object.values(chartCategories),
        backgroundColor: [
          '#00887A', // Teal
          '#FFCCBC', // Soft Peach
          '#77A6F7', // Soft Blue
          '#f59e0b', // Amber
          '#10b981', // Emerald
          '#8b5cf6'  // Violet
        ],
        borderWidth: 1,
        borderColor: '#ffffff'
      }
    ]
  };

  const hasCategoryData = Object.keys(chartCategories).length > 0;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: '#64748B' }
      }
    },
    scales: {
      x: {
        grid: { color: '#E2E8F0' },
        ticks: { color: '#64748B' }
      },
      y: {
        grid: { color: '#E2E8F0' },
        ticks: { color: '#64748B' }
      }
    }
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: '#64748B', boxWidth: 12 }
      }
    }
  };

  return (
    <div className="container-fluid py-2">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4 className="fw-bold mb-0">Employee Dashboard</h4>
        <span className="text-muted small">Real-time statistics</span>
      </div>

      {/* KPI Cards */}
      <div className="row g-4 mb-5">
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="kpi-card card p-3">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Total Reimbursed</span>
              <div className="icon-box icon-box-success" style={{ background: 'rgba(0,136,122,0.1)', color: 'var(--primary)' }}>
                <Wallet size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1">₹{cards.total_expenses.toFixed(2)}</h3>
            <span className="text-success small">Cleared Payouts</span>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="kpi-card card p-3">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Pending Claims</span>
              <div className="icon-box icon-box-warning" style={{ background: 'rgba(255,204,188,0.2)', color: '#c45b3c' }}>
                <Hourglass size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1">{cards.pending_claims}</h3>
            <span className="text-warning small">Awaiting Review</span>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="kpi-card card p-3">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Approved Claims</span>
              <div className="icon-box icon-box-primary" style={{ background: 'rgba(119,166,247,0.15)', color: 'var(--action-color)' }}>
                <CheckCircle2 size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1">{cards.approved_claims}</h3>
            <span className="text-primary small">Verified & Paid</span>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="kpi-card card p-3">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Advance Requests</span>
              <div className="icon-box icon-box-info" style={{ background: 'rgba(0,136,122,0.1)', color: 'var(--primary)' }}>
                <ArrowUpRight size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1">{cards.advance_requests}</h3>
            <span className="text-info small">Cash Requests</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="row g-4">
        <div className="col-12 col-lg-8">
          <div className="card kpi-card p-4" style={{ height: '380px' }}>
            <h6 className="fw-bold mb-4">Monthly Reimbursements (Last 6 Months)</h6>
            <div className="position-relative flex-grow-1" style={{ height: '280px' }}>
              <Bar data={monthlyData} options={chartOptions} />
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <div className="card kpi-card p-4" style={{ height: '380px' }}>
            <h6 className="fw-bold mb-4">Expense Category Breakdown</h6>
            <div className="position-relative flex-grow-1 d-flex align-items-center justify-content-center" style={{ height: '280px' }}>
              {hasCategoryData ? (
                <Doughnut data={categoriesData} options={pieOptions} />
              ) : (
                <div className="text-center text-muted small">
                  <i className="bi bi-pie-chart fs-1 mb-2 d-block"></i>
                  No category data available.<br/>Submit a paid claim to see analytics.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;
