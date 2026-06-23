# API Documentation

This document describes the core endpoints of the Railway Production Control Centre REST API. All API routes are prefixed with `/api`. Protected routes require a valid JWT Access Token passed in the `Authorization: Bearer <token>` header, or a secure HTTP-Only cookie.

## 1. Authentication

### User Login
**Endpoint:** `POST /api/auth/login`
**Purpose:** Authenticates a user and issues an access token and an HTTP-Only refresh token.
**Required Role:** None (Public)
**Request Example:**
```json
{
  "username": "admin",
  "password": "adminpassword"
}
```
**Response Example (200 OK):**
```json
{
  "message": "Login successful",
  "accessToken": "eyJhbGci...",
  "user": {
    "id": 1,
    "name": "Admin User",
    "role": "admin"
  }
}
```

### Refresh Token
**Endpoint:** `POST /api/auth/refresh`
**Purpose:** Issues a new access token using a valid HTTP-Only refresh token.
**Required Role:** None (Requires valid refresh token cookie)
**Request Example:** *(No body, cookies must be sent)*
**Response Example (200 OK):**
```json
{
  "accessToken": "eyJhbGci..."
}
```

### User Logout
**Endpoint:** `POST /api/auth/logout`
**Purpose:** Clears the HTTP-Only refresh token cookie and terminates the session.
**Required Role:** None
**Request Example:** *(No body)*
**Response Example (200 OK):**
```json
{
  "message": "Logged out successfully"
}
```

## 2. User Management

### Get All Users
**Endpoint:** `GET /api/users`
**Purpose:** Retrieves a list of all registered users.
**Required Role:** `admin`
**Request Example:** *(No body)*
**Response Example (200 OK):**
```json
[
  {
    "id": 1,
    "name": "Admin User",
    "email": "admin@railway.local",
    "role": "admin",
    "createdAt": "2023-10-27T10:00:00.000Z"
  }
]
```

## 3. Production Entry

### Record Daily Production
**Endpoint:** `POST /api/production`
**Purpose:** Submits daily coach production metrics.
**Required Role:** `admin`, `engineer`
**Request Example:**
```json
{
  "date": "2023-10-27",
  "coachType": "LHB",
  "quantity": 5,
  "notes": "Completed on schedule"
}
```
**Response Example (201 Created):**
```json
{
  "id": 15,
  "date": "2023-10-27",
  "coachType": "LHB",
  "quantity": 5,
  "notes": "Completed on schedule"
}
```

## 4. Target vs Achievement Analytics

### Get KPI Summary
**Endpoint:** `GET /api/dashboard/kpi`
**Purpose:** Retrieves aggregated production targets, achievements, and efficiency metrics.
**Required Role:** Any authenticated role
**Request Example:** *(No body)*
**Response Example (200 OK):**
```json
{
  "totalProduced": 450,
  "target": 500,
  "achievementPercentage": 90,
  "efficiencyScore": 88.5
}
```

## 5. Production Trends

### Get Historical Trends
**Endpoint:** `GET /api/performance/trends`
**Purpose:** Retrieves historical production output over a specified date range.
**Required Role:** Any authenticated role
**Request Example:** *(Query params: `?period=monthly`)*
**Response Example (200 OK):**
```json
[
  { "month": "January", "produced": 120 },
  { "month": "February", "produced": 135 }
]
```

## 6. Department Performance

### Get Department Stats
**Endpoint:** `GET /api/performance/departments`
**Purpose:** Retrieves performance metrics broken down by individual manufacturing shops/departments.
**Required Role:** Any authenticated role
**Request Example:** *(No body)*
**Response Example (200 OK):**
```json
[
  { "department": "Shell Shop", "efficiency": 92 },
  { "department": "Furnishing Shop", "efficiency": 85 }
]
```

## 7. Machine Utilization

### Log Machine Hours
**Endpoint:** `POST /api/machines/logs`
**Purpose:** Submits operating hours or status updates for manufacturing machinery.
**Required Role:** `admin`, `engineer`
**Request Example:**
```json
{
  "machineId": 12,
  "status": "Active",
  "operatingHours": 8,
  "date": "2023-10-27"
}
```
**Response Example (201 Created):**
```json
{
  "id": 105,
  "machineId": 12,
  "status": "Active",
  "operatingHours": 8
}
```

## 8. Material Management

### Record Material Consumption
**Endpoint:** `POST /api/materials/stock`
**Purpose:** Logs the consumption or receiving of raw materials and updates inventory.
**Required Role:** `admin`, `engineer`
**Request Example:**
```json
{
  "materialId": 4,
  "transactionType": "consume",
  "quantity": 500,
  "date": "2023-10-27"
}
```
**Response Example (201 Created):**
```json
{
  "message": "Stock updated successfully",
  "newStockLevel": 1500
}
```

## 9. Workforce Monitoring

### Submit Attendance
**Endpoint:** `POST /api/workforce/attendance`
**Purpose:** Records daily workforce attendance numbers by shop.
**Required Role:** `admin`, `supervisor`
**Request Example:**
```json
{
  "shopName": "Furnishing Shop",
  "date": "2023-10-27",
  "present": 120,
  "absent": 5,
  "onLeave": 2
}
```
**Response Example (201 Created):**
```json
{
  "id": 55,
  "shopName": "Furnishing Shop",
  "present": 120,
  "absent": 5
}
```

## 10. Delay Analysis

### Report Production Delay
**Endpoint:** `POST /api/delays`
**Purpose:** Logs a manufacturing delay, its cause, and duration.
**Required Role:** `admin`, `engineer`, `supervisor`
**Request Example:**
```json
{
  "shop_id": 3,
  "delay_type": "Material Shortage",
  "duration_hours": 2.5,
  "date": "2023-10-27",
  "notes": "Awaiting specialized paint delivery"
}
```
**Response Example (201 Created):**
```json
{
  "id": 89,
  "shop_id": 3,
  "delay_type": "Material Shortage",
  "duration_hours": 2.5
}
```
