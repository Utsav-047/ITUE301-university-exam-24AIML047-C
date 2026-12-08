import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const STATUS_COLORS = {
  booked: '#2563eb',
  'in-transit': '#ea580c',
  'out-for-delivery': '#9333ea',
  delivered: '#16a34a',
  cancelled: '#64748b',
};

const STATUS_FILTERS = ['All', ...FLOW, 'cancelled'];

export default function AgentPanel() {
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const loadAgentData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [parcelRes, hubRes] = await Promise.all([
        apiRequest('/parcels', { token }),
        apiRequest('/hubs'),
      ]);
      setParcels(parcelRes.parcels || []);
      setHubs(hubRes.hubs || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Unable to load agent workspace.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    loadAgentData();
  }, [loadAgentData]);

  const handleAdvanceStatus = async (parcel) => {
    const idx = FLOW.indexOf(parcel.status);
    if (idx === -1 || idx >= FLOW.length - 1) return;

    const nextStatus = FLOW[idx + 1];
    setError('');
    setNotice('');

    try {
      const data = await apiRequest(`/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus },
      });
      const updated = data.parcel;
      setParcels((prev) =>
        prev.map((p) => (p._id === updated._id ? { ...p, status: updated.status } : p))
      );
      setNotice(`Parcel ${parcel.trackingId} moved to '${updated.status}'.`);
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    }
  };

  const handleToggleHub = async (hubId) => {
    setError('');
    setNotice('');
    try {
      const data = await apiRequest(`/hubs/${hubId}`, {
        method: 'PATCH',
        token,
      });
      const updated = data.hub;
      setHubs((prev) => prev.map((h) => (h._id === updated._id ? updated : h)));
      setNotice(
        `Hub '${updated.name}' is now ${updated.isOperational ? 'Operational' : 'Closed'} (cache invalidated).`
      );
    } catch (err) {
      setError(err.message || 'Failed to toggle hub.');
    }
  };

  const filteredParcels = parcels.filter((p) => {
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.trackingId?.toLowerCase().includes(q) ||
      p.destinationCity?.toLowerCase().includes(q) ||
      p.customerId?.name?.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const bookedCount = parcels.filter((p) => p.status === 'booked').length;
  const activeCount = parcels.filter((p) =>
    ['in-transit', 'out-for-delivery'].includes(p.status)
  ).length;
  const operationalHubs = hubs.filter((h) => h.isOperational).length;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Agent Operations Dashboard</h1>
          <p className="page-subtitle">
            Advance parcel delivery stages and manage regional hub availability.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadAgentData}>
          Refresh Data
        </button>
      </div>

      {!loading && (
        <div className="stats-row">
          <button
            type="button"
            className="stat-card"
            onClick={() => setStatusFilter('All')}
          >
            <div className="stat-label">Total Parcels</div>
            <div className="stat-value">{parcels.length}</div>
          </button>
          <button
            type="button"
            className="stat-card"
            style={{ borderLeftColor: '#2563eb' }}
            onClick={() => setStatusFilter('booked')}
          >
            <div className="stat-label">Awaiting Dispatch</div>
            <div className="stat-value">{bookedCount}</div>
          </button>
          <button
            type="button"
            className="stat-card"
            style={{ borderLeftColor: '#ea580c' }}
            onClick={() => setStatusFilter('in-transit')}
          >
            <div className="stat-label">In Transit / Out</div>
            <div className="stat-value">{activeCount}</div>
          </button>
          <div className="stat-card" style={{ borderLeftColor: '#16a34a', cursor: 'default' }}>
            <div className="stat-label">Operational Hubs</div>
            <div className="stat-value">
              {operationalHubs} / {hubs.length}
            </div>
          </div>
        </div>
      )}

      {error && <div className="alert-error">{error}</div>}
      {notice && <div className="alert-success">{notice}</div>}
      {loading && <div className="loading-banner">Loading agent tools…</div>}

      {!loading && (
        <div className="agent-dashboard-grid">
          <div className="card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}
            >
              <div>
                <h2>Parcel Dispatch Queue</h2>
                <p className="card-subtitle" style={{ marginBottom: 0 }}>
                  Forward-only progression: booked → in-transit → out-for-delivery → delivered
                </p>
              </div>
              <div className="filter-controls">
                <input
                  type="text"
                  className="search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tracking, city, customer..."
                  aria-label="Search agent parcels"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter parcels by status"
                >
                  {STATUS_FILTERS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Customer</th>
                    <th>Route</th>
                    <th>Details</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredParcels.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: '#64748b' }}>
                        No parcels match the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredParcels.map((p) => {
                      const idx = FLOW.indexOf(p.status);
                      const nextStatus =
                        idx !== -1 && idx < FLOW.length - 1 ? FLOW[idx + 1] : null;
                      return (
                        <tr key={p._id}>
                          <td>
                            <strong>{p.trackingId}</strong>
                          </td>
                          <td>{p.customerId?.name || 'Customer'}</td>
                          <td>
                            {p.originHubId?.city || 'Hub'} →{' '}
                            <strong>{p.destinationCity}</strong>
                          </td>
                          <td>
                            {p.weightKg} kg ·{' '}
                            <span style={{ textTransform: 'capitalize' }}>{p.serviceType}</span>
                          </td>
                          <td>
                            <span
                              className="status-pill"
                              style={{ backgroundColor: STATUS_COLORS[p.status] || '#64748b' }}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td>
                            {nextStatus ? (
                              <button
                                type="button"
                                className="btn btn-primary"
                                style={{ padding: '0.42rem 0.78rem', fontSize: '0.82rem' }}
                                onClick={() => handleAdvanceStatus(p)}
                              >
                                Move to {nextStatus}
                              </button>
                            ) : (
                              <span style={{ color: '#64748b', fontSize: '0.84rem' }}>
                                Final state
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h2>Regional Hub Operations</h2>
            <p className="card-subtitle">
              Toggling a hub updates MongoDB and invalidates the `hubs:all` cache key.
            </p>
            <div className="hub-list">
              {hubs.map((h) => (
                <div key={h._id} className="hub-item">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{h.name}</div>
                    <div style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '0.35rem' }}>
                      {h.city} · PIN {h.pincode}
                    </div>
                    <span className={`hub-badge ${h.isOperational ? 'open' : 'closed'}`}>
                      {h.isOperational ? 'Operational' : 'Closed'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => handleToggleHub(h._id)}
                  >
                    {h.isOperational ? 'Close Hub' : 'Open Hub'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
