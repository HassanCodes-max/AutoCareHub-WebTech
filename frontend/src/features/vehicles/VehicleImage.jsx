import { useState } from 'react';
import { Bike, Car, Truck } from 'lucide-react';

const ICONS = { Motorcycle: Bike, Truck, Pickup: Truck, Van: Truck };

export default function VehicleImage({ vehicle, className = 'h-40' }) {
  const [failed, setFailed] = useState(false);
  const Icon = ICONS[vehicle?.vehicleType] || Car;

  if (vehicle?.imageUrl && !failed) {
    return (
      <img
        src={vehicle.imageUrl}
        alt={`${vehicle.make} ${vehicle.model}`}
        className={`w-full object-cover ${className}`}
        onError={() => setFailed(true)}
        loading="lazy"
      />
    );
  }
  return (
    <div className={`relative flex w-full items-center justify-center overflow-hidden bg-gradient-to-br from-navy-900 to-navy-700 ${className}`}>
      <div
        className="absolute inset-0 opacity-10"
        style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '16px 16px' }}
      />
      <Icon className="relative h-14 w-14 text-brand-500" strokeWidth={1.5} />
    </div>
  );
}
