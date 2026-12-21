import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import AppLayout from './layouts/AppLayout';
import AdminLayout from './layouts/AdminLayout';
import { AdminRoute, GuestRoute, ProtectedRoute } from './routes/guards';
import { PageLoader } from './components/ui/Feedback';

const Landing = lazy(() => import('./pages/public/Landing'));
const About = lazy(() => import('./pages/public/About'));
const Login = lazy(() => import('./pages/public/Login'));
const Register = lazy(() => import('./pages/public/Register'));
const NotFound = lazy(() => import('./pages/public/NotFound'));

const Dashboard = lazy(() => import('./pages/app/Dashboard'));
const Vehicles = lazy(() => import('./pages/app/Vehicles'));
const VehicleFormPage = lazy(() => import('./pages/app/VehicleFormPage'));
const VehicleDetails = lazy(() => import('./pages/app/VehicleDetails'));
const Maintenance = lazy(() => import('./pages/app/Maintenance'));
const MaintenanceFormPage = lazy(() => import('./pages/app/MaintenanceFormPage'));
const Expenses = lazy(() => import('./pages/app/Expenses'));
const ExpenseReports = lazy(() => import('./pages/app/ExpenseReports'));
const Reminders = lazy(() => import('./pages/app/Reminders'));
const Providers = lazy(() => import('./pages/app/Providers'));
const ProviderDetails = lazy(() => import('./pages/app/ProviderDetails'));
const Assistant = lazy(() => import('./pages/app/Assistant'));
const Profile = lazy(() => import('./pages/app/Profile'));

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminUserDetails = lazy(() => import('./pages/admin/AdminUserDetails'));
const AdminVehicles = lazy(() => import('./pages/admin/AdminVehicles'));
const AdminProviders = lazy(() => import('./pages/admin/AdminProviders'));
const AdminActivity = lazy(() => import('./pages/admin/AdminActivity'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/about" element={<About />} />
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/vehicles" element={<Vehicles />} />
            <Route path="/vehicles/new" element={<VehicleFormPage />} />
            <Route path="/vehicles/:id" element={<VehicleDetails />} />
            <Route path="/vehicles/:id/edit" element={<VehicleFormPage />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/maintenance/new" element={<MaintenanceFormPage />} />
            <Route path="/maintenance/:id/edit" element={<MaintenanceFormPage />} />
            <Route path="/expenses" element={<Expenses />} />
            <Route path="/expenses/reports" element={<ExpenseReports />} />
            <Route path="/reminders" element={<Reminders />} />
            <Route path="/providers" element={<Providers />} />
            <Route path="/providers/:id" element={<ProviderDetails />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
        </Route>

        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/users/:id" element={<AdminUserDetails />} />
            <Route path="/admin/vehicles" element={<AdminVehicles />} />
            <Route path="/admin/providers" element={<AdminProviders />} />
            <Route path="/admin/activity" element={<AdminActivity />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
          </Route>
        </Route>

        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
