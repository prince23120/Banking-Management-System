# Banking Management System

Full-stack project with React frontend, Spring Boot backend, and MySQL database.

## Features
- JWT based signup/login APIs
- Customer creation API
- Bank account creation API
- Deposit/Withdraw transaction API
- View accounts and transaction history

## Backend (Spring Boot)
Path: `/Users/princebansal/Documents/New project/banking-management-system/backend`

1. Create MySQL database (or let app auto-create): `banking_db`
2. Update DB credentials in `application.properties` if needed.
3. Run backend:
   ```bash
   cd "/Users/princebansal/Documents/New project/banking-management-system/backend"
   mvn spring-boot:run
   ```

Default seeded admin:
- email: `admin@bank.com`
- password: `admin123`

## Frontend (React + Vite)
Path: `/Users/princebansal/Documents/New project/banking-management-system/frontend`

```bash
cd "/Users/princebansal/Documents/New project/banking-management-system/frontend"
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`
Backend URL: `http://localhost:8080`

## Main APIs
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/customers`
- `GET /api/customers`
- `POST /api/accounts`
- `GET /api/accounts`
- `GET /api/accounts/customer/{customerId}`
- `POST /api/transactions`
- `GET /api/transactions/account/{accountId}`
