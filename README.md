# Healthcare Management System API

A RESTful backend API for a digital healthcare platform. It provides patient and staff management, appointments, medical records, prescriptions, laboratory services, billing, payments, and other healthcare features.

## Features

- Authentication and role-based access control.
- Patient and staff management.
- Appointment scheduling.
- Patient vitals and medical records.
- Prescriptions and laboratory services.
- AI-assisted clinical documentation.
- Invoice generation and payment processing.
- Audit logging.

## Team Responsibilities

| Developer | Sections |
|---|---|
| Oniwon Faith | 2, 4, 6, 8, 10 |
| Okorie Peter Chinecherem | 1, 3, 5, 7, 9 |

See `TEAM_ASSIGNMENTS.md` for details.

## Technology Stack

- Node.js and Express.js
- JavaScript (ES Modules)
- PostgreSQL and Prisma ORM
- Zod
- JWT and bcryptjs
- Cloudinary
- Groq AI
- Paystack
- Resend (optional)

## Project Setup

### Requirements

- Node.js and npm
- PostgreSQL
- Git

### Installation

Clone the repository:

```bash
git clone https://github.com/okoriepeter62/medical-management-system.git
cd medical-management-system
```

Install dependencies:

```bash
npm install
```

Create your environment file:

```powershell
Copy-Item .env.example .env
```

Update `.env` with your database credentials and required API keys.

### Environment Variables

Configure the following variables in `.env`:

- `PORT`
- `NODE_ENV`
- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `GROQ_API_KEY`
- `GROQ_MODEL`
- `PAYSTACK_SECRET_KEY`
- `PAYSTACK_BASE_URL`
- `RESEND_API_KEY` (optional)
- `EMAIL_FROM` (optional)

Never commit your `.env` file or expose secret keys.

## Database Setup

Create a PostgreSQL database named:

```text
medical_management_db
```

Generate the Prisma client:

```bash
npm run prisma:generate
```

Run database migrations:

```bash
npm run prisma:migrate
```

Open Prisma Studio:

```bash
npm run prisma:studio
```

## Running the Server

Development:

```bash
npm run dev
```

Production:

```bash
npm start
```

The API runs at:

```text
http://localhost:5000
```

Health check:

```text
GET /health
```

## API Modules

All API routes are prefixed with `/api`.

| Module | Base Route |
|---|---|
| Authentication | `/api/auth` |
| Staff | `/api/staff` |
| Patients | `/api/patients` |
| Appointments | `/api/appointments` |
| Vitals | `/api/vitals` |
| Medical Records | `/api/records` |
| Prescriptions | `/api/patients/:id/prescriptions` |
| Laboratory | `/api/labs` |
| AI Assistant | `/api/ai` |
| Billing | `/api/billing/invoices` |
| Payments | `/api/payments` |
| Audit Logs | `/api/audit-logs` |

Refer to the route files for available endpoints, HTTP methods, and access permissions.

## Authentication

Protected endpoints use JWT authentication.

Include the access token in the request header:

```text
Authorization: Bearer YOUR_TOKEN
```

Available roles include:

- ADMIN
- DOCTOR
- NURSE
- PATIENT
- LAB_TECHNICIAN

## Billing and Payments

The billing module supports invoice creation and retrieval.

The payment module integrates with Paystack for:

- Payment initialization.
- Payment verification.
- Payment webhook processing.

Use Paystack test credentials during development.

## Security Notes

- Keep credentials and API keys in `.env`.
- Do not commit sensitive information.
- Validate incoming requests.
- Protect patient medical information.
- Verify payments on the server.
- Review authentication and authorization on every protected route.
- AI-generated clinical content must be reviewed by qualified healthcare personnel.

**Important:** Review the AI routes' authentication and authorization configuration before exposing them publicly.

## Available Commands

| Command | Description |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start development server |
| `npm start` | Start production server |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:migrate` | Run database migrations |
| `npm run prisma:studio` | Open Prisma Studio |
| `npm run format` | Format project files |

## Testing

Run syntax checks on individual JavaScript files when needed:

```bash
node --check src/services/payment-service.js
```

Syntax checks do not replace integration and security testing.

## License

This project is licensed under the ISC License.