# 3. Database Schema

Database: MongoDB, accessed through Mongoose 8. All collections have automatic `createdAt` / `updatedAt` timestamps.

## Relationships

```
User (1) ──< Vehicle (N)
User (1) ──< MaintenanceRecord, Expense, Reminder, AIConversation (N)       [owner]
Vehicle (1) ──< MaintenanceRecord, Expense, Reminder (N)                     [vehicle]
MaintenanceRecord (1) ──o Expense (0..1)        auto-linked cost (unique)
MaintenanceRecord (1) ──o Reminder (0..1)       follow-up from "next service" fields
MaintenanceRecord (N) >──o ServiceProvider (0..1) optional workshop link
ServiceProvider (1) ──< Review (N, embedded) >── User
AIConversation (N) >──o Vehicle (0..1)
ActivityLog (N) >──o User (0..1)
```

`owner` is stored on every user-owned document (not only on the vehicle) so that every query can be filtered by the logged-in user with a single indexed condition.

**Cascade rules:** deleting a vehicle deletes its maintenance records, expenses and reminders. Deleting a maintenance record deletes its linked expense and its auto-created reminder if that reminder is still pending.

## users

| Field | Type | Notes |
|---|---|---|
| name | String | required, 2–60 |
| email | String | required, unique, lowercase |
| password | String | bcrypt hash, `select: false` |
| role | String | `owner` (default) or `admin` |
| phone | String | optional, E.164 (e.g. `+923001234567`) |
| city | String | optional |
| avatarUrl | String | `/api/files/<key>` for an uploaded photo, or an older http(s) URL |
| avatarFile | String | GridFS key of the uploaded photo, `select: false` |
| notifications.emailReminders | Boolean | default `true` |
| notifications.daysBefore | Number | 0-30, default 3 (advance email) |
| notifications.timezone | String | IANA name, default `Asia/Karachi` |
| isActive | Boolean | `false` blocks login and API access |
| tokenVersion | Number | incremented to revoke all tokens, `select: false` |
| lastLoginAt | Date | |

Indexes: `email` (unique), `{ role, isActive }`, `{ createdAt: -1 }`

## vehicles

| Field | Type | Notes |
|---|---|---|
| owner | ObjectId → User | required, indexed |
| make, model | String | required |
| year | Number | 1950 – next year |
| registrationNumber | String | required, uppercase |
| vehicleType | enum | Car, SUV, Pickup, Van, Truck, Motorcycle, Other |
| fuelType | enum | Petrol, Diesel, Hybrid, Electric, CNG, LPG |
| transmission | enum | Manual, Automatic, CVT, Semi-Automatic |
| currentMileage | Number | km, ≥ 0, advanced automatically by newer service records |
| color, imageUrl, notes | String | optional (`imageUrl` is `/api/files/<key>` when uploaded) |
| imageFile | String | GridFS key of the uploaded photo |
| purchaseDate | Date | optional |

Indexes: `{ owner, registrationNumber }` **unique** (the same plate cannot be added twice by one user), `{ vehicleType }`

## maintenancerecords

| Field | Type | Notes |
|---|---|---|
| owner | ObjectId → User | required |
| vehicle | ObjectId → Vehicle | required |
| serviceType | enum | Oil Change, Engine Repair, Brake Service, Tire Replacement, Battery Replacement, Air Filter Replacement, General Inspection, Other Repair |
| serviceDate | Date | required |
| mileageAtService | Number | km |
| workshopName | String | free text |
| provider | ObjectId → ServiceProvider | optional |
| partsReplaced | [String] | |
| laborCost, partsCost | Number | ≥ 0 |
| totalCost | Number | computed in `pre('validate')` = laborCost + partsCost |
| nextServiceDate, nextServiceMileage | Date / Number | optional – creates a linked reminder |
| description, notes | String | |

Indexes: `{ owner, vehicle, serviceDate: -1 }`, `{ serviceType }`

## expenses

