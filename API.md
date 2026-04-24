# Gripsync API Documentation

## Overview

- **Base URL:** `http://localhost:8080`
- **Framework:** Go standard library (`net/http`)
- **Database:** PostgreSQL
- **Authentication:** JWT (HS256, 24-hour expiration)

---

## Authentication

Protected endpoints require a `Bearer` token in the `Authorization` header:

```
Authorization: Bearer <jwt_token>
```

Tokens are obtained from `POST /auth/login`. A missing or invalid token returns `401 Unauthorized`.

---

## Error Responses

All errors return JSON with this shape:

```json
{
  "error": "human-readable message"
}
```

| Status | Meaning |
|--------|---------|
| `400` | Invalid input, parse error, or constraint violation |
| `401` | Missing or invalid authentication |
| `403` | Authenticated but not permitted |
| `404` | Resource not found |
| `500` | Server-side failure |

---

## Endpoints

### Auth

#### `POST /auth/register`

Create a new user account.

**Request body:**

```json
{
  "email": "string",
  "password": "string"
}
```

**Response `201 Created`:**

```json
{
  "id": "uuid",
  "email": "string"
}
```

**Errors:** `400` invalid JSON · `400` missing fields · `400` email already in use · `500` password hashing failure

---

#### `POST /auth/login`

Authenticate and receive a JWT.

**Request body:**

```json
{
  "email": "string",
  "password": "string"
}
```

**Response `200 OK`:**

```json
{
  "token": "string"
}
```

**JWT claims:**
- `iss`: `"gripsync-acsess"`
- `sub`: user UUID
- Expiration: 24 hours

**Errors:** `400` invalid JSON · `401` wrong email or password · `500` token creation failure

---

### Gyms

#### `POST /gyms`

Create a new gym. The authenticated user becomes the owner.

**Auth:** Required

**Request body:**

```json
{
  "name": "string"
}
```

**Response `201 Created`:**

```json
{
  "id": "uuid",
  "name": "string",
  "created_at": "timestamp"
}
```

**Errors:** `400` invalid JSON · `400` gym name already exists · `401` · `500`

---

#### `POST /gyms/{gym_id}/join`

Join a gym as a member.

**Auth:** Required

**Path parameters:**

| Name | Type | Description |
|------|------|-------------|
| `gym_id` | UUID | Target gym |

**Response `201 Created`:** (no body)

**Errors:** `400` invalid UUID · `401` · `500`

---

#### `DELETE /gyms/{gym_id}`

Delete a gym. Only the gym owner can do this. Cascades to all members, templates, and sessions.

**Auth:** Required (owner only)

**Path parameters:**

| Name | Type | Description |
|------|------|-------------|
| `gym_id` | UUID | Gym to delete |

**Response `204 No Content`**

**Errors:** `400` invalid UUID · `401` · `403` not owner · `500`

---

### Class Templates

Recurring class definitions. Only gym owners can manage them.

#### `POST /gyms/{gym_id}/class-templates`

Create a recurring class template.

**Auth:** Required (owner only)

**Path parameters:**

| Name | Type | Description |
|------|------|-------------|
| `gym_id` | UUID | Owning gym |

**Request body:**

```json
{
  "name": "string",
  "description": "string (optional)",
  "day_of_week": 0,
  "start_time": "HH:MM",
  "duration_minutes": 60,
  "capacity": 20
}
```

| Field | Type | Notes |
|-------|------|-------|
| `name` | string | Required |
| `description` | string | Optional; omit or use `""` |
| `day_of_week` | integer | `0` = Sunday … `6` = Saturday |
| `start_time` | string | `"HH:MM"` or `"HH:MM:SS"` |
| `duration_minutes` | integer | Required |
| `capacity` | integer | Required; must be > 0 |

**Response `201 Created`:**

```json
{
  "id": "uuid",
  "gym_id": "uuid",
  "name": "string",
  "description": "string | null",
  "day_of_week": 0,
  "start_time": "string",
  "duration_minutes": 60,
  "capacity": 20,
  "instructor_user_id": "uuid | null",
  "created_at": "timestamp"
}
```

**Errors:** `400` invalid JSON · `400` invalid UUID · `401` · `403` not owner · `500`

---

#### `DELETE /gyms/{gym_id}/class-templates/{template_id}`

Delete a class template.

**Auth:** Required (owner only)

**Path parameters:**

| Name | Type | Description |
|------|------|-------------|
| `gym_id` | UUID | Owning gym |
| `template_id` | UUID | Template to delete |

