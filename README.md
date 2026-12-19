# FleetFlow – Smart Delivery Management System

FleetFlow is a full-stack delivery management platform designed to streamline last-mile delivery operations. It provides a centralized workspace for managing stores, riders, customers, orders, and live delivery tracking while maintaining a secure role-based authentication system.

The application simulates a real-world logistics environment where administrators can monitor deliveries, assign riders, track fleet movement, and analyze operational performance through an interactive dashboard.

---

## Project Overview

FleetFlow was developed as a full-stack web application to demonstrate modern software engineering practices including RESTful API development, secure authentication, database management, real-time dashboard visualization, and responsive frontend development.

The system focuses on the complete delivery lifecycle—from order creation to successful delivery—while providing live operational visibility through an interactive map interface.

---

## Key Features

### Authentication & Authorization

- Secure JWT-based authentication
- Role-based access control
- Protected API routes
- Secure password hashing
- Session validation
- Persistent login support

### Order Management

- Create, update and manage delivery orders
- Track order status throughout its lifecycle
- Automatic order cancellation for expired assignments
- Real-time status updates
- Order validation and error handling

### Rider Management

- Rider availability management
- Online / Offline status
- Delivery assignment tracking
- Rider profile management
- Live operational monitoring

### Store & Customer Management

- Store management
- Customer information management
- Warehouse / Hub representation
- Relationship mapping between stores, customers and riders

### Delivery Operations

- Automatic rider assignment
- Delivery lifecycle tracking
- Route visualization
- Estimated delivery monitoring
- Active fleet overview

### Live Operations Dashboard

- Fleet status overview
- Order statistics
- Operational metrics
- Active deliveries
- Delivery performance insights
- Interactive management interface

### Analytics

- Delivery statistics
- Rider performance metrics
- Order distribution
- Operational charts
- Business insights

### Interactive Map

- Built using Leaflet and OpenStreetMap
- Rider tracking
- Store locations
- Customer locations
- Warehouse locations
- Delivery route visualization
- Live telemetry updates

---

# Technology Stack

## Frontend

- React
- Vite
- React Router
- Axios
- Leaflet
- OpenStreetMap
- CSS

## Backend

- Node.js
- Express.js
- Prisma ORM
- JWT Authentication
- bcrypt
- REST APIs

## Database

- PostgreSQL

## Development Tools

- Git
- GitHub
- VS Code
- Prisma Studio
- Postman

---

# Project Structure

```
FleetFlow
│
├── backend
│   ├── prisma
│   ├── src
│   │   ├── controllers
│   │   ├── services
│   │   ├── repositories
│   │   ├── middleware
│   │   ├── routes
│   │   ├── config
│   │   └── utils
│   └── tests
│
├── src
│   ├── components
│   ├── pages
│   ├── services
│   ├── hooks
│   ├── context
│   └── assets
│
└── README.md
```

---

# System Workflow

1. Administrator logs into the application.
2. Stores, riders and customers are managed from their respective modules.
3. Orders are created for customers.
4. Riders receive assignments.
5. Delivery progress is monitored through the dashboard.
6. Live rider movement is visualized on the map.
7. Order status updates throughout the delivery lifecycle.
8. Analytics provide operational insights.

---

# Authentication Flow

1. User logs in using registered credentials.
2. Server validates credentials.
3. JWT token is generated.
4. Token is securely stored.
5. Protected API requests include the token.
6. Backend verifies the token before granting access.

---

# Database

FleetFlow uses PostgreSQL with Prisma ORM.

The database manages:

- Users
- Roles
- Riders
- Stores
- Customers
- Orders
- Assignments
- Delivery Status

Prisma handles:

- Schema management
- Migrations
- Query generation
- Database relationships

---

# API Architecture

The backend follows a layered architecture.

```
Client

↓

Routes

↓

Controllers

↓

Services

↓

Repositories

↓

Prisma ORM

↓

PostgreSQL
```

This separation improves maintainability, testing and scalability.

---

# Security Features

- JWT authentication
- Password hashing using bcrypt
- Protected routes
- Role-based authorization
- Request validation
- Environment variable configuration
- Secure API architecture

---

# Installation

## Clone the repository

```bash
git clone <repository-url>
```

```bash
cd FleetFlow
```

---

## Install Frontend Dependencies

```bash
npm install
```

---

## Install Backend Dependencies

```bash
cd backend
npm install
```

---

## Configure Environment Variables

Create the required `.env` files.

Backend example:

```env
PORT=5000
DATABASE_URL=your_database_url
JWT_SECRET=your_secret
REFRESH_SECRET=your_refresh_secret
CLIENT_URL=http://localhost:5173
```

Frontend example:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_USE_MOCK_API=false
```

---

## Run Database Migrations

```bash
npx prisma migrate dev
```

Generate Prisma Client

```bash
npx prisma generate
```

---

## Start Backend

```bash
npm run dev
```

---

## Start Frontend

```bash
npm run dev
```

---

# Default Login

Administrator

```
Email:
ops@fleetflow.io

Password:
FleetFlow@2026
```

Rider

```
Email:
arjun.rider@fleetflow.io

Password:
FleetFlow@2026
```

---

# Screenshots

Add screenshots of:

- Login
- Dashboard
- Orders
- Riders
- Live Operations
- Analytics
- Map View

---

# Future Improvements

Possible future enhancements include:

- Real-time WebSocket communication
- Push notifications
- Mobile application
- GPS integration
- Route optimization algorithms
- Multi-warehouse support
- Delivery ETA prediction
- Email notifications
- Admin reporting exports

---

# Learning Outcomes

This project helped strengthen practical knowledge of:

- Full Stack Development
- REST API Design
- React Development
- Express.js
- PostgreSQL
- Prisma ORM
- JWT Authentication
- Role-Based Authorization
- Software Architecture
- Database Design
- Git Workflow
- Project Structure
- Deployment Preparation

---

# License

This project was developed as part of an internship assignment for educational and evaluation purposes.