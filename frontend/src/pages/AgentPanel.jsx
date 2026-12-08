import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

export default function AgentPanel() {
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    async function loadAgentData() {
      setLoading(true);
      setError('');
      try {
        const [parcelRes, hubRes] = await Promise.all([
          apiRequest('/parcels', { token }),
          apiRequest('/hubs'),
        ]);
        if (active) {
          setParcels(parcelRes.parcels || []);
          setHubs(hubRes.hubs || []);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (active) {
          setError(err.message || 'Unable to load agent workspace.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAgentData();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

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
      setNotice(`Hub '${updated.name}' is now ${updated.isOperational ? 'Operational' : 'Closed'} (cache invalidated).`);
    } catch (err) {
      setError(err.message || 'Failed to toggle hub.');
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Agent Panel</h1>
          <p className="page-subtitle">
            Advance parcel delivery stages and manage regional hub availability.
          </p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {notice && <div className="alert-success">{notice}</div>}
      {loading && <div className="loading-banner">Loading agent tools…</div>}

      {!loading && (
        <div className="agent-grid">
          <div className="card">
            <h2>Parcel Status Updates</h2>
            <p className="card-subtitle">
              Forward-only progression: booked → in-transit → out-for-delivery → delivered
            </p>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Destination</th>
                    <th>Service</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {parcels.map((p) => {
                    const idx = FLOW.indexOf(p.status);
                    const nextStatus = idx !== -1 && idx < FLOW.length - 1 ? FLOW[idx + 1] : null;
                    return (
                      <tr key={p._id}>
                        <td><strong>{p.trackingId}</strong></td>
                        <td>{p.destinationCity}</td>
                        <td style={{ textTransform: 'capitalize' }}>{p.serviceType}</td>
                        <td><strong>{p.status}</strong></td>
                        <td>
                          {nextStatus ? (
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ padding: '0.4rem 0.75rem', fontSize: '0.82rem' }}
                              onClick={() => handleAdvanceStatus(p)}
                            >
                              Move to {nextStatus}
                            </button>
                          ) : (
                            <span style={{ color: '#64748b', fontSize: '0.84rem' }}>Final state</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h2>Hub Operations & Cache Control</h2>
            <p className="card-subtitle">
              Toggling a hub updates MongoDB and invalidates the Redis/node-cache key.
            </p>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Hub Name</th>
                    <th>City</th>
                    <th>Pincode</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {hubs.map((h) => (
                    <tr key={h._id}>
                      <td><strong>{h.name}</strong></td>
                      <td>{h.city}</td>
                      <td>{h.pincode}</td>
                      <td>
                        <strong style={{ color: h.isOperational ? '#16a34a' : '#dc2626' }}>
                          {h.isOperational ? 'Operational' : 'Closed'}
                        </strong>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={() => handleToggleHub(h._id)}
                        >
                          Toggle Status
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
