# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

**Fitometer** is a comprehensive gym management system built with Next.js, TypeScript, Supabase, and Tailwind CSS. It features a complete CRM for gym operations including member management, trainer management, activities, packages, payments, and analytics.

## Common Development Commands

### Development Server
```bash
npm run dev        # Start development server on http://localhost:3000
pnpm dev          # Alternative if using pnpm
```

### Building and Production
```bash
npm run build     # Build production application
npm run start     # Start production server
npm run lint      # Run Next.js linting
```

### Database Management (Supabase)
```bash
# Local development with Supabase CLI
supabase start           # Start local Supabase instance
supabase stop            # Stop local Supabase instance
supabase status          # Check status of local instance
supabase db reset        # Reset local database and apply migrations
```

### Database Schema
The enhanced database schema is located in `scripts/enhanced-schema.sql`. Key tables include:
- `members` - Member information with PT details
- `trainers` - Trainer management
- `activities` - Gym activities (limited to 5)
- `packages` - Membership packages (limited to 5)  
- `payments` - Payment tracking with multiple methods
- `daily_checkins` - Member check-in/out tracking
- `pt_reports` - Personal trainer session reports

## Architecture Overview

### Tech Stack
- **Frontend**: Next.js 14 with App Router, TypeScript
- **Styling**: Tailwind CSS with custom design system
- **UI Components**: Radix UI primitives with custom styling
- **State Management**: Zustand with persistence
- **Database**: Supabase (PostgreSQL) with real-time subscriptions
- **Authentication**: Supabase Auth (with demo mode fallback)
- **Animations**: Framer Motion
- **Forms**: React Hook Form with Zod validation

### Project Structure
```
├── app/                    # Next.js App Router pages
│   ├── layout.tsx         # Root layout with metadata
│   └── page.tsx           # Landing page
├── components/            # Reusable UI components
│   ├── ui/               # Base UI components (shadcn/ui)
│   ├── app-sidebar.tsx   # Main navigation sidebar
│   ├── smart-member-form.tsx # Advanced member registration form
│   └── dashboard-header.tsx  # Dashboard header component
├── lib/                   # Utility libraries and configurations
│   ├── store.ts          # Zustand stores for state management
│   ├── supabase.ts       # Supabase client configuration
│   ├── utils.ts          # Utility functions
│   └── demo-data.ts      # Demo data for development
├── scripts/              # Database scripts
│   └── enhanced-schema.sql # Complete database schema
├── supabase/             # Supabase configuration
│   └── config.toml       # Local Supabase settings
└── middleware.ts         # Authentication middleware
```

### State Management Architecture
The application uses Zustand for client-side state management with separate stores for:
- **Members Store** (`useMemberStore`) - Member CRUD operations and check-ins
- **Trainers Store** (`useTrainerStore`) - Trainer management and duty tracking  
- **Activities Store** (`useActivityStore`) - Activity management (max 5)
- **Packages Store** (`usePackageStore`) - Package management (max 5)
- **Payments Store** (`usePaymentStore`) - Payment tracking with multiple methods
- **PT Logs Store** (`usePTLogStore`) - Personal trainer session logging
- **Check-in Store** (`useCheckInStore`) - Daily member/trainer check-ins
- **Settings Store** (`useSettingsStore`) - Gym configuration
- **Ratings Store** (`useRatingStore`) - Member rating system

### Database Design Patterns
- **UUID Primary Keys** - All tables use UUID primary keys for scalability
- **Audit Trails** - `created_at` and `updated_at` timestamps with triggers
- **JSONB Storage** - Complex data like emergency contacts stored as JSONB
- **Soft Deletes** - Status-based deactivation rather than hard deletes
- **Indexing Strategy** - Strategic indexes on frequently queried columns

### Authentication & Authorization
- **Dual Mode**: Works with Supabase Auth or in demo mode (no auth required)
- **Middleware Protection**: Protected routes redirect to login when auth is configured
- **Environment Detection**: Automatically detects Supabase configuration availability

### Component Architecture
- **Smart Components** - Complex forms like `SmartMemberForm` handle advanced workflows
- **Compound Components** - UI components built with Radix UI primitives
- **Animation Components** - Framer Motion integration for smooth interactions
- **Responsive Design** - Mobile-first approach with Tailwind responsive utilities

## Development Guidelines

### Database Operations
- Always use the Supabase client through `lib/supabase.ts`
- Handle both authenticated and demo modes gracefully
- Use the enhanced schema for proper table structure
- Leverage JSONB for complex data structures

### State Management
- Use appropriate Zustand store for domain-specific operations
- Persist important state using Zustand middleware
- Handle async operations within store actions
- Maintain data consistency across stores

### Form Handling
- Use `SmartMemberForm` as reference for complex multi-step forms
- Implement proper validation with error handling
- Support file uploads for attachments
- Handle multiple payment methods in forms

### Styling and UI
- Follow the established Tailwind design system
- Use Radix UI primitives for accessibility
- Implement consistent animation patterns with Framer Motion
- Maintain responsive design principles

### API Integration
- Structure API routes following Next.js 14 App Router conventions
- Handle Supabase client/server-side operations appropriately
- Implement proper error handling and validation
- Support both real-time and traditional CRUD operations

## Environment Configuration

### Required Environment Variables (Production)
```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Local Development
- Run `supabase start` for local database
- Default ports: API (54321), DB (54322), Studio (54323)
- Database accessible at: postgresql://postgres:postgres@127.0.0.1:54322/postgres

### Demo Mode
When Supabase environment variables are not set, the application automatically runs in demo mode with:
- No authentication required
- Local state persistence only
- Sample data from `lib/demo-data.ts`

## Key Business Logic

### Member Management
- Comprehensive member profiles with emergency contacts
- Government ID verification and file attachments
- Personal trainer assignment and tracking
- Package subscription management
- Rating and feedback system

### Payment System
- Multiple payment method support per transaction
- Credit/debit transaction directions
- Invoice generation and tracking
- Balance management and due date tracking
- Monthly revenue calculations

### Activity & Package Limits
- Maximum 5 activities per gym
- Maximum 5 packages per gym
- Capacity management for activities
- Subscriber tracking for packages

### Check-in System
- Daily member check-in/out tracking
- Auto-checkout functionality
- Trainer duty management
- Real-time presence tracking

This architecture supports a full-featured gym management system with scalability considerations and modern development practices.
