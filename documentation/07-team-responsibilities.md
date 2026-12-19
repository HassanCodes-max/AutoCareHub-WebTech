# 7. Team Responsibilities

**Team AutoSync** – Web Technologies, 5th Semester, CS-05-A, Institute of Space Technology, Islamabad
**Instructor:** Mr. Mian Muhammad Talha

| Member | Reg. No. | Role |
|---|---|---|
| Mudasir Ahmed | 240201031 | Team Lead |
| M. Hamza Tariq | 240201055 | Developer |
| Hassan Ali | 240201075 | Developer |

## Module ownership

| # | Module | Owner |
|---|---|---|
| 1 | User Authentication & Profile Management | Mudasir Ahmed |
| 2 | Vehicle Management | Mudasir Ahmed |
| 3 | Admin Panel | Mudasir Ahmed |
| 4 | Maintenance Records | M. Hamza Tariq |
| 5 | Expense Tracking & Reports | M. Hamza Tariq |
| 6 | Maintenance Reminders & Dashboard | M. Hamza Tariq |
| 7 | Service Provider Directory | Hassan Ali |
| 8 | AI Vehicle Care Assistant | Hassan Ali |

## Files per member

### Mudasir Ahmed – Modules 1, 2, 3 (+ project lead)

- Backend: `models/User.js`, `models/Vehicle.js`, `models/ActivityLog.js`, `controllers/authController.js`, `profileController.js`, `vehicleController.js`, `adminController.js`, `middleware/auth.js`, `utils/token.js`, `utils/activity.js`, `routes/authRoutes.js`, `profileRoutes.js`, `vehicleRoutes.js`, `adminRoutes.js`, `seed/createAdmin.js`
- Frontend: `context/AuthContext.jsx`, `routes/guards.jsx`, `pages/public/*`, `pages/app/Vehicles.jsx`, `VehicleFormPage.jsx`, `VehicleDetails.jsx`, `Profile.jsx`, `features/vehicles/*`, `layouts/AdminLayout.jsx`, `pages/admin/*`
- Lead tasks: project structure, design system and shared layout, security setup (`app.js`, rate limiting, error handling), integration and final testing

### M. Hamza Tariq – Modules 4, 5, 6

- Backend: `models/MaintenanceRecord.js`, `models/Expense.js`, `models/Reminder.js`, `controllers/maintenanceController.js`, `expenseController.js`, `reminderController.js`, `dashboardController.js`, `services/maintenanceSync.js`, `utils/reminderStatus.js`, related routes
- Frontend: `pages/app/Maintenance.jsx`, `MaintenanceFormPage.jsx`, `Expenses.jsx`, `ExpenseReports.jsx`, `Reminders.jsx`, `Dashboard.jsx`, `features/maintenance/*`, `features/expenses/*`, `features/reminders/*`, chart components

### Hassan Ali – Modules 7, 8

- Backend: `models/ServiceProvider.js`, `models/AIConversation.js`, `controllers/providerController.js`, `controllers/aiController.js`, `services/ai/*`, `routes/providerRoutes.js`, `routes/aiRoutes.js`, `seed/data/providers.js`
- Frontend: `pages/app/Providers.jsx`, `ProviderDetails.jsx`, `Assistant.jsx`, `features/providers/*`, `components/MarkdownText.jsx`, admin provider form

## Shared work

| Task | Members |
|---|---|
| Requirements and database design | All |
| Reusable UI components (`components/ui/*`) | All |
| Seed data (`seed/seed.js`) | All – each member added data for their modules |
| Testing (`scripts/smoke-test.js`, manual checklist) | All |
| Documentation and README | All, coordinated by the team lead |
| Final presentation and demo | All |
