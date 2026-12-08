import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

export default function MyParcelsPage() {
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [parcelToCancel, setParcelToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const { token, customer, logout } = useAuth();
  const navigate = useNavigate();

  const fetchParcels = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/parcels/my', { token });
      setParcels(data.parcels || data.data || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError('Unable to load your parcels. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetchParcels();
  }, [fetchParcels]);

  // Triggered by ParcelCard's onCancel(trackingId) -> opens confirmation modal
  const handleRequestCancel = (trackingId) => {
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (target) {
      setParcelToCancel(target);
    }
  };

  const handleConfirmCancel = async () => {
    if (!parcelToCancel) return;
    setCancelling(true);
    setError('');

    try {
      const data = await apiRequest(`/parcels/${parcelToCancel._id}/cancel`, {
        method: 'PATCH',
        token,
      });
      const updated = data.parcel || data.data || data;
      setParcels((prev) =>
        prev.map((p) => (p._id === updated._id ? updated : p))
      );
      setParcelToCancel(null);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Failed to cancel parcel.');
      setParcelToCancel(null);
    } finally {
      setCancelling(false);
    }
  };

  const filteredParcels = parcels.filter((p) => {
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      p.trackingId?.toLowerCase().includes(query) ||
      p.destinationCity?.toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  const bookedCount = parcels.filter((p) => p.status === 'booked').length;
  const activeTransitCount = parcels.filter((p) =>
    ['in-transit', 'out-for-delivery'].includes(p.status)
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {customer?.name ? `${customer.name}'s Parcels` : 'My Parcels'}
          </h1>
          <p className="page-subtitle">
            Monitor live shipment progress, filter by status, or cancel booked parcels.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem' }}>
          <button type="button" className="btn btn-secondary" onClick={fetchParcels}>
            Refresh
          </button>
          <Link to="/book" className="btn btn-primary">
            + Book New Parcel
          </Link>
        </div>
      </div>

      {!loading && !error && (
        <div className="stats-row">
          <button
            type="button"
            className="stat-card"
            onClick={() => setStatusFilter('All')}
          >
            <div className="stat-label">Total Shipments</div>
            <div className="stat-value">{parcels.length}</div>
          </button>
          <button
            type="button"
            className="stat-card"
            style={{ borderLeftColor: '#2563eb' }}
            onClick={() => setStatusFilter('booked')}
          >
            <div className="stat-label">Booked</div>
            <div className="stat-value">{bookedCount}</div>
          </button>
          <button
            type="button"
            className="stat-card"
            style={{ borderLeftColor: '#ea580c' }}
            onClick={() => setStatusFilter('in-transit')}
          >
            <div className="stat-label">In Transit / Out</div>
            <div className="stat-value">{activeTransitCount}</div>
          </button>
          <button
            type="button"
            className="stat-card"
            style={{ borderLeftColor: '#16a34a' }}
            onClick={() => setStatusFilter('delivered')}
          >
            <div className="stat-label">Delivered</div>
            <div className="stat-value">{deliveredCount}</div>
          </button>
        </div>
      )}

      <div className="filter-panel">
        <div style={{ fontWeight: 600, color: '#334155' }}>
          Showing {filteredParcels.length} of {parcels.length} parcels
        </div>
        <div className="filter-controls">
          <input
            type="text"
            className="search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tracking ID or city..."
            aria-label="Search parcels"
          />
          <label htmlFor="statusFilter">Status:</label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && <div className="loading-banner">Loading your parcels…</div>}
      {error && <div className="alert-error">{error}</div>}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="card" style={{ textAlign: 'center', color: '#475569' }}>
          No parcels found for the selected filter.
        </div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id || parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleRequestCancel}
            />
          ))}
        </div>
      )}

      {parcelToCancel && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cancelModalTitle">
          <div className="modal-card">
            <h2 id="cancelModalTitle">Confirm Parcel Cancellation</h2>
            <p>
              Are you sure you want to cancel parcel{' '}
              <strong>{parcelToCancel.trackingId}</strong> to{' '}
              <strong>{parcelToCancel.destinationCity}</strong> (₹{parcelToCancel.charge})?
              This action cannot be undone.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                disabled={cancelling}
                onClick={() => setParcelToCancel(null)}
              >
                Keep Parcel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={cancelling}
                onClick={handleConfirmCancel}
              >
                {cancelling ? 'Cancelling...' : 'Yes, Cancel Parcel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
