import { useMemo, useState } from 'react';
import { Car, Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { CardGridSkeleton, EmptyState, ErrorState } from '../../components/ui/Feedback';
import { FilterSelect, SearchInput } from '../../components/ui/Controls';
import VehicleCard from '../../features/vehicles/VehicleCard';
import useVehicles from '../../hooks/useVehicles';
import { vehicleApi, getErrorMessage } from '../../services/api';
import { VEHICLE_TYPES } from '../../utils/constants';
import { vehicleName } from '../../utils/format';

export default function Vehicles() {
  const { vehicles, loading, error, reload } = useVehicles();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vehicles.filter(
      (v) =>
        (!type || v.vehicleType === type) &&
        (!q || `${v.make} ${v.model} ${v.registrationNumber} ${v.year}`.toLowerCase().includes(q))
    );
  }, [vehicles, query, type]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await vehicleApi.remove(toDelete._id);
      toast.success('Vehicle deleted.');
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="My Vehicles"
        description="All vehicles registered to your account."
        actions={
          <Button to="/vehicles/new" icon={Plus}>
            Add vehicle
          </Button>
        }
      />

      {vehicles.length > 0 && (
        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <SearchInput value={query} onChange={setQuery} placeholder="Search by make, model or registration" className="sm:max-w-sm sm:flex-1" />
          <FilterSelect value={type} onChange={setType} options={VEHICLE_TYPES} placeholder="All types" />
        </div>
      )}

      {loading ? (
        <CardGridSkeleton count={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : vehicles.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Car}
            title="No vehicles yet"
            message="Add your first vehicle to start tracking maintenance, expenses and reminders."
            action={
              <Button to="/vehicles/new" icon={Plus}>
                Add vehicle
              </Button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState icon={Car} title="No matching vehicles" message="Try a different search or filter." />
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((v) => (
            <VehicleCard key={v._id} vehicle={v} onDelete={setToDelete} />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete vehicle?"
        confirmLabel="Delete vehicle"
        message={
          toDelete &&
          `${vehicleName(toDelete)} (${toDelete.registrationNumber}) and all of its maintenance records, expenses and reminders will be permanently deleted.`
        }
      />
    </>
  );
}