| Field | Type | Notes |
|---|---|---|
| owner | ObjectId → User | required |
| vehicle | ObjectId → Vehicle | required |
| category | enum | Fuel, Maintenance, Repairs, Parts, Insurance, Registration, Other |
| amount | Number | > 0 |
| date | Date | required |
| description | String | |
| maintenanceRecord | ObjectId → MaintenanceRecord | set only for auto-created expenses |

Indexes: `{ owner, date: -1 }`, `{ owner, vehicle, category }`, `{ maintenanceRecord }` **unique, partial** (only when not null) – guarantees one expense per service record, so maintenance costs are never counted twice.

## reminders

| Field | Type | Notes |
|---|---|---|
| owner, vehicle | ObjectId | required |
| title | String | required |
| serviceType | enum or '' | used for auto-completion |
| dueDate | Date | at least one of dueDate / dueMileage is required |
| dueMileage | Number | km |
| isCompleted, completedAt | Boolean / Date | |
| maintenanceRecord | ObjectId → MaintenanceRecord | set for reminders created from a record |
| description | String | |

Indexes: `{ owner, isCompleted, dueDate }`, `{ vehicle }`, `{ maintenanceRecord }`

**Status** is not stored – it is calculated on every read (`utils/reminderStatus.js`):

| Status | Rule |
|---|---|
| completed | `isCompleted = true` |
| overdue | due date is before today **or** vehicle mileage ≥ due mileage |
| due_soon | due within 14 days **or** within 500 km |
| upcoming | otherwise |

## serviceproviders

| Field | Type | Notes |
|---|---|---|
| name, address, city | String | required |
| categories | [enum] | at least one of 10 categories |
| services | [String] | |
| description, area, phone, email, website | String | |
| location | { lat, lng } | optional, used for OpenStreetMap links/embeds |
| operatingHours | [{ days, hours }] | |
| isActive | Boolean | inactive providers are hidden from owners |
| isVerified | Boolean | badge |
| reviews | [Review] | embedded: user, userName, rating 1–5, comment, timestamps |
| averageRating, reviewCount | Number | recalculated when reviews change |
| createdBy | ObjectId → User | admin |

Indexes: `{ isActive, city }`, `{ categories }`. One review per user per provider (a second review updates the first).

## aiconversations

| Field | Type | Notes |
|---|---|---|
| owner | ObjectId → User | required |
| vehicle | ObjectId → Vehicle | optional context |
| title | String | first question, shortened |
| provider | String | `gemini` / `openai` |
| messages | [{ role: user/assistant, content, createdAt }] | last 100 kept; last 10 sent to the AI as history |

Index: `{ owner, updatedAt: -1 }`

## activitylogs

| Field | Type | Notes |
|---|---|---|
| user | ObjectId → User | may be null |
| action | String | e.g. `user.login`, `vehicle.create`, `maintenance.update`, `admin.user_role` |
| entity, entityId | String / ObjectId | affected document |
| details | String | short description |
| ip | String | |

Indexes: `{ createdAt: -1 }`, `{ action, createdAt: -1 }`, `{ user, createdAt: -1 }`

## reminders – email delivery fields (added)

| Field | Type | Notes |
|---|---|---|
| emailEnabled | Boolean | default `true`; per-reminder opt-out |
| email.sentKeys | [String] | occurrence keys already emailed, e.g. `due:2026-12-30`, `km-due:90000` (duplicate prevention) |
| email.lastStatus | String | `none`, `sent`, `failed`, `skipped` |
| email.lastSentAt / lastAttemptAt | Date | |
| email.lastError / lastMessageId | String | provider error or message id |
| email.failures | Number | retry counter (max 5) |
| email.lockUntil | Date | claim lock / retry back-off |

## settings (added)

One document per `key` (currently `branding`): `logoUrl`, `logoFile`, `heroImageUrl`, `heroImageFile`, `updatedBy` (User), timestamps.

## images.files / images.chunks (GridFS, added)

Uploaded images. `filename` is a random 32-hex key; `metadata` holds `contentType`, `kind` (`avatar`, `vehicle`, `logo`, `hero`) and `owner`.

