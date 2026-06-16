# Enterprise Expense Tracker System (ExpenseFlow)

A full-stack Corporate Expense Management and Reconciliation Portal built with **FastAPI** (Python 3.11), **SQLAlchemy ORM**, **React 19**, and **Bootstrap 5**.

---

## Key Features

1. **Reimbursement Expense Management**: Submit claims with dynamic line items and receipt attachment uploads.
2. **Advance Fund Management**: Request upfront cash advances and reconcile them later with settlement figures.
3. **Role-Based Workflows**: Dedicated dashboards and action layers for 5 organizational roles:
   - **EMPLOYEE**: Submit claims, request advances, register settlements, update own profile.
   - **MANAGER**: Approve/reject team claims and advances, insert review remarks, adjust approved advance funds.
   - **FINANCE**: Audit claims, process payments using bank reference numbers, verify advance settlements.
   - **AUDITOR**: Read-only overview of logs, ledgers, and dynamic CSV downloads.
   - **ADMIN**: Manage user roles, disable/enable accounts, override configurations.
4. **Email & Console OTP Verification**: Secure OTP dispatch for account activation, password resets, and OTP-based logins.
5. **Security Audit Trails**: Secure system action log records for all transaction states.

---

## Folder Structure

```
backend/
├── app/
│   ├── main.py                  # FastAPI Application Entry
│   ├── core/
│   │   ├── config.py            # Environment configurations
│   │   ├── database.py          # SQLAlchemy Session Helpers
│   │   ├── security.py          # Hashing utilities
│   │   ├── jwt_handler.py       # JWT creation & verification
│   │   └── email_service.py     # Email OTP (with console print fallback)
│   ├── models/                  # SQLAlchemy ORM schemas
│   ├── schemas/                 # Pydantic v2 schemas
│   ├── services/                # Business logic layers
│   ├── api/                     # API routers
│   └── middleware/
│       └── role_guard.py        # RBAC and JWT Authentication guards
├── .env                         # Backend Environment settings
└── requirements.txt             # Python packages

frontend/
├── src/
│   ├── api/                     # Axios API clients
│   ├── context/
│   │   └── AuthContext.jsx      # Context state for authentication
│   ├── layouts/                 # Page wrapping layouts
│   ├── routes/                  # Navigation mapping
│   ├── pages/                   # User dashboard views
│   ├── index.css                # Premium Slate/Indigo Dark Mode stylesheet
│   ├── App.jsx                  # Main wrapper
│   └── main.jsx                 # App entry bootstrapper
├── index.html                   # HTML template with Google Fonts
├── .env                         # Frontend Environment settings
└── package.json                 # Node modules config
```

---

## Backend Installation & Setup

1. **Navigate to the Backend Folder**:
   ```bash
   cd backend
   ```

2. **Create a Virtual Environment**:
   ```bash
   python -m venv venv
   # On Windows (PowerShell):
   .\venv\Scripts\Activate.ps1
   # On macOS/Linux:
   source venv/bin/activate
   ```

3. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Setup Environment Configuration (`.env`)**:
   Verify or edit the `backend/.env` file. To connect to a PostgreSQL database:
   ```env
   DATABASE_URL=postgresql://user:password@localhost:5432/dbname
   ```
   *Note: By default, it falls back to a local SQLite database (`sqlite:///./expense_tracker.db`) for immediate offline execution.*

5. **Start the FastAPI server**:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
   - Interactive API docs will be active at: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## Frontend Installation & Setup

1. **Navigate to the Frontend Folder**:
   ```bash
   cd ../frontend
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Verify Environment Configurations (`.env`)**:
   Verify that `frontend/.env` points to the backend server:
   ```env
   VITE_API_URL=http://localhost:8000
   ```

4. **Start the Development server**:
   ```bash
   npm run dev
   ```
   - Open your browser at: [http://localhost:5173](http://localhost:5173)

---

## Testing Verification Flow (Local Testing)

### 1. Developer OTP Fallback
Since configuring real SMTP servers is slow during testing, if `SMTP_EMAIL` and `SMTP_PASSWORD` are left blank in the `backend/.env`, **the backend will print the 6-digit OTP directly into the console/terminal window** where `uvicorn` is running. 

### 2. Standard Walkthrough
1. **Register**: Go to [http://localhost:5173/register](http://localhost:5173/register) and create a user. Choose a role (e.g., `EMPLOYEE`, `MANAGER`, `FINANCE`).
2. **Verify OTP**: Copy the 6-digit OTP code printed in your backend terminal, paste it in the Verification screen, and click verify.
3. **Login**: Log in using your email and password (or click "Sign In with OTP").
4. **Dashboard**: You will be automatically redirected to your role's dashboard.
