import { useState } from 'react';
import { Bike, Car, Truck } from 'lucide-react';
import { mediaUrl } from '../../services/api';

const ICONS = { Motorcycle: Bike, Truck, Pickup: Truck, Van: Truck };

// Default illustration for vehicles without a photo (also shown if a photo fails to load).
export function VehicleFallback({ vehicleType, className = 'h-40' }) {
  const Icon = ICONS[vehicleType] || Car;
  return (
    <div className={`relative flex w-full items-center justify-center overflow-hidden bg-gradient-to-br from-navy-900 to-navy-700 ${className}`}>
      <div
        className="absolute inset-0 opacity-10"
        style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '16px 16px' }}
      />
      <Icon className="relative h-14 w-14 text-brand-500" strokeWidth={1.5} aria-hidden="true" />
    </div>
  );
}

export default function VehicleImage({ vehicle, className = 'h-40' }) {
  const src = mediaUrl(vehicle?.imageUrl);
  const [failedSrc, setFailedSrc] = useState('');

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt={`${vehicle.make} ${vehicle.model}`}
        className={`w-full object-cover ${className}`}
        onError={() => setFailedSrc(src)}
        loading="lazy"
      />
    );
  }
  return <VehicleFallback vehicleType={vehicle?.vehicleType} className={className} />;
}
