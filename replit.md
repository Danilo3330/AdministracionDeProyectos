# Overview

This is a full-stack digital library application built for educational institutions. The system provides a resource sharing platform where teachers can upload educational materials (PDFs, presentations, videos, documents) and students can browse, search, and download these resources. The application features role-based access control with separate interfaces for teachers and students, along with comprehensive resource management and tracking capabilities.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

The client-side is built with React and TypeScript, using a modern component-based architecture:

- **UI Framework**: React with TypeScript for type safety
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent design
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation for type-safe form management
- **Build Tool**: Vite for fast development and optimized production builds

The application implements role-based routing, serving different interfaces for teachers (upload and management capabilities) and students (browsing and downloading resources).

## Backend Architecture

The server uses Express.js with TypeScript in a RESTful API design:

- **Runtime**: Node.js with ESM modules
- **Framework**: Express.js for HTTP server and middleware
- **Authentication**: Replit Auth integration with OpenID Connect for secure user authentication
- **Session Management**: PostgreSQL-backed sessions with connect-pg-simple
- **File Handling**: Multer middleware for multipart file uploads with size and type validation
- **API Design**: RESTful endpoints with proper HTTP status codes and error handling

The server implements middleware for request logging, authentication checks, and error handling.

## Data Storage Solutions

**Database**: PostgreSQL with Drizzle ORM for type-safe database operations:

- **ORM**: Drizzle ORM with schema-first approach for type safety
- **Connection**: Neon serverless PostgreSQL with connection pooling
- **Migrations**: Drizzle Kit for database schema management
- **Schema Design**: Relational model with users, resources, resource access tracking, and sessions

**File Storage**: Local filesystem storage for uploaded files with organized directory structure and metadata tracking in the database.

## Authentication and Authorization

**Authentication System**: Replit Auth (OpenID Connect):

- **Provider**: Replit OIDC for secure authentication
- **Session Storage**: PostgreSQL-backed sessions for persistence
- **Role Management**: User roles (teacher/student) determine interface and permissions
- **Route Protection**: Middleware-based authentication checks on protected endpoints

**Authorization Logic**: Role-based access control where teachers can upload and manage resources while students have read-only access to public resources.

## External Dependencies

**Database Services**:
- Neon PostgreSQL for serverless database hosting
- Drizzle ORM for type-safe database operations

**Authentication Services**:
- Replit Auth (OpenID Connect) for user authentication and authorization

**UI Components**:
- Radix UI primitives for accessible component foundations
- shadcn/ui component library for consistent design system
- Tailwind CSS for utility-first styling

**Development Tools**:
- Vite for build tooling and development server
- TypeScript for static type checking
- ESBuild for production bundling

**Key Libraries**:
- TanStack Query for data fetching and caching
- React Hook Form for form management
- Zod for runtime type validation
- Multer for file upload handling
- Express session management with PostgreSQL store