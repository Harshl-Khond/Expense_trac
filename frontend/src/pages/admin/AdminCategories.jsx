import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import { Tag, Plus, Edit2, Check, X, AlertCircle } from 'lucide-react';

const AdminCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Modal / Form States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Form Fields
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isEnabled, setIsEnabled] = useState(true);

  const fetchCategories = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listCategories();
      setCategories(data);
    } catch (err) {
      setError('Failed to fetch expense categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    try {
      await adminApi.createCategory({
        name,
        display_name: displayName,
        is_enabled: isEnabled
      });
      setInfo('New expense category added successfully.');
      setShowCreateModal(false);
      resetForm();
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create category.');
    }
  };

  const handleEditCategory = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    try {
      await adminApi.updateCategory(selectedCategory.id, {
        name,
        display_name: displayName,
        is_enabled: isEnabled
      });
      setInfo('Expense category details updated.');
      setShowEditModal(false);
      resetForm();
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update category.');
    }
  };

  const handleToggleCategory = async (cat) => {
    setError('');
    setInfo('');
    try {
      await adminApi.updateCategory(cat.id, {
        name: cat.name,
        display_name: cat.display_name,
        is_enabled: !cat.is_enabled
      });
      setInfo(cat.is_enabled ? 'Category disabled successfully.' : 'Category enabled successfully.');
      fetchCategories();
    } catch (err) {
      setError('Failed to update category status.');
    }
  };

  const openEditModal = (cat) => {
    setSelectedCategory(cat);
    setName(cat.name);
    setDisplayName(cat.display_name);
    setIsEnabled(cat.is_enabled);
    setShowEditModal(true);
  };

  const resetForm = () => {
    setSelectedCategory(null);
    setName('');
    setDisplayName('');
    setIsEnabled(true);
  };

  return (
    <div className="container-fluid py-2 animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">Expense Category Management</h4>
          <p className="text-muted small mb-0">Configure active cost dimensions and label tags that employees can select when compiling claims</p>
        </div>
        <button 
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={() => { resetForm(); setShowCreateModal(true); }}
        >
          <Plus size={18} /> Create Category
        </button>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}
      {info && <div className="alert alert-info py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#EBF5FF', color: '#1E429F' }}>{info}</div>}

      <div className="card border-0 shadow-sm bg-white" style={{ borderRadius: '16px', overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="table align-middle table-hover mb-0">
            <thead>
              <tr className="text-muted small bg-light" style={{ borderBottom: '1px solid var(--border-color)' }}>
                <th className="px-4 py-3">Category Tag</th>
                <th className="py-3">Display Title</th>
                <th className="py-3 text-center">Status</th>
                <th className="px-4 py-3 text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="4" className="text-center py-5">
                    <div className="spinner-border text-primary spinner-border-sm" role="status"></div>
                  </td>
                </tr>
              ) : categories.length > 0 ? (
                categories.map(c => (
                  <tr key={c.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td className="px-4 py-3.5 fw-bold text-dark font-monospace">
                      <div className="d-flex align-items-center gap-2">
                        <Tag size={16} className="text-primary" />
                        <code>{c.name}</code>
                      </div>
                    </td>
                    <td className="py-3.5 text-muted small">{c.display_name}</td>
                    <td className="py-3.5 text-center">
                      <button 
                        onClick={() => handleToggleCategory(c)}
                        className={`btn btn-sm px-2.5 py-1 rounded-pill border-0 ${
                          c.is_enabled ? 'btn-success text-white' : 'btn-outline-danger'
                        }`}
                        style={{ fontSize: '0.75rem' }}
                      >
                        {c.is_enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-end">
                      <button className="btn btn-sm btn-outline-secondary p-1 border-0 rounded-circle" onClick={() => openEditModal(c)}><Edit2 size={16} className="text-primary" /></button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="text-center py-5 text-muted small">
                    <AlertCircle size={28} className="text-muted mb-2 d-block mx-auto" />
                    No expense categories configured.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE CATEGORY MODAL */}
      {showCreateModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ background: 'rgba(0, 0, 0, 0.4)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2"><Plus size={20} className="text-primary" /> Create Expense Category</h5>
                <button type="button" className="btn-close" onClick={() => setShowCreateModal(false)}></button>
              </div>
              <form onSubmit={handleCreateCategory}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small text-muted">Category Code (Unique Key)</label>
                    <input 
                      type="text" 
                      className="form-control text-uppercase font-monospace" 
                      required 
                      value={name} 
                      onChange={(e) => setName(e.target.value)} 
                      placeholder="e.g. MEDICAL_EXPENSE" 
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Display Name (Visible in forms)</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      required 
                      value={displayName} 
                      onChange={(e) => setDisplayName(e.target.value)} 
                      placeholder="e.g. Medical Reimbursement" 
                    />
                  </div>
                  <div className="form-check form-switch">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="catActiveSwitch" 
                      checked={isEnabled} 
                      onChange={(e) => setIsEnabled(e.target.checked)} 
                    />
                    <label className="form-check-label small text-muted" htmlFor="catActiveSwitch">Enable category on creation</label>
                  </div>
                </div>
                <div className="modal-footer border-0 p-3 bg-light">
                  <button type="button" className="btn btn-secondary py-2 border-0 bg-transparent text-dark" onClick={() => setShowCreateModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary py-2 px-4 border-0">Save Category</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* EDIT CATEGORY MODAL */}
      {showEditModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ background: 'rgba(0, 0, 0, 0.4)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2"><Edit2 size={18} className="text-primary" /> Modify Expense Category</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <form onSubmit={handleEditCategory}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small text-muted">Category Code</label>
                    <input type="text" className="form-control bg-light font-monospace text-uppercase" disabled value={name} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Display Name</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      required 
                      value={displayName} 
                      onChange={(e) => setDisplayName(e.target.value)} 
                      placeholder="e.g. Travel Commutes" 
                    />
                  </div>
                  <div className="form-check form-switch">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="catActiveEditSwitch" 
                      checked={isEnabled} 
                      onChange={(e) => setIsEnabled(e.target.checked)} 
                    />
                    <label className="form-check-label small text-muted" htmlFor="catActiveEditSwitch">Category is enabled</label>
                  </div>
                </div>
                <div className="modal-footer border-0 p-3 bg-light">
                  <button type="button" className="btn btn-secondary py-2 border-0 bg-transparent text-dark" onClick={() => setShowEditModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary py-2 px-4 border-0">Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCategories;
