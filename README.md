# AI-Integrated Telemedicine Platform

A full-stack telemedicine application connecting patients, doctors, health workers, and pharmacies through a unified digital platform. Features video consultations, AI-powered medical assistant chat, home visit management, e-prescriptions, digital health records, billing, and pharmacy inventory management.

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite 8, Material UI 9, Framer Motion, React Router 7, Axios |
| **Backend** | Java 21, Spring Boot 4.1.x, Spring Security, Spring Data MongoDB |
| **Database** | MongoDB |
| **Video** | LiveKit Cloud (WebRTC) |
| **AI** | Ollama (Llama3) – local AI medical assistant |
| **Auth** | JWT (jjwt), BCrypt |

## User Roles

- **Patient** – Register, discover providers, book appointments, video consultations, e-prescriptions, health records, home visit requests, invoices, medicine reminders, AI assistant
- **Doctor** – Manage patients, video consultations, prescribe medications, request investigations, review records, manage schedule, audit logs
- **Health Worker** – Handle home visit requests (accept, schedule, en-route, arrive, complete), plan daily visits, register patients in the field
- **Pharmacy** – Manage inventory, fulfill prescriptions, generate invoices
- **Admin** – User management, document verification, system oversight

## Prerequisites

- Java 21 (JDK)
- Node.js 18+
- MongoDB (running on `localhost:27017`)
- Ollama (optional, for AI chat) – `ollama pull llama3`

## Getting Started

### Backend

```bash
cd telemedicine-backend
mvnw clean compile
mvnw spring-boot:run
```

The API runs on `http://localhost:8080/api/v1`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The dev server runs on `http://localhost:5173`.

### Default Test Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@telemedicine.com | Admin@123 |
| Patient | patient@test.com | Test@123 |
| Doctor | doctor@test.com | Test@123 |
| Health Worker | hw@test.com | Test@123 |
| Pharmacy | pharmacy@test.com | Test@123 |

## Configuration

Key settings in `telemedicine-backend/src/main/resources/application.properties`:

| Property | Default |
|---|---|
| MongoDB URI | `mongodb://localhost:27017/test` |
| JWT expiration | 24 hours |
| Max file upload | 5 MB |
| Ollama model | `llama3` |
| LiveKit Cloud | `telemedicine-f7k3xsv0.livekit.cloud` |

## AI Medical Assistant

The platform includes a local AI chat powered by Ollama. It validates queries to ensure only medical/health topics are answered and always includes a professional healthcare disclaimer.

## Known Issues

- `NotificationService` is missing visit-related notification methods referenced by `HealthWorkerRequestService` – backend does not compile cleanly without these.
