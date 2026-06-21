# ServeHub - Multi-Vendor Service Marketplace

A full-stack multi-vendor service marketplace built with Next.js 14+ (App Router), TypeScript, Tailwind CSS, and Prisma. ServeHub enables service vendors to list and manage their offerings while customers browse, book, and pay for services through a unified platform.

## Table of Contents

- [Tech Stack](#tech-stack)
- [Architecture Overview](#architecture-overview)
- [Database Schema (ERD)](#database-schema-erd)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [API Reference](#api-reference)
- [Authentication and Route Protection](#authentication-and-route-protection)
- [State Management](#state-management)
- [Deployment Guide](#deployment-guide)
- [Vibe Coding: Engineering Workflow](#vibe-coding-engineering-workflow)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14+ (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v3, shadcn/ui-style components (Radix UI primitives) |
| Backend | Next.js API Routes (RESTful, `/api/v1/` prefix) |
| Database | PostgreSQL 15 via Supabase (Prisma ORM v5) |
| Authentication | NextAuth.js v4 with JWT strategy + bcryptjs |
| Server State | TanStack Query v5 |
| Client State | Zustand v5 |
| Validation | Zod v4 |
| Payment | Mock/simulated Stripe gateway (sandbox pattern) |
| Dev Tools | Docker Compose (PostgreSQL + pgAdmin), ESLint, PostCSS |

---

## Architecture Overview

ServeHub follows a **modular monolith** architecture with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────────┐
│                      Next.js App Router                       │
├─────────────────────────────────────────────────────────────┤
│  Route Groups:  (public) | (protected) | (vendor) | (admin) │
├─────────────────────────────────────────────────────────────┤
│  Middleware.ts - JWT-based RBAC enforcement                  │
├─────────────────────────────────────────────────────────────┤
│  API Layer: /api/v1/* - RESTful endpoints                    │
│  - RFC 7807 error responses                                  │
│  - Cursor-based pagination                                   │
│  - Role-based access control                                 │
├─────────────────────────────────────────────────────────────┤
│  Data Layer: Prisma ORM -> PostgreSQL                        │
│  Auth Layer: NextAuth.js (JWT + CredentialsProvider)         │
├─────────────────────────────────────────────────────────────┤
│  External: Supabase (managed PostgreSQL) | Stripe (payments) │
└─────────────────────────────────────────────────────────────┘
```

**Key architectural decisions:**

- **Server Components by default** - Client components opt-in with `"use client"` directive
- **Route groups** for layout isolation - each user role gets its own layout and navigation
- **Centralized API helpers** - shared error formatting, pagination, auth checks
- **Global Prisma singleton** - avoids connection pool exhaustion in development

---

## Database Schema (ERD)

```mermaid
erDiagram
    users {
        String id PK
        String email UK
        String password_hash
        String full_name
        Role role
        String avatar_url
        Boolean is_active
        DateTime createdAt
        DateTime updatedAt
    }

    vendors {
        String id PK
        String user_id FK,UK
        String business_name
        String description
        String logo_url
        Boolean is_verified
        Decimal rating
        DateTime createdAt
        DateTime updatedAt
    }

    categories {
        String id PK
        String name
        String slug UK
        String icon
        String description
        String parent_id FK
    }

    services {
        String id PK
        String vendor_id FK
        String category_id FK
        String title
        String description
        Decimal price
        Int duration_minutes
        Boolean is_active
        DateTime createdAt
        DateTime updatedAt
    }

    orders {
        String id PK
        String user_id FK
        String service_id FK
        String vendor_id FK
        OrderStatus status
        DateTime scheduled_at
        Decimal total_amount
        String notes
        DateTime createdAt
        DateTime updatedAt
    }

    transactions {
        String id PK
        String order_id FK,UK
        String payment_method
        Decimal amount
        String currency
        TransactionStatus status
        String gateway_ref
        DateTime paid_at
        DateTime createdAt
        DateTime updatedAt
    }

    users ||--o| vendors : "has profile"
    users ||--o{ orders : "places"
    vendors ||--o{ services : "offers"
    vendors ||--o{ orders : "receives"
    categories ||--o{ services : "contains"
    categories ||--o{ categories : "parent-child"
    services ||--o{ orders : "booked via"
    orders ||--o| transactions : "paid by"
```

**Enums:**
- `Role`: ADMIN, VENDOR, USER
- `OrderStatus`: PENDING, CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED
- `TransactionStatus`: PENDING, COMPLETED, FAILED, REFUNDED

---

## Project Structure

```
multi_vendor_marketplace/
├── prisma/
│   ├── schema.prisma          # Database schema definition
│   └── seed.ts                # Seed script with sample data
├── src/
│   ├── app/
│   │   ├── (public)/          # Public pages (services, vendors, categories, auth)
│   │   ├── (protected)/       # Authenticated user pages (dashboard, checkout)
│   │   ├── (vendor)/          # Vendor dashboard and service management
│   │   ├── (admin)/           # Admin panel (users, vendors, orders)
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/  # NextAuth handler
│   │   │   └── v1/                  # RESTful API routes
│   │   │       ├── admin/           # Admin endpoints
│   │   │       ├── auth/            # Registration
│   │   │       ├── categories/      # Category CRUD
│   │   │       ├── orders/          # Order management
│   │   │       ├── services/        # Service listing/creation
│   │   │       ├── transactions/    # Payment records
│   │   │       ├── users/           # User management
│   │   │       └── vendors/         # Vendor profiles
│   │   └── layout.tsx         # Root layout with providers
│   ├── components/
│   │   ├── layout/            # Navbar, Footer, Sidebar
│   │   ├── providers/         # SessionProvider, QueryProvider
│   │   └── ui/                # Reusable UI primitives (Button, Card, etc.)
│   ├── hooks/                 # TanStack Query hooks
│   │   ├── use-services.ts
│   │   ├── use-orders.ts
│   │   ├── use-categories.ts
│   │   ├── use-vendors.ts
│   │   ├── use-admin.ts
│   │   └── use-vendor-services.ts
│   ├── lib/
│   │   ├── auth.ts            # NextAuth configuration
│   │   ├── prisma.ts          # Prisma client singleton
│   │   ├── api-helpers.ts     # Error responses, pagination, RBAC helpers
│   │   ├── utils.ts           # General utilities (cn, formatters)
│   │   └── validators/        # Zod schemas for request validation
│   └── middleware.ts          # Route protection and RBAC
├── docker-compose.yml         # PostgreSQL + pgAdmin
├── package.json
├── next.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

---

## Getting Started

### Prerequisites

- Node.js 20+ (22 recommended)
- npm 9+
- Docker and Docker Compose (for local PostgreSQL)
- A Supabase project (for production) or local PostgreSQL

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd multi_vendor_marketplace

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Start local PostgreSQL (via Docker)
docker-compose up -d

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate deploy

# Seed the database with sample data
npx prisma db seed

# Start development server
npm run dev
```

The application will be available at `http://localhost:3000`.

### Default Seed Users

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@servehub.com | password123 |
| Vendor | alice@servehub.com | password123 |
| Vendor | bob@servehub.com | password123 |
| User | charlie@servehub.com | password123 |
| User | diana@servehub.com | password123 |
| User | eve@servehub.com | password123 |

---

## Environment Variables

Create a `.env.local` file with the following variables:

```env
# Database - PostgreSQL connection string
DATABASE_URL="postgresql://servehub_user:servehub_pass@localhost:5432/servehub_db?schema=public"

# NextAuth.js
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here"  # Generate with: openssl rand -base64 32

# Stripe (optional - mock gateway used by default)
STRIPE_SECRET_KEY=""
STRIPE_PUBLISHABLE_KEY=""
STRIPE_WEBHOOK_SECRET=""
```

---

## Database Setup

### Local Development (Docker)

```bash
# Start PostgreSQL and pgAdmin
docker-compose up -d

# Access pgAdmin at http://localhost:5050
# Email: admin@servehub.local
# Password: admin
```

### Prisma Commands

```bash
# Generate client after schema changes
npx prisma generate

# Create a new migration
npx prisma migrate dev --name <migration-name>

# Deploy migrations to production
npx prisma migrate deploy

# Seed the database
npx prisma db seed

# Open Prisma Studio (visual editor)
npx prisma studio
```

---

## API Reference

All API endpoints are prefixed with `/api/v1/`. Errors follow the [RFC 7807](https://tools.ietf.org/html/rfc7807) Problem Details format.

### Error Response Format

```json
{
  "type": "https://httpstatuses.com/400",
  "title": "Validation Error",
  "status": 400,
  "detail": "Email is required"
}
```

### Pagination

All list endpoints use cursor-based pagination:

```
GET /api/v1/services?cursor=<last_item_id>&take=20
```

Response includes a `next_cursor` field. Pass it as the `cursor` parameter for the next page.

### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/v1/auth/register` | Public | User registration |
| GET | `/api/v1/services` | Public | List services (filterable) |
| GET | `/api/v1/services/:id` | Public | Service details |
| POST | `/api/v1/services` | Vendor | Create a service |
| PUT | `/api/v1/services/:id` | Vendor | Update a service |
| DELETE | `/api/v1/services/:id` | Vendor | Delete a service |
| GET | `/api/v1/categories` | Public | List categories |
| GET | `/api/v1/vendors` | Public | List vendors |
| GET | `/api/v1/vendors/:id` | Public | Vendor profile |
| GET | `/api/v1/orders` | Auth | List user orders |
| POST | `/api/v1/orders` | Auth | Place an order |
| PATCH | `/api/v1/orders/:id` | Auth | Update order status |
| GET | `/api/v1/transactions` | Auth | List transactions |
| GET | `/api/v1/admin/users` | Admin | List all users |
| GET | `/api/v1/admin/vendors` | Admin | List all vendors |
| PATCH | `/api/v1/admin/vendors/:id` | Admin | Verify/manage vendor |

---

## Authentication and Route Protection

### Backend: Middleware-based RBAC

The `src/middleware.ts` uses NextAuth's `withAuth` wrapper to enforce role-based access:

```typescript
// src/middleware.ts
import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token;

    // Admin routes - only ADMIN role
    if (pathname.startsWith("/admin") && token?.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/auth/signin", req.url));
    }

    // Vendor routes - only VENDOR or ADMIN roles
    if (
      pathname.startsWith("/vendor") &&
      token?.role !== "VENDOR" &&
      token?.role !== "ADMIN"
    ) {
      return NextResponse.redirect(new URL("/auth/signin", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl;
        // Public routes bypass auth entirely
        if (
          pathname.startsWith("/auth") ||
          pathname === "/" ||
          pathname.startsWith("/services") ||
          pathname.startsWith("/vendors") ||
          pathname.startsWith("/categories")
        ) {
          return true;
        }
        return !!token;
      },
    },
  }
);
```

### Backend: API Route Protection

Each API route handler uses the `getAuthenticatedSession` helper:

```typescript
// Example: Creating a service requires VENDOR or ADMIN role
import { getAuthenticatedSession } from "@/lib/api-helpers";

export async function POST(request: NextRequest) {
  const { error, session } = await getAuthenticatedSession(["VENDOR", "ADMIN"]);
  if (error) return error; // Returns 401 or 403 RFC 7807 response

  // session.user is guaranteed to be authenticated with correct role
  const vendor = await prisma.vendor.findUnique({
    where: { user_id: session!.user.id },
  });
  // ... create service
}
```

### Frontend: Layout-level Auth Guards

Protected route groups use client-side session checks with loading states:

```typescript
// src/app/(protected)/layout.tsx
"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function ProtectedLayout({ children }) {
  const { status } = useSession();
  const router = useRouter();

  if (status === "loading") {
    return <LoadingSkeleton />;
  }

  if (status === "unauthenticated") {
    router.push("/auth/signin");
    return null;
  }

  return <>{children}</>;
}
```

---

## State Management

### Server State: TanStack Query v5

All API data fetching uses custom hooks in `src/hooks/`:

```typescript
// src/hooks/use-services.ts
"use client";

import { useQuery } from "@tanstack/react-query";

export function useServices(params?: { category?: string; search?: string }) {
  return useQuery<ServicesResponse>({
    queryKey: ["services", params],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (params?.category) searchParams.set("category", params.category);
      if (params?.search) searchParams.set("search", params.search);
      const res = await fetch(`/api/v1/services?${searchParams.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch services");
      return res.json();
    },
  });
}

export function useService(id: string) {
  return useQuery<{ data: Service }>({
    queryKey: ["service", id],
    queryFn: async () => {
      const res = await fetch(`/api/v1/services/${id}`);
      if (!res.ok) throw new Error("Failed to fetch service");
      return res.json();
    },
    enabled: !!id,
  });
}
```

**Available hooks:**
- `useServices()` / `useService(id)` - Service listing and detail
- `useOrders()` - User order history
- `useCategories()` - Category listing
- `useVendors()` / `useVendor(id)` - Vendor profiles
- `useVendorServices()` - Vendor's own services
- `useAdminUsers()` / `useAdminVendors()` - Admin data

### Client State: Zustand v5

Zustand manages ephemeral UI state that does not need server synchronization:

```typescript
// Example: Cart store for checkout flow
import { create } from "zustand";

interface CartItem {
  serviceId: string;
  title: string;
  price: number;
  vendorName: string;
}

interface CartStore {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (serviceId: string) => void;
  clearCart: () => void;
  total: () => number;
}

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  addItem: (item) => set((state) => ({ items: [...state.items, item] })),
  removeItem: (serviceId) =>
    set((state) => ({
      items: state.items.filter((i) => i.serviceId !== serviceId),
    })),
  clearCart: () => set({ items: [] }),
  total: () => get().items.reduce((sum, item) => sum + item.price, 0),
}));
```

---

## Deployment Guide

### Vercel (Recommended)

1. **Push to GitHub** and connect the repository to Vercel.

2. **Set environment variables** in the Vercel dashboard:
   ```
   DATABASE_URL=<your-supabase-connection-string>
   NEXTAUTH_URL=https://your-domain.vercel.app
   NEXTAUTH_SECRET=<generated-secret>
   ```

3. **Build settings** (auto-detected):
   - Framework: Next.js
   - Build command: `npm run build`
   - Output directory: `.next`

4. **Database migrations**:
   ```bash
   # Run from local machine targeting production DB
   DATABASE_URL=<prod-url> npx prisma migrate deploy
   ```

### Docker (Self-hosted)

```dockerfile
FROM node:22-alpine AS base

FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --only=production

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
```

### Production Checklist

- [ ] Set `NEXTAUTH_SECRET` to a strong random value
- [ ] Configure `NEXTAUTH_URL` to your production domain
- [ ] Use a managed PostgreSQL instance (Supabase, RDS, etc.)
- [ ] Run `npx prisma migrate deploy` against production DB
- [ ] Enable HTTPS (handled by Vercel/reverse proxy)
- [ ] Set up monitoring and error tracking (Sentry, etc.)
- [ ] Configure rate limiting for production traffic

---

## Vibe Coding: Engineering Workflow

This project was built using an iterative AI-assisted development approach, commonly called "vibe coding." Below is a transparent breakdown of the process, including what worked, what did not, and the lessons learned.

### Prompt Structure and Iteration Strategy

The build followed a layered, incremental approach rather than asking for everything at once:

1. **Scaffold first** - Initial prompts focused on project structure: Next.js setup, Tailwind configuration, Prisma schema design, and route group organization. This established the foundation without tangling business logic.

2. **Authentication second** - NextAuth.js configuration with JWT strategy, credentials provider, and session callbacks. This needed to be in place before any protected functionality.

3. **API layer third** - RESTful endpoints with consistent patterns (RFC 7807 errors, cursor pagination, centralized auth helpers). Each resource (services, orders, vendors) was prompted separately to maintain focus.

4. **Frontend last** - UI components, pages, and client-side hooks. By this point, the API contracts were established, making the frontend mostly a wiring exercise.

### Where AI Succeeded

- **Boilerplate generation**: Prisma schema, API route handlers, and React component scaffolding were generated quickly and accurately. The repetitive nature of CRUD endpoints is where AI excels.

- **Consistent patterns**: Once the first API route was established (services), subsequent routes (orders, vendors, categories) followed the same structure with minimal correction needed.

- **Schema design**: The relational database design with proper foreign keys, enums, and indexes was generated correctly on the first attempt. The self-referencing categories table was handled cleanly.

- **Type safety**: TypeScript interfaces, Zod validation schemas, and Prisma-generated types provided end-to-end type safety that AI leveraged well.

- **Tailwind UI**: Component styling with Tailwind utility classes and Radix UI primitives produced visually consistent results without manual CSS debugging.

### Where AI Failed or Hallucinated

- **Import paths**: AI frequently confused the `@/` path alias resolution, generating imports like `@/components/Button` instead of `@/components/ui/button`. This required manual correction across multiple files.

- **Prisma version compatibility**: Early prompts generated Prisma 4.x syntax (e.g., `@prisma/client` import patterns) that did not work with Prisma 5.x. The `findMany` cursor API changed subtly between versions.

- **Tailwind v4 vs v3 configuration**: AI initially generated Tailwind v4 CSS-based configuration (`@theme` directives in CSS) when the project uses Tailwind v3 with `tailwind.config.ts`. This caused styling to silently break until the config format was corrected.

- **NextAuth type augmentation**: The JWT callback types needed manual declaration merging (`declare module "next-auth"`) that AI either omitted or generated incorrectly, causing TypeScript errors in session access.

- **API response inconsistency**: Without explicit guidance, different endpoints returned data in slightly different shapes (some wrapped in `{ data: ... }`, others returned raw arrays). A standardization pass was needed.

- **React 19 compatibility**: AI occasionally generated patterns from React 18 documentation that conflicted with React 19's stricter hydration checks and server component model.

### Lessons Learned

1. **Establish conventions first** - Define error format, response shape, file naming, and folder structure in the initial prompt. Correcting inconsistencies after the fact is expensive.

2. **One concern per prompt** - Mixing "create the API route AND the frontend page AND the tests" in a single prompt produces lower quality than focused, sequential requests.

3. **Validate immediately** - Running `npm run build` after every major generation step catches type errors and import issues early, before they compound.

4. **Provide examples, not just descriptions** - Showing AI an existing working route handler and saying "create the orders endpoint following this pattern" produces better results than describing the pattern in prose.

5. **Version-pin everything** - Specifying exact package versions in prompts prevents AI from mixing patterns across major versions of libraries.

---

## Scripts Reference

```bash
npm run dev        # Start development server (http://localhost:3000)
npm run build      # Production build
npm run start      # Start production server
npm run lint       # Run ESLint
```

---

## License

This project is for educational and demonstration purposes.
