export default function AgentPanel() {
  return (
    <div className="container">
      <div className="card">
        <h1>Agent Panel</h1>
        <p style={{ color: '#64748b' }}>
          Delivery agent workspace for updating parcel statuses and managing hub operational status.
        </p>
        <div style={{ marginTop: '1rem', padding: '1rem', background: '#f8fafc', borderRadius: '8px' }}>
          Status updates placeholder — select a parcel to advance its delivery stage.
        </div>
      </div>
    </div>
  );
}
