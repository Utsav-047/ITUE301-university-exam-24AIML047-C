import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const POPULAR_CITIES = ['Ahmedabad', 'Vadodara', 'Surat', 'Rajkot', 'Gandhinagar'];

export default function BookParcelPage() {
  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [loadingHubs, setLoadingHubs] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  // Derived during render from state values
  const parsedWeight = Number(weightKg) || 0;
  const weightCost = 20 * parsedWeight;
  const baseCharge = 50 + weightCost;
  const estimatedCharge = Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge);
  const selectedHub = hubs.find((h) => h._id === originHubId);

  useEffect(() => {
    let active = true;
    async function loadHubs() {
      try {
        const data = await apiRequest('/hubs');
        const list = data.hubs || data.data || [];
        if (active) {
          setHubs(list);
          const firstOperational = list.find((h) => h.isOperational) || list[0];
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          }
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load hubs.');
        }
      } finally {
        if (active) setLoadingHubs(false);
      }
    }
    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedTrackingId('');
    setSubmitting(true);

    try {
      const data = await apiRequest('/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        },
      });

      const parcel = data.parcel || data.data || data;
      setBookedTrackingId(parcel.trackingId);
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Failed to book parcel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Book a Parcel</h1>
          <p className="page-subtitle">
            Dispatch from any operational SwiftParcel hub with instant transparent pricing.
          </p>
        </div>
        <Link to="/my-parcels" className="btn btn-secondary">
          ← View My Parcels
        </Link>
      </div>

      <div className="booking-layout">
        <div className="card">
          <h2>Shipment Details</h2>
          <p className="card-subtitle">
            Choose origin hub, destination city, weight, and delivery priority.
          </p>

          {error && <div className="alert-error">{error}</div>}
          {bookedTrackingId && (
            <div className="alert-success">
              Parcel booked successfully! Tracking ID: <strong>{bookedTrackingId}</strong>{' '}
              —{' '}
              <Link to="/my-parcels" style={{ color: '#166534', fontWeight: 700 }}>
                Track in My Parcels →
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="originHub">Origin Hub</label>
              <select
                id="originHub"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                disabled={loadingHubs}
                required
              >
                {loadingHubs ? (
                  <option value="">Loading hubs...</option>
                ) : (
                  hubs.map((hub) => (
                    <option key={hub._id} value={hub._id}>
                      {hub.name} ({hub.city}) {hub.isOperational ? '' : '[Currently Closed]'}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="destinationCity">Destination City</label>
              <input
                id="destinationCity"
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="e.g. Ahmedabad"
                required
              />
              <div className="city-chips">
                {POPULAR_CITIES.map((city) => (
                  <button
                    key={city}
                    type="button"
                    className={`chip-btn ${destinationCity === city ? 'selected' : ''}`}
                    onClick={() => setDestinationCity(city)}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="weightKg">Weight (kg) — {parsedWeight} kg</label>
              <input
                id="weightKg"
                type="number"
                step="0.1"
                min="0.1"
                max="30"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
              <input
                type="range"
                className="weight-slider"
                min="0.5"
                max="30"
                step="0.5"
                value={Math.min(30, Math.max(0.5, parsedWeight || 0.5))}
                onChange={(e) => setWeightKg(e.target.value)}
                aria-label="Weight slider"
              />
            </div>

            <div className="form-group">
              <label htmlFor="serviceType">Service Type</label>
              <div className="service-cards" style={{ marginBottom: '0.6rem' }}>
                <button
                  type="button"
                  className={`service-option ${serviceType === 'standard' ? 'active' : ''}`}
                  onClick={() => setServiceType('standard')}
                >
                  <div className="service-option-title">Standard Delivery</div>
                  <div className="service-option-desc">2–3 business days · Base rate</div>
                </button>
                <button
                  type="button"
                  className={`service-option ${serviceType === 'express' ? 'active' : ''}`}
                  onClick={() => setServiceType('express')}
                >
                  <div className="service-option-title">Express Priority</div>
                  <div className="service-option-desc">Next-day dispatch · 1.5× rate</div>
                </button>
              </div>
              <select
                id="serviceType"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="standard">Standard</option>
                <option value="express">Express (1.5×)</option>
              </select>
            </div>

            <div className="estimate-box">
              <span>Estimated charge:</span>
              <span className="estimate-amount">₹{estimatedCharge}</span>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={submitting || loadingHubs}
            >
              {submitting ? 'Booking Parcel...' : 'Confirm & Book Parcel'}
            </button>
          </form>
        </div>

        <aside className="summary-card">
          <h2>Live Fare Summary</h2>
          <p className="card-subtitle">Updated automatically as you configure your parcel.</p>

          <div className="summary-row">
            <span>Origin Hub</span>
            <strong>{selectedHub ? `${selectedHub.name} (${selectedHub.city})` : '—'}</strong>
          </div>
          <div className="summary-row">
            <span>Destination</span>
            <strong>{destinationCity || 'Not entered'}</strong>
          </div>
          <div className="summary-row">
            <span>Weight</span>
            <strong>{parsedWeight} kg</strong>
          </div>
          <div className="summary-row">
            <span>Base Handling Fee</span>
            <strong>₹50</strong>
          </div>
          <div className="summary-row">
            <span>Weight Charge (₹20 × {parsedWeight})</span>
            <strong>₹{Math.round(weightCost)}</strong>
          </div>
          <div className="summary-row" style={{ borderBottom: 'none' }}>
            <span>Service Multiplier</span>
            <strong style={{ textTransform: 'capitalize' }}>
              {serviceType === 'express' ? 'Express (1.5×)' : 'Standard (1.0×)'}
            </strong>
          </div>

          <div className="summary-total">
            <span>Estimated charge:</span>
            <span className="summary-total-amount">₹{estimatedCharge}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