**Response `204 No Content`**

**Errors:** `400` invalid UUID · `401` · `403` not owner · `500`

---

### Schedule

#### `GET /gyms/{gym_id}/schedule`

Fetch the class session schedule for a gym.

**Auth:** Not required

**Path parameters:**

| Name | Type | Description |
|------|------|-------------|
| `gym_id` | UUID | Target gym |

**Response `200 OK`:** Array of sessions

```json
[
  {
    "id": "uuid",
    "template_id": "uuid | null",
    "name": "string",
    "start_time": "timestamp",
    "end_time": "timestamp",
    "capacity": 20
  }
]
```

**Behavior:**
- Returns sessions for the current week (Monday–Sunday, UTC)
- Automatically generates sessions for the next **8 weeks** from active templates
- Expired sessions (start time in the past) are automatically pruned

**Errors:** `400` invalid UUID · `500`

---

### Bookings

#### `POST /sessions/{session_id}/book`

Book the authenticated user into a class session.

**Auth:** Required

**Path parameters:**

| Name | Type | Description |
|------|------|-------------|
| `session_id` | UUID | Session to book |

**Response `201 Created`:**

```json
{
  "id": "uuid",
  "user_id": "uuid",
  "session_id": "uuid",
  "status": "booked",
  "created_at": "timestamp"
}
```

**Validation:**
- User must be a member of the session's gym
- User cannot book the same session twice
- Session must not be at capacity

**Errors:** `400` invalid UUID · `400` already booked · `400` class is full · `401` · `403` not a gym member · `404` session not found · `500`

---

#### `DELETE /sessions/{session_id}/book`

Cancel the authenticated user's booking for a session.

**Auth:** Required

**Path parameters:**

| Name | Type | Description |
|------|------|-------------|
| `session_id` | UUID | Session to cancel |

**Response `204 No Content`**

**Errors:** `400` invalid UUID · `401` · `404` booking not found · `500`

---

#### `GET /me/bookings`

Get all active bookings for the authenticated user.

**Auth:** Required

**Response `200 OK`:** Array of bookings (excludes cancelled)

```json
[
  {
    "session_id": "uuid",
    "start_datetime": "timestamp",
    "end_datetime": "timestamp",
    "gym_id": "uuid",
    "name": "string"
  }
]
```

**Errors:** `401` · `500`

---

### Admin

> **Warning:** Development-only endpoint. Never expose in production.

#### `POST /admin/reset`

Deletes all users and gyms.

**Auth:** None

**Response `204 No Content`**

**Errors:** `500`

---

## Data Models

### User
| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID | Primary key |
| `email` | TEXT | Unique |
| `password_hash` | TEXT | Argon2id |
| `created_at` | TIMESTAMP | |

### Gym
| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID | Primary key |
| `name` | TEXT | Unique |
| `created_at` | TIMESTAMP | |

### GymUser (membership)
| Field | Type | Notes |
|-------|------|-------|
| `user_id` | UUID | FK → users |
| `gym_id` | UUID | FK → gyms |
| `role` | TEXT | `member` · `owner` · `instructor` |
| `created_at` | TIMESTAMP | |

Constraints: one owner per gym · one user per gym · a user can only own one gym.

### ClassTemplate
| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID | Primary key |
| `gym_id` | UUID | FK → gyms |
| `name` | TEXT | |
| `description` | TEXT | Nullable |
| `day_of_week` | INT | 0 (Sun) – 6 (Sat) |
| `start_time` | TIME | `"HH:MM"` or `"HH:MM:SS"` |
| `duration_minutes` | INT | |
| `capacity` | INT | Must be > 0 |
| `instructor_user_id` | UUID | Nullable FK → gym_users |
| `created_at` | TIMESTAMP | |

### ClassSession
| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID | Primary key |
| `gym_id` | UUID | FK → gyms |
| `template_id` | UUID | Nullable FK → class_templates |
| `start_datetime` | TIMESTAMP | |
| `end_datetime` | TIMESTAMP | |
| `capacity` | INT | |
| `is_cancelled` | BOOLEAN | Default `false` |
| `created_at` | TIMESTAMP | |

Constraint: unique `(gym_id, start_datetime)`.

### Booking
| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID | Primary key |
| `user_id` | UUID | FK → users |
| `session_id` | UUID | FK → class_sessions |
| `status` | TEXT | `booked` · `cancelled` |
| `created_at` | TIMESTAMP | |

Constraint: unique `(user_id, session_id)`.

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Secret key for signing JWTs |
