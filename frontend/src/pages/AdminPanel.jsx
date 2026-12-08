import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const STATUS_COLORS = {
  booked: '#2563eb',
  'in-transit': '#ea580c',
  'out-for-delivery': '#9333ea',
  delivered: '#16a34a',
  cancelled: '#64748b',
};

export default function AdminPanel() {
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);

  const [hubName, setHubName] = useState('');
  const [hubCity, setHubCity] = useState('');
  const [hubPincode, setHubPincode] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const { token, customer, logout } = useAuth();
  const navigate = useNavigate();

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ovRes, userRes, hubRes, parcelRes] = await Promise.all([
        apiRequest('/admin/overview', { token }),
        apiRequest('/admin/users', { token }),
        apiRequest('/hubs'),
        apiRequest('/admin/parcels', { token }),
      ]);
      setOverview(ovRes.overview);
      setUsers(userRes.users || []);
      setHubs(hubRes.hubs || []);
      setParcels(parcelRes.parcels || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Failed to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleRoleChange = async (userId, nextRole) => {
    setError('');
    setNotice('');
    try {
      const data = await apiRequest(`/admin/users/${userId}/role`, {
        method: 'PATCH',
        token,
        body: { role: nextRole },
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === data.user._id ? data.user : u))
      );
      setNotice(`Updated ${data.user.email} role to '${data.user.role}'.`);
    } catch (err) {
      setError(err.message || 'Unable to update user role.');
    }
  };

  const handleCreateHub = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const data = await apiRequest('/admin/hubs', {
        method: 'POST',
        token,
        body: {
          name: hubName,
          city: hubCity,
          pincode: hubPincode,
          isOperational: true,
        },
      });
      setHubs((prev) => [...prev, data.hub]);
      setHubName('');
      setHubCity('');
      setHubPincode('');
      setNotice(`Hub '${data.hub.name}' created and cache invalidated.`);
    } catch (err) {
      setError(
        err.data?.errors?.join(', ') || err.message || 'Unable to create hub.'
      );
    }
  };

  const handleToggleHub = async (hubId) => {
    setError('');
    setNotice('');
    try {
      const data = await apiRequest(`/admin/hubs/${hubId}/toggle`, {
        method: 'PATCH',
        token,
      });
      setHubs((prev) => prev.map((h) => (h._id === data.hub._id ? data.hub : h)));
      setNotice(
        `Hub '${data.hub.name}' is now ${data.hub.isOperational ? 'Operational' : 'Closed'}.`
      );
    } catch (err) {
      setError(err.message || 'Unable to toggle hub.');
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Control Center</h1>
          <p className="page-subtitle">
            Manage user roles, regional hubs, and monitor system-wide parcels & revenue.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadAdminData}>
          Refresh Overview
        </button>
      </div>

      {!loading && overview && (
        <div className="stats-row">
          <div className="stat-card" style={{ cursor: 'default' }}>
            <div className="stat-label">Total Revenue</div>
            <div className="stat-value">₹{overview.totalRevenue}</div>
          </div>
          <div className="stat-card" style={{ borderLeftColor: '#2563eb', cursor: 'default' }}>
            <div className="stat-label">Total Users</div>
            <div className="stat-value">
              {overview.totalUsers}{' '}
              <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
                ({overview.agentsCount} agents)
              </span>
            </div>
          </div>
          <div className="stat-card" style={{ borderLeftColor: '#ea580c', cursor: 'default' }}>
            <div className="stat-label">Total Parcels</div>
            <div className="stat-value">
              {overview.totalParcels}{' '}
              <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
                ({overview.deliveredParcels} delivered)
              </span>
            </div>
          </div>
          <div className="stat-card" style={{ borderLeftColor: '#16a34a', cursor: 'default' }}>
            <div className="stat-label">Operational Hubs</div>
            <div className="stat-value">
              {overview.operationalHubs} / {overview.totalHubs}
            </div>
          </div>
        </div>
      )}

      {error && <div className="alert-error">{error}</div>}
      {notice && <div className="alert-success">{notice}</div>}
      {loading && <div className="loading-banner">Loading admin controls…</div>}

      {!loading && (
        <div className="agent-dashboard-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="card">
              <h2>User & Role Management</h2>
              <p className="card-subtitle">
                Promote customers to delivery agents or manage account access roles.
              </p>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Current Role</th>
                      <th>Change Role</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => {
                      const isSelf = customer?.id === u._id;
                      return (
                        <tr key={u._id}>
                          <td><strong>{u.name}</strong></td>
                          <td>{u.email}</td>
                          <td style={{ textTransform: 'capitalize' }}>
                            <strong>{u.role}</strong>
                          </td>
                          <td>
                            <select
                              value={u.role}
                              disabled={isSelf}
                              onChange={(e) => handleRoleChange(u._id, e.target.value)}
                              style={{
                                padding: '0.38rem 0.6rem',
                                borderRadius: '6px',
                                border: '1px solid #cbd5e1',
                              }}
                            >
                              <option value="customer">customer</option>
                              <option value="agent">agent</option>
                              <option value="admin">admin</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h2>System-Wide Parcels ({parcels.length})</h2>
              <p className="card-subtitle">
                Live audit view across all customers and origin hubs.
              </p>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Tracking ID</th>
                      <th>Customer</th>
                      <th>Route</th>
                      <th>Charge</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parcels.map((p) => (
                      <tr key={p._id}>
                        <td><strong>{p.trackingId}</strong></td>
                        <td>{p.customerId?.name || 'Customer'}</td>
                        <td>
                          {p.originHubId?.city || 'Hub'} → <strong>{p.destinationCity}</strong>
                        </td>
                        <td>₹{p.charge}</td>
                        <td>
                          <span
                            className="status-pill"
                            style={{ backgroundColor: STATUS_COLORS[p.status] || '#64748b' }}
                          >
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="card">
              <h2>Add New Hub</h2>
              <p className="card-subtitle">
                Creates a hub in MongoDB and invalidates the `hubs:all` cache key.
              </p>
              <form onSubmit={handleCreateHub}>
                <div className="form-group">
                  <label htmlFor="hubName">Hub Name</label>
                  <input
                    id="hubName"
                    type="text"
                    value={hubName}
                    onChange={(e) => setHubName(e.target.value)}
                    placeholder="e.g. Rajkot West Hub"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="hubCity">City</label>
                  <input
                    id="hubCity"
                    type="text"
                    value={hubCity}
                    onChange={(e) => setHubCity(e.target.value)}
                    placeholder="e.g. Rajkot"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="hubPincode">6-Digit Pincode</label>
                  <input
                    id="hubPincode"
                    type="text"
                    maxLength={6}
                    value={hubPincode}
                    onChange={(e) => setHubPincode(e.target.value)}
                    placeholder="360001"
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  Create Hub
                </button>
              </form>
            </div>

            <div className="card">
              <h2>Hub Network ({hubs.length})</h2>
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
        </div>
      )}
    </div>
  );
}
