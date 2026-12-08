import { useState } from 'react';

const DEFAULT_HUBS = [
  { _id: 'hub-1', name: 'Anand Central Hub', city: 'Anand', isOperational: true },
  { _id: 'hub-2', name: 'Vadodara Express Hub', city: 'Vadodara', isOperational: true },
];

export default function BookParcelPage() {
  const [originHubId, setOriginHubId] = useState(DEFAULT_HUBS[0]._id);
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');
  const [message, setMessage] = useState('');

  // Derived during render (not stored in separate state)
  const parsedWeight = Number(weightKg) || 0;
  const baseCharge = 50 + 20 * parsedWeight;
  const estimatedCharge = Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge);

  const handleSubmit = (e) => {
    e.preventDefault();
    setMessage(`Parcel booked! Estimated charge: ₹${estimatedCharge}`);
  };

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: '540px', margin: '0 auto' }}>
        <h1>Book a Parcel</h1>
        {message && <div className="alert-success">{message}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="originHub">Origin Hub</label>
            <select
              id="originHub"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              required
            >
              {DEFAULT_HUBS.map((hub) => (
                <option key={hub._id} value={hub._id}>
                  {hub.name} ({hub.city})
                </option>
              ))}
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
          </div>

          <div className="form-group">
            <label htmlFor="weightKg">Weight (kg)</label>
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
          </div>

          <div className="form-group">
            <label htmlFor="serviceType">Service Type</label>
            <select
              id="serviceType"
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
            >
              <option value="standard">Standard</option>
              <option value="express">Express (1.5x)</option>
            </select>
          </div>

          <div className="estimate-box">Estimated charge: ₹{estimatedCharge}</div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Book Parcel
          </button>
        </form>
      </div>
    </div>
  );
}
