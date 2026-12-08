const STATUS_COLORS = {
  booked: '#2563eb',
  'in-transit': '#ea580c',
  'out-for-delivery': '#9333ea',
  delivered: '#16a34a',
  cancelled: '#64748b',
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const badgeColor = STATUS_COLORS[status] || '#64748b';

  return (
    <div className="parcel-card">
      <div className="parcel-header">
        <span className="tracking-id">{trackingId}</span>
        <span className="status-pill" style={{ backgroundColor: badgeColor }}>
          {status}
        </span>
      </div>

      {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}

      <div className="parcel-detail">
        <span>Destination:</span> {destinationCity}
      </div>
      <div className="parcel-detail">
        <span>Weight:</span> {weightKg} kg
      </div>
      <div className="parcel-detail">
        <span>Service:</span> {serviceType}
      </div>
      <div className="parcel-detail">
        <span>Charge:</span> ₹{charge}
      </div>

      {status === 'booked' && (
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => onCancel(trackingId)}
        >
          Cancel
        </button>
      )}
    </div>
  );
}
