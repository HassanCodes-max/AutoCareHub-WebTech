import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import { ErrorState, PageLoader } from '../../components/ui/Feedback';
import VehicleForm from '../../features/vehicles/VehicleForm';
import useAsync from '../../hooks/useAsync';
import { releaseUnsavedChanges } from '../../hooks/useUnsavedChanges';
import { vehicleApi, getErrorMessage, getFieldErrors } from '../../services/api';

export default function VehicleFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState({});

  const { data, loading, error, reload } = useAsync(() => (isEdit ? vehicleApi.get(id) : Promise.resolve({ data: null })), [id]);

  const handleSubmit = async (payload, photo) => {
    setSubmitting(true);
    setServerErrors({});
    let saved;
    try {
      const res = isEdit ? await vehicleApi.update(id, payload) : await vehicleApi.create(payload);
      saved = res.data;
    } catch (err) {
      setServerErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
      setSubmitting(false);
      return;
    }

    // The vehicle is saved; now apply the photo change (a failure here keeps the saved details).
    try {
      if (photo?.file) await vehicleApi.uploadImage(saved._id, photo.file);
      else if (photo?.remove && isEdit) await vehicleApi.removeImage(saved._id);
      toast.success(isEdit ? 'Vehicle updated.' : 'Vehicle added.');
    } catch (err) {
      toast.warning(`Vehicle saved, but the photo could not be updated: ${getErrorMessage(err)}`);
    }
    releaseUnsavedChanges();
    setSubmitting(false);
    // Replace the form in history so Back from the vehicle page does not reopen the form.
    navigate(`/vehicles/${saved._id}`, { replace: true });
  };


  return (
    <>
      <PageHeader
        title={isEdit ? 'Edit vehicle' : 'Add a vehicle'}
        description={isEdit ? 'Update the details of this vehicle.' : 'Register a vehicle to start tracking its maintenance.'}
        backTo={isEdit ? `/vehicles/${id}` : '/vehicles'}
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
          cancelTo={isEdit ? `/vehicles/${id}` : '/vehicles'}
        />
      )}
    </>
  );
}
