import { useMemo } from 'react';
import useAsync from './useAsync';
import { vehicleApi } from '../services/api';
import { vehicleName } from '../utils/format';

// The signed-in user's vehicles, plus ready-made <select> options (memoised so forms don't reset).
export default function useVehicles() {
  const state = useAsync(() => vehicleApi.list(), []);
  const vehicles = useMemo(() => state.data || [], [state.data]);
  const options = useMemo(
    () => vehicles.map((v) => ({ value: v._id, label: `${vehicleName(v)} · ${v.registrationNumber}` })),
    [vehicles]
  );
  return { ...state, vehicles, options };
}
