# API Integration - CNXOne Paie

## Base URL

- Development: `http://localhost:5000/api`
- Staging: `https://staging-api.seeg.com/api`
- Production: `https://api.seeg.com/api`

## Authentication

- JWT Token based authentication
- Token stored in localStorage
- Refresh token mechanism

## Endpoints

### Auth
- POST `/auth/login` - Login
- POST `/auth/logout` - Logout
- POST `/auth/refresh` - Refresh token

### Employees
- GET `/employees` - List employees
- GET `/employees/:id` - Get employee
- POST `/employees` - Create employee
- PUT `/employees/:id` - Update employee
- DELETE `/employees/:id` - Delete employee

### Payroll
- GET `/payroll/cycles` - List payroll cycles
- GET `/payroll/cycles/:id` - Get cycle
- POST `/payroll/cycles` - Create cycle
