# CivicTrack

## Overview

CivicTrack is a civic engagement platform that allows citizens to report local issues like infrastructure problems, safety concerns, and municipal issues. Users can report issues with photos and location data, view issues on an interactive map, support issues reported by others, and track the status of reports through a municipal workflow. The platform includes admin functionality for managing flagged content and updating issue statuses.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React SPA** with TypeScript using Vite as the build tool
- **shadcn/ui** component library with Radix UI primitives for consistent, accessible components
- **TailwindCSS** for styling with custom CSS variables for civic-themed colors
- **Wouter** for client-side routing instead of React Router
- **TanStack Query** for server state management, API caching, and synchronization
- **React Hook Form** with Zod validation for form handling
- **Leaflet** integration for interactive mapping functionality

### Backend Architecture
- **Express.js** REST API server with TypeScript
- **Middleware-based** request logging and error handling
- **Multer** for handling photo uploads with file validation
- **Custom storage layer** abstraction for database operations
- **Vite integration** for development with HMR support

### Database Design
- **PostgreSQL** with Drizzle ORM for type-safe database operations
- **Neon Database** serverless PostgreSQL for cloud deployment
- **Schema-driven** approach with shared types between client and server
- **Relational design** supporting users, issues, status history, supports, and flags
- **JSON storage** for photo arrays and flexible data structures

### Data Models
- **Users**: Basic user management with admin roles
- **Issues**: Core entity with location, photos, categorization, and status tracking
- **Issue Status History**: Audit trail for status changes
- **Issue Supports**: Many-to-many relationship for user issue endorsements
- **Issue Flags**: Content moderation system for community reporting

### Authentication & Authorization
- **Mock authentication** system for demo purposes (easily replaceable)
- **Session-based** approach with admin role distinction
- **Anonymous reporting** support for user privacy

### File Management
- **Local file storage** in uploads directory for photos
- **Static file serving** through Express middleware
- **File validation** with size limits and MIME type restrictions
- **Multi-photo support** per issue report

### API Design
- **RESTful endpoints** with consistent response patterns
- **Location-based queries** with radius filtering for map functionality
- **Aggregated data endpoints** for statistics and analytics
- **CRUD operations** for all major entities
- **Bulk operations** for filtering and sorting

### State Management
- **Server state** managed through TanStack Query with invalidation strategies
- **Local state** handled by React hooks for UI interactions
- **Form state** managed by React Hook Form with validation
- **Geolocation state** through custom hooks

### Development Workflow
- **Monorepo structure** with shared schema between client and server
- **Hot reloading** in development with Vite
- **TypeScript** throughout the stack for type safety
- **Path aliases** for clean imports and better developer experience

## External Dependencies

### Core Framework Dependencies
- **React 18** with TypeScript for the frontend framework
- **Express.js** for the backend server framework
- **Vite** for build tooling and development server

### Database & ORM
- **Drizzle ORM** for type-safe database operations and migrations
- **@neondatabase/serverless** for serverless PostgreSQL connections
- **Neon Database** cloud PostgreSQL service

### UI & Styling
- **shadcn/ui** component system built on Radix UI
- **TailwindCSS** for utility-first styling
- **Radix UI** primitives for accessible component foundations
- **Lucide Icons** for consistent iconography

### Data Management
- **TanStack Query** for server state management and caching
- **React Hook Form** for form state and validation
- **Zod** for runtime type validation and schema definitions

### Mapping & Location
- **Leaflet** for interactive maps
- **Browser Geolocation API** for user location services
- **OpenStreetMap** tiles for map data

### File Handling
- **Multer** for handling multipart form uploads
- **Local file system** for photo storage

### Development Tools
- **TypeScript** for static type checking
- **ESBuild** for production builds
- **Replit integration** with development banner and cartographer plugin