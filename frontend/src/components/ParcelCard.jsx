const STATUS_COLORS = {
  booked: '#2563eb',
  'in-transit': '#ea580c',
  'out-for-delivery': '#9333ea',
  delivered: '#16a34a',
  cancelled: '#64748b',
};

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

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
  const flowIndex = FLOW.indexOf(status);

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
        <span>Destination</span>
        <strong>{destinationCity}</strong>
      </div>
      <div className="parcel-detail">
        <span>Weight</span>
        <strong>{weightKg} kg</strong>
      </div>
      <div className="parcel-detail">
        <span>Service</span>
        <strong style={{ textTransform: 'capitalize' }}>{serviceType}</strong>
      </div>
      <div className="parcel-detail">
        <span>Charge</span>
        <strong>₹{charge}</strong>
      </div>

      <div className="progress-track" title={`Status: ${status}`}>
        {FLOW.map((stage, idx) => {
          let stepClass = 'progress-step';
          if (status === 'cancelled') {
            stepClass += idx === 0 ? ' cancelled' : '';
          } else if (status === 'delivered') {
            stepClass += ' delivered';
          } else if (idx <= flowIndex) {
            stepClass += ' filled';
          }
          return <span key={stage} className={stepClass} />;
        })}
      </div>

      {status === 'booked' && (
        <button
          type="button"
          className="btn btn-danger"
          style={{ marginTop: '0.45rem', width: '100%' }}
          onClick={() => onCancel(trackingId)}
        >
          Cancel
        </button>
      )}
    </div>
  );
}
