import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import { Database, Plus, Edit2, Trash2, Check, X, AlertCircle } from 'lucide-react';

const AdminMasterData = () => {
  const [masterData, setMasterData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Filtering states
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Modal / Form States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Form Fields
  const [selectedItem, setSelectedItem] = useState(null);
  const [category, setCategory] = useState('PAYMENT_MODE');
  const [value, setValue] = useState('');
  const [isActive, setIsActive] = useState(true);

  const fetchMasterData = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listMasterData(selectedCategory === 'ALL' ? null : selectedCategory);
      setMasterData(data);
    } catch (err) {
      setError('Failed to fetch system master data lookup tables.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMasterData();
  }, [selectedCategory]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    try {
      await adminApi.createMasterData({
        category,
        value,
        is_active: isActive
      });
      setInfo('Master data entry created successfully.');
      setShowCreateModal(false);
      resetForm();
      fetchMasterData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create entry.');
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    try {
      await adminApi.updateMasterData(selectedItem.id, {
        category,
        value,
        is_active: isActive
      });
      setInfo('Master data entry updated successfully.');
      setShowEditModal(false);
      resetForm();
      fetchMasterData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update entry.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this master data lookup item?')) return;
    setError('');
    setInfo('');
    try {
      await adminApi.deleteMasterData(id);
      setInfo('Master data lookup entry deleted successfully.');
      fetchMasterData();
    } catch (err) {
      setError('Failed to delete entry. It may be referenced in historical claims.');
    }
  };

  const handleToggle = async (item) => {
    setError('');
    setInfo('');
    try {
      await adminApi.updateMasterData(item.id, {
        category: item.category,
        value: item.value,
        is_active: !item.is_active
      });
      setInfo(item.is_active ? 'Lookup item deactivated.' : 'Lookup item activated.');
      fetchMasterData();
    } catch (err) {
      setError('Failed to toggle lookup item state.');
    }
  };

  const openEditModal = (item) => {
    setSelectedItem(item);
    setCategory(item.category);
    setValue(item.value);
    setIsActive(item.is_active);
    setShowEditModal(true);
  };

  const resetForm = () => {
    setSelectedItem(null);
    setCategory('PAYMENT_MODE');
    setValue('');
    setIsActive(true);
  };

  return (
    <div className="container-fluid py-2 animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">Master Data Configuration</h4>
          <p className="text-muted small mb-0">Manage system-wide dropdown options and key value lookup codes representing payment channels and settlements</p>
        </div>
        <button 
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={() => { resetForm(); setShowCreateModal(true); }}
        >
          <Plus size={18} /> Add Entry
        </button>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}
      {info && <div className="alert alert-info py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#EBF5FF', color: '#1E429F' }}>{info}</div>}

      {/* Category Select Filter */}
      <div className="card border-0 shadow-sm p-3 bg-white mb-4" style={{ borderRadius: '12px', maxWidth: '300px' }}>
        <label className="form-label small text-muted">Category Filter</label>
        <select className="form-select" value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>
          <option value="ALL">All Categories</option>
          <option value="PAYMENT_MODE">Payment Modes (PAYMENT_MODE)</option>
          <option value="SETTLEMENT_TYPE">Settlement Types (SETTLEMENT_TYPE)</option>
        </select>
      </div>

      <div className="card border-0 shadow-sm bg-white" style={{ borderRadius: '16px', overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="table align-middle table-hover mb-0">
            <thead>
              <tr className="text-muted small bg-light" style={{ borderBottom: '1px solid var(--border-color)' }}>
                <th className="px-4 py-3">Category ID</th>
                <th className="py-3">Option Value</th>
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
              ) : masterData.length > 0 ? (
                masterData.map(md => (
                  <tr key={md.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td className="px-4 py-3.5 fw-bold text-dark font-monospace">
                      <div className="d-flex align-items-center gap-2">
                        <Database size={16} className="text-primary" />
                        <code>{md.category}</code>
                      </div>
                    </td>
                    <td className="py-3.5 text-dark fw-semibold">{md.value}</td>
                    <td className="py-3.5 text-center">
                      <button 
                        onClick={() => handleToggle(md)}
                        className={`btn btn-sm px-2.5 py-1 rounded-pill border-0 ${
                          md.is_active ? 'btn-success text-white' : 'btn-outline-danger'
                        }`}
                        style={{ fontSize: '0.75rem' }}
                      >
                        {md.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-end">
                      <div className="d-flex justify-content-end gap-1.5">
                        <button className="btn btn-sm btn-outline-secondary p-1 border-0 rounded-circle" onClick={() => openEditModal(md)}><Edit2 size={16} className="text-primary" /></button>
                        <button className="btn btn-sm btn-outline-secondary p-1 border-0 rounded-circle" onClick={() => handleDelete(md.id)}><Trash2 size={16} className="text-danger" /></button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="text-center py-5 text-muted small">
                    <AlertCircle size={28} className="text-muted mb-2 d-block mx-auto" />
                    No master data entries configured for this category.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE ENTRY MODAL */}
      {showCreateModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ background: 'rgba(0, 0, 0, 0.4)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2"><Plus size={20} className="text-primary" /> Create Lookup Option</h5>
                <button type="button" className="btn-close" onClick={() => setShowCreateModal(false)}></button>
              </div>
              <form onSubmit={handleCreate}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small text-muted">Lookup Category</label>
                    <select className="form-select font-monospace" required value={category} onChange={(e) => setCategory(e.target.value)}>
                      <option value="PAYMENT_MODE">PAYMENT_MODE</option>
                      <option value="SETTLEMENT_TYPE">SETTLEMENT_TYPE</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Value String</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      required 
                      value={value} 
                      onChange={(e) => setValue(e.target.value)} 
                      placeholder="e.g. UPI, CREDIT_CARD, BANK_REIMBURSEMENT" 
                    />
                  </div>
                  <div className="form-check form-switch">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="mdActiveSwitch" 
                      checked={isActive} 
                      onChange={(e) => setIsActive(e.target.checked)} 
                    />
                    <label className="form-check-label small text-muted" htmlFor="mdActiveSwitch">Set status to Active immediately</label>
                  </div>
                </div>
                <div className="modal-footer border-0 p-3 bg-light">
                  <button type="button" className="btn btn-secondary py-2 border-0 bg-transparent text-dark" onClick={() => setShowCreateModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary py-2 px-4 border-0">Save Entry</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* EDIT ENTRY MODAL */}
      {showEditModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ background: 'rgba(0, 0, 0, 0.4)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2"><Edit2 size={18} className="text-primary" /> Modify Option Value</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <form onSubmit={handleEdit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small text-muted">Lookup Category</label>
                    <select className="form-select font-monospace" required value={category} onChange={(e) => setCategory(e.target.value)}>
                      <option value="PAYMENT_MODE">PAYMENT_MODE</option>
                      <option value="SETTLEMENT_TYPE">SETTLEMENT_TYPE</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Value String</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      required 
                      value={value} 
                      onChange={(e) => setValue(e.target.value)} 
                    />
                  </div>
                  <div className="form-check form-switch">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="mdActiveEditSwitch" 
                      checked={isActive} 
                      onChange={(e) => setIsActive(e.target.checked)} 
                    />
                    <label className="form-check-label small text-muted" htmlFor="mdActiveEditSwitch">Lookup option is active</label>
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

export default AdminMasterData;
