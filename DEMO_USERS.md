# Railway Production Control Centre - Demo Accounts

This document contains testing accounts for demonstrating role-based access control (RBAC) and module capabilities.

## 1. Administrator
**Role Name:** `admin`
**Username:** `admin`
**Password:** `admin123`
**Permissions:**
- Full system access
- Can view all dashboards and analytics
- Can create, modify, and delete data across all modules
- Can manage other users and their roles
- Can modify global configuration settings

## 2. Production Engineer
**Role Name:** `engineer`
**Username:** `engineer`
**Password:** `engineer123`
**Permissions:**
- Can view production dashboards and metrics
- Can enter daily production data
- Can log machine utilization and material consumption
- Can report delays and their causes
- Cannot manage users or global configuration

## 3. Shop Supervisor
**Role Name:** `supervisor`
**Username:** `supervisor`
**Password:** `supervisor123`
**Permissions:**
- Can view shop-level dashboards
- Can submit workforce attendance for their specific shop
- Can record shop-specific delays
- Can view target vs. achievement data for their shop
- Cannot view factory-wide financial metrics or manage users

## 4. Department Head
**Role Name:** `department_head`
**Username:** `head`
**Password:** `head123`
**Permissions:**
- Comprehensive read access to all departmental production metrics
- Can view historical trends and generate reports
- Can view aggregated machine and material data
- Cannot perform raw data entry or system configuration

## 5. Management
**Role Name:** `management`
**Username:** `management`
**Password:** `management123`
**Permissions:**
- Read-only access to all high-level dashboards and analytics
- Can view factory-wide KPI summaries
- Can export automated reports and trend analysis
- Cannot enter data, manage users, or view raw logs
