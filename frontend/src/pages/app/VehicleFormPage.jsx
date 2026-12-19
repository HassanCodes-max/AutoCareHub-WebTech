import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import { ErrorState, PageLoader } from '../../components/ui/Feedback';
import VehicleForm from '../../features/vehicles/VehicleForm';
import useAsync from '../../hooks/useAsync';
import { vehicleApi, getErrorMessage, getFieldErrors } from '../../services/api';

export default function VehicleFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState({});

  const { data, loading, error, reload } = useAsync(() => (isEdit ? vehicleApi.get(id) : Promise.resolve({ data: null })), [id]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerErrors({});
    try {
      const res = isEdit ? await vehicleApi.update(id, payload) : await vehicleApi.create(payload);
      toast.success(isEdit ? 'Vehicle updated.' : 'Vehicle added.');
      navigate(`/vehicles/${res.data._id}`);
    } catch (err) {
      setServerErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader
        title={isEdit ? 'Edit vehicle' : 'Add a vehicle'}
        description={isEdit ? 'Update the details of this vehicle.' : 'Register a vehicle to start tracking its maintenance.'}
        backTo={isEdit ? `/vehicles/${id}` : '/vehicles'}
        backLabel={isEdit ? 'Back to vehicle' : 'Back to vehicles'}
      />
      {loading ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <VehicleForm
          key={data?.vehicle?._id || 'new'}
          vehicle={data?.vehicle}
          onSubmit={handleSubmit}
          submitting={submitting}
          serverErrors={serverErrors}
          onCancel={() => navigate(-1)}
        />
      )}
    </>
  );
}
