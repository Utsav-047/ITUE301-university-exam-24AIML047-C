import { useState } from 'react';
import ParcelCard from '../components/ParcelCard';

const INITIAL_PARCELS = [
  {
    _id: '1',
    trackingId: 'SP20261208001',
    destinationCity: 'Ahmedabad',
    weightKg: 2,
    serviceType: 'express',
    status: 'booked',
    charge: 135,
  },
  {
    _id: '2',
    trackingId: 'SP20261208002',
    destinationCity: 'Surat',
    weightKg: 3.5,
    serviceType: 'standard',
    status: 'in-transit',
    charge: 120,
  },
];

export default function MyParcelsPage() {
  const [parcels, setParcels] = useState(INITIAL_PARCELS);

  const handleCancel = (trackingId) => {
    setParcels((prev) =>
      prev.map((p) => (p.trackingId === trackingId ? { ...p, status: 'cancelled' } : p))
    );
  };

  return (
    <div className="container">
      <h1>My Parcels</h1>
      <div className="parcel-grid">
        {parcels.map((parcel) => (
          <ParcelCard
            key={parcel._id || parcel.trackingId}
            trackingId={parcel.trackingId}
            destinationCity={parcel.destinationCity}
            weightKg={parcel.weightKg}
            serviceType={parcel.serviceType}
            status={parcel.status}
            charge={parcel.charge}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </div>
  );
}
