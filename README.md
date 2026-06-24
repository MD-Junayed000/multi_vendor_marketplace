# ServeHub - Multi-Vendor Service Marketplace

A full-stack multi-vendor service marketplace built with Next.js 14+ (App Router), TypeScript, Tailwind CSS, and Prisma. ServeHub enables service vendors to list and manage their offerings while customers browse, book, and pay for services through a unified platform.

## Table of Contents

- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
- [Data Flow](#data-flow)
- [User Flows](#user-flows)
- [Database Schema (ERD)](#database-schema-erd)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [API Reference](#api-reference)
- [Authentication and Route Protection](#authentication-and-route-protection)
- [State Management](#state-management)
- [Deployment Guide](#deployment-guide)
- [Troubleshooting](#troubleshooting)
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

## System Architecture

ServeHub follows a **modular monolith** architecture built on Next.js App Router with clear separation of concerns across presentation, API, and data layers.

### High-Level Architecture Diagram

```mermaid
graph TB
    subgraph Client["Client Layer (Browser)"]
        RC[React Components<br/>Server + Client]
        TQ[TanStack Query v5<br/>Server State Cache]
        ZS[Zustand v5<br/>Client State - Cart]
        NA[NextAuth Session<br/>JWT Token]
    end

    subgraph NextJS["Next.js Application Server"]
        MW[Middleware.ts<br/>RBAC + Route Protection]
        
        subgraph RouteGroups["Route Groups (Pages)"]
            PUB["(public)<br/>/services, /vendors,<br/>/categories, /auth"]
            PROT["(protected)<br/>/dashboard, /checkout"]
            VEND["(vendor)<br/>/vendor/dashboard,<br/>/vendor/services,<br/>/vendor/orders"]
            ADM["(admin)<br/>/admin/dashboard,<br/>/admin/users,<br/>/admin/vendors"]
        end
        
        subgraph API["API Layer (/api/v1/*)"]
            AUTH_API[Auth Routes<br/>register, NextAuth]
            SVC_API[Service Routes<br/>CRUD + search]
            ORD_API[Order Routes<br/>create, update status]
            VND_API[Vendor Routes<br/>profile, services, orders]
            ADM_API[Admin Routes<br/>users, vendors, stats]
            TXN_API[Transaction Routes<br/>payment records]
        end
        
        subgraph Core["Core Libraries"]
            HELPERS[api-helpers.ts<br/>RFC 7807 errors,<br/>pagination, RBAC]
            AUTHLIB[auth.ts<br/>NextAuth config,<br/>JWT callbacks]
            VALID[validators/<br/>Zod schemas]
        end
    end

    subgraph Data["Data Layer"]
        PRISMA[Prisma ORM v5<br/>Type-safe queries]
        PG[(PostgreSQL 15<br/>via Supabase)]
    end

    subgraph External["External Services"]
        SUPA[Supabase<br/>Managed DB + Storage]
        PAY[Payment Gateway<br/>Mock/Stripe Sandbox]
    end

    RC --> TQ
    RC --> ZS
    RC --> NA
    TQ -->|fetch /api/v1/*| MW
    MW -->|role check| RouteGroups
    MW -->|passthrough| API
    API --> HELPERS
    API --> AUTHLIB
    API --> VALID
    API --> PRISMA
    PRISMA --> PG
    PG -.->|hosted on| SUPA
    ORD_API -->|payment processing| PAY
```

### Component Interaction Summary

```
Browser Request
    |
    v
[Next.js Middleware] -- checks JWT token, enforces role-based access
    |
    |-- Page Request --> [Server/Client Component] --> [TanStack Query Hook] --> [API Route]
    |-- API Request  --> [API Route Handler]
                              |
                              v
                    [getAuthenticatedSession()] -- validates session + role
                              |
                              v
                    [Zod Validator] -- validates request body/params
                              |
                              v
                    [Prisma Client] -- executes DB query
                              |
                              v
                    [PostgreSQL] -- returns data
                              |
                              v
                    [RFC 7807 Response] -- standardized JSON response
```

### Key Architectural Decisions

| Decision | Rationale |
|----------|-----------|
| Server Components by default | Reduces client bundle size; client components opt-in with `"use client"` |
| Route groups for layout isolation | Each user role gets its own navigation, sidebar, and layout without conflicts |
| Centralized API helpers | Consistent error formatting (RFC 7807), pagination, and auth checks across all endpoints |
| Global Prisma singleton | Prevents connection pool exhaustion during hot module reloading in development |
| JWT strategy (not session DB) | Stateless auth scales horizontally without session storage overhead |
| Cursor-based pagination | More performant than offset-based for large datasets; stable under concurrent writes |
| Zustand for cart only | Minimal client state; server state handled entirely by TanStack Query |
| Mock payment gateway | Enables full checkout flow testing without Stripe account; easy to swap for production |

---

## Data Flow

### Request Lifecycle (Service Booking Example)

```mermaid
sequenceDiagram
    participant U as User Browser
    participant MW as Middleware
    participant API as API Route
    participant AUTH as Auth Helper
    participant ZOD as Zod Validator
    participant DB as Prisma/PostgreSQL
    participant PAY as Payment Gateway

    U->>MW: POST /api/v1/orders (JWT in cookie)
    MW->>MW: Verify JWT token exists
    MW->>API: Forward request
    API->>AUTH: getAuthenticatedSession(["USER"])
    AUTH->>AUTH: Decode JWT, check role
    AUTH-->>API: Session { user.id, user.role }
    API->>ZOD: Validate request body
    ZOD-->>API: Parsed { serviceId, scheduledAt, notes }
    API->>DB: prisma.$transaction([createOrder, createTransaction])
    DB-->>API: Order + Transaction records
    API->>PAY: processPayment(amount, method)
    PAY-->>API: { gateway_ref, status: COMPLETED }
    API->>DB: Update transaction status + gateway_ref
    DB-->>API: Updated transaction
    API-->>U: 201 { data: { order, transaction } }
```

### State Management Data Flow

```mermaid
flowchart LR
    subgraph Server["Server (PostgreSQL)"]
        DB[(Database)]
    end

    subgraph API["Next.js API Routes"]
        ROUTE["/api/v1/*"]
    end

    subgraph ClientState["Client State Layer"]
        TQ["TanStack Query<br/>(services, orders,<br/>vendors, categories)"]
        ZU["Zustand Store<br/>(cart items,<br/>scheduledAt, notes)"]
    end

    subgraph UI["React Components"]
        PAGE[Page Components]
    end

    DB <-->|Prisma ORM| ROUTE
    ROUTE <-->|HTTP JSON| TQ
    TQ -->|cached data| PAGE
    ZU -->|cart state| PAGE
    PAGE -->|user actions| TQ
    PAGE -->|add/remove items| ZU
```

---

## User Flows

### End-User Flow (Customer)

```mermaid
flowchart TB
    START(["User visits ServeHub"]) --> BROWSE["Browse /services page"]
    BROWSE --> FILTER{"Apply filters?"}
    FILTER -- Search by keyword --> SEARCH["Filter results"]
    FILTER -- Filter by category --> CAT["Category filter"]
    FILTER -- No filter --> LIST["View service list"]
    SEARCH --> LIST
    CAT --> LIST
    LIST --> DETAIL["Click service → /services/:id"]
    DETAIL --> AUTH{"Authenticated?"}
    AUTH -- No --> SIGNIN["Redirect to /auth/signin"]
    SIGNIN --> REG{"New user?"}
    REG -- Yes --> SIGNUP["/auth/signup → POST /api/v1/auth/register"]
    REG -- No --> LOGIN["Sign in with credentials"]
    SIGNUP --> LOGIN
    LOGIN --> DETAIL
    AUTH -- Yes --> CART["Add to cart — Zustand store"]
    CART --> CHECKOUT["Navigate to /checkout"]
    CHECKOUT --> SCHEDULE["Set schedule date and notes"]
    SCHEDULE --> PAY["Submit order"]
    PAY --> ORDER["POST /api/v1/orders<br>Creates order and transaction atomically"]
    ORDER --> CONFIRM["Order confirmed<br>Status: PENDING → CONFIRMED"]
    CONFIRM --> DASH["View order in /dashboard"]
    DASH --> TRACK["Track order status updates"]

    style FILTER stroke:#000000,fill:#FFE0B2
    style DETAIL fill:#C8E6C9
    style AUTH fill:#FFCDD2
    style TRACK fill:#E1BEE7
```

**Step-by-step End-User journey:**

1. **Browse Services** - Visit `/services` to see all available services with search and category filtering
2. **View Details** - Click any service to see full description, pricing, duration, and vendor info at `/services/:id`
3. **Sign Up / Sign In** - If not authenticated, sign up at `/auth/signup` or sign in at `/auth/signin`
4. **Add to Cart** - Click "Book Now" to add the service to the cart (Zustand store)
5. **Checkout** - Navigate to `/checkout`, optionally set a scheduled date and add notes
6. **Place Order** - Submit the order; the system creates an order and transaction atomically
7. **Track Orders** - View all orders and their statuses on the `/dashboard` page

---

### Vendor Flow (Service Provider)

```mermaid
flowchart TB
    START(["Vendor signs in"]) --> VDASH["/vendor/dashboard<br>View stats and recent orders"]
    VDASH --> MANAGE{"What to do?"}
    MANAGE -- Manage Services --> SLIST["/vendor/services<br>List all services"]
    SLIST --> SADD["Add new service<br>POST /api/v1/services"] & SEDIT["Edit existing service<br>PUT /api/v1/services/:id"] & SDEL["Delete service<br>DELETE /api/v1/services/:id"]
    MANAGE -- Manage Orders --> OLIST["/vendor/orders<br>View incoming orders"]
    OLIST --> OSTATUS["Update order status<br>PATCH /api/v1/vendors/orders"]
    OSTATUS --> PROGRESS["PENDING → CONFIRMED → IN_PROGRESS → COMPLETED"]
    MANAGE -- Profile --> SETTINGS["/vendor/settings<br>Update business information"]
    SETTINGS --> PROFILE["PUT /api/v1/vendors/profile<br>Business name, description, and logo"]

    style START fill:#FFCDD2
    style VDASH fill:#FFE0B2
    style MANAGE fill:#C8E6C9
```

**Step-by-step Vendor journey:**

1. **Sign In** - Log in with vendor credentials (role: VENDOR)
2. **Dashboard** - View overview stats: total services, pending orders, revenue at `/vendor/dashboard`
3. **Create Services** - Add new service offerings with title, description, price, duration, and category
4. **Manage Services** - Edit or deactivate existing services from `/vendor/services`
5. **Process Orders** - View incoming orders at `/vendor/orders` and update their status
6. **Update Profile** - Manage business name, description, and logo at `/vendor/settings`

---

### Admin Flow (Platform Administrator)


```mermaid
flowchart TB
    START(["Admin signs in"]) --> ADASH["/admin/dashboard<br>Platform overview statistics"]
    ADASH --> MANAGE{"Admin actions"}
    MANAGE -- User Management --> USERS["/admin/users<br>GET /api/v1/admin/users"]
    USERS --> UDETAIL["View user details<br>Activate or deactivate accounts"]
    MANAGE -- Vendor Management --> VENDORS["/admin/vendors<br>GET /api/v1/admin/vendors"]
    VENDORS --> VERIFY["Verify vendor<br>PATCH /api/v1/admin/vendors/:id"]
    VERIFY --> VERIFIED["Vendor marked as verified<br>Appears in public listings"]
    MANAGE -- Order Oversight --> ORDERS["/admin/orders<br>View all platform orders"]
    ORDERS --> RESOLVE["Resolve disputes<br>Update order status"]
    MANAGE -- Platform Statistics --> STATS["GET /api/v1/admin/stats<br>Revenue, user count, and order volume"]

    style START fill:#757575
    style ADASH fill:#BBDEFB
```


**Step-by-step Admin journey:**

1. **Sign In** - Log in with admin credentials (role: ADMIN)
2. **Dashboard** - View platform-wide stats: total users, vendors, orders, and revenue at `/admin/dashboard`
3. **Manage Users** - View all users, activate/deactivate accounts at `/admin/users`
4. **Verify Vendors** - Review and verify new vendor applications at `/admin/vendors`
5. **Monitor Orders** - Oversee all platform orders and resolve disputes at `/admin/orders`

---

### Authentication Flow (All Roles)

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant NA as NextAuth.js
    participant API as /api/v1/auth/register
    participant DB as PostgreSQL

    Note over U,DB: Registration Flow
    U->>FE: Fill signup form
    FE->>API: POST { email, password, full_name, role }
    API->>API: Zod validation
    API->>API: bcrypt.hash(password, 12)
    API->>DB: prisma.user.create()
    DB-->>API: User record
    API-->>FE: 201 Success

    Note over U,DB: Sign-in Flow
    U->>FE: Fill signin form
    FE->>NA: signIn("credentials", { email, password })
    NA->>DB: Find user by email
    DB-->>NA: User record (with password_hash)
    NA->>NA: bcrypt.compare(password, hash)
    NA->>NA: Generate JWT (30-day expiry)
    NA-->>FE: Set session cookie
    FE-->>U: Redirect to dashboard

    Note over U,DB: Subsequent Requests
    U->>FE: Navigate to protected page
    FE->>NA: useSession() / getServerSession()
    NA->>NA: Decode JWT from cookie
    NA-->>FE: Session { user: { id, email, role, full_name } }
```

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

### Option A: Vercel + Supabase (Recommended for Production)

This is the recommended production deployment path. Vercel handles the Next.js application, and Supabase provides a managed PostgreSQL database.

#### Step 1: Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign up or log in
2. Click **New Project** and select your organization
3. Fill in:
   - **Project name**: `servehub` (or your preferred name)
   - **Database password**: Generate a strong password (save this!)
   - **Region**: Choose the closest to your users
4. Click **Create new project** and wait for provisioning (about 2 minutes)

#### Step 2: Get Your Database Connection String

1. In Supabase dashboard, go to **Settings** > **Database**
2. Under **Connection string**, select **URI** tab
3. Copy the connection string (it looks like):
   ```
   postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true
   ```
4. Also copy the **Direct connection** string (used for migrations):
   ```
   postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres
   ```

> **Important**: The pooler connection (port 6543) is for your application runtime. The direct connection (port 5432) is for running migrations.

#### Step 3: Run Database Migrations

From your local machine, run migrations against your Supabase database:

```bash
# Set the direct connection URL (port 5432, not the pooler)
export DATABASE_URL="postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"

# Generate Prisma client
npx prisma generate

# Deploy migrations to production
npx prisma migrate deploy

# Seed with sample data (optional, for testing)
npx prisma db seed
```

#### Step 4: Deploy to Vercel

1. Push your code to GitHub:
   ```bash
   git remote add origin https://github.com/your-username/servehub.git
   git push -u origin main
   ```

2. Go to [vercel.com](https://vercel.com) and sign in with GitHub

3. Click **Add New** > **Project**

4. Import your repository from the list

5. Configure the project:
   - **Framework Preset**: Next.js (auto-detected)
   - **Root Directory**: `./` (leave as default)
   - **Build Command**: `npx prisma generate && npm run build`
   - **Output Directory**: `.next` (auto-detected)

6. Set **Environment Variables** (click "Environment Variables" section):

   | Variable | Value |
   |----------|-------|
   | `DATABASE_URL` | Your Supabase **pooler** connection string (port 6543) |
   | `NEXTAUTH_SECRET` | Generate with: `openssl rand -base64 32` |
   | `NEXTAUTH_URL` | `https://your-project.vercel.app` (update after first deploy) |

7. Click **Deploy**

8. After deployment completes, copy your production URL (e.g., `https://servehub-abc123.vercel.app`)

9. Go to **Settings** > **Environment Variables** and update `NEXTAUTH_URL` with your actual deployment URL

10. Trigger a redeployment: **Deployments** > click the three dots on latest > **Redeploy**

#### Step 5: Configure Custom Domain (Optional)

1. In Vercel, go to **Settings** > **Domains**
2. Add your custom domain (e.g., `servehub.yourdomain.com`)
3. Follow Vercel's instructions to update your DNS records:
   - **CNAME**: Point to `cname.vercel-dns.com`
   - Or **A Record**: Point to `76.76.21.21`
4. Vercel automatically provisions an SSL certificate
5. Update `NEXTAUTH_URL` to your custom domain

#### Step 6: Post-Deployment Verification

```bash
# Verify the app is running
curl https://your-domain.vercel.app/api/v1/services

# Verify authentication works
curl -X POST https://your-domain.vercel.app/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"testpass123","full_name":"Test User"}'
```

---

### Option B: Docker Compose (Local Development)

Full local development environment with PostgreSQL and pgAdmin running in Docker.

#### Step 1: Prerequisites

Ensure you have installed:
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Docker Compose)
- [Node.js 20+](https://nodejs.org/) (22 recommended)
- npm 9+

#### Step 2: Clone and Install

```bash
# Clone the repository
git clone https://github.com/your-username/multi_vendor_marketplace.git
cd multi_vendor_marketplace

# Install Node.js dependencies
npm install
```

#### Step 3: Environment Configuration

```bash
# Copy the example environment file
cp .env.example .env.local
```

Edit `.env.local` with the following values (these match the docker-compose.yml defaults):

```env
# Database - matches docker-compose.yml PostgreSQL service
DATABASE_URL="postgresql://servehub_user:servehub_pass@localhost:5432/servehub_db?schema=public"

# NextAuth.js - local development settings
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="dev-secret-change-in-production"
```

#### Step 4: Start Docker Services

```bash
# Start PostgreSQL and pgAdmin in the background
docker-compose up -d

# Verify containers are running
docker-compose ps
```

Expected output:
```
NAME                    STATUS    PORTS
servehub-postgres       Up        0.0.0.0:5432->5432/tcp
servehub-pgadmin        Up        0.0.0.0:5050->80/tcp
```

#### Step 5: Initialize the Database

```bash
# Generate Prisma client (TypeScript types for your schema)
npx prisma generate

# Create database tables (run migrations)
npx prisma migrate dev --name init

# Seed the database with sample data
npx prisma db seed
```

#### Step 6: Start the Development Server

```bash
npm run dev
```

The application is now running at **http://localhost:3000**

#### Step 7: Access Development Tools

| Tool | URL | Credentials |
|------|-----|-------------|
| ServeHub App | http://localhost:3000 | See [seed users](#default-seed-users) |
| pgAdmin | http://localhost:5050 | admin@servehub.local / admin |
| Prisma Studio | http://localhost:5555 | Run `npx prisma studio` |

#### Step 8: pgAdmin Database Connection

When first opening pgAdmin:
1. Click **Add New Server**
2. **General** tab: Name it `ServeHub Local`
3. **Connection** tab:
   - Host: `postgres` (Docker service name) or `host.docker.internal`
   - Port: `5432`
   - Database: `servehub_db`
   - Username: `servehub_user`
   - Password: `servehub_pass`

#### Docker Commands Reference

```bash
# Start services
docker-compose up -d

# Stop services (preserves data)
docker-compose stop

# Stop and remove containers (preserves volumes/data)
docker-compose down

# Stop and remove everything including data
docker-compose down -v

# View logs
docker-compose logs -f postgres

# Restart a specific service
docker-compose restart postgres
```

---

### Option C: Self-Hosted Docker (Production)

For deploying ServeHub on your own server (VPS, AWS EC2, DigitalOcean, etc.):

#### Dockerfile

```dockerfile
# Stage 1: Install dependencies
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --only=production

# Stage 2: Build the application
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx prisma generate
RUN npm run build

# Stage 3: Production runner
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

USER nextjs
EXPOSE 3000
ENV PORT=3000

CMD ["node", "server.js"]
```

#### Production docker-compose.yml

```yaml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://servehub_user:servehub_pass@postgres:5432/servehub_db
      - NEXTAUTH_URL=https://your-domain.com
      - NEXTAUTH_SECRET=your-production-secret
    depends_on:
      postgres:
        condition: service_healthy

  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: servehub_user
      POSTGRES_PASSWORD: servehub_pass
      POSTGRES_DB: servehub_db
    volumes:
      - pgdata:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U servehub_user -d servehub_db"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  pgdata:
```

#### Deploy Steps

```bash
# 1. SSH into your server
ssh user@your-server

# 2. Clone the repository
git clone https://github.com/your-username/multi_vendor_marketplace.git
cd multi_vendor_marketplace

# 3. Create .env.local with production values
cat > .env.local << EOF
DATABASE_URL="postgresql://servehub_user:servehub_pass@postgres:5432/servehub_db"
NEXTAUTH_URL="https://your-domain.com"
NEXTAUTH_SECRET="$(openssl rand -base64 32)"
EOF

# 4. Build and start
docker-compose -f docker-compose.prod.yml up -d --build

# 5. Run migrations
docker-compose exec app npx prisma migrate deploy

# 6. Seed data (optional)
docker-compose exec app npx prisma db seed

# 7. Set up reverse proxy (nginx) for HTTPS
# See your hosting provider's documentation for SSL/TLS setup
```

---

### Production Checklist

- [ ] Set `NEXTAUTH_SECRET` to a cryptographically random 32+ character value
- [ ] Set `NEXTAUTH_URL` to your exact production domain (including `https://`)
- [ ] Use a managed PostgreSQL instance (Supabase, AWS RDS, DigitalOcean Managed DB)
- [ ] Run `npx prisma migrate deploy` against your production database
- [ ] Enable HTTPS (handled automatically by Vercel; use Let's Encrypt for self-hosted)
- [ ] Configure rate limiting (Vercel Edge Middleware or nginx)
- [ ] Set up monitoring and error tracking (Sentry, Datadog, etc.)
- [ ] Enable database backups (Supabase does this automatically)
- [ ] Configure CORS headers if serving from a different domain
- [ ] Set up CI/CD pipeline for automated deployments
- [ ] Test all authentication flows in production
- [ ] Verify email sending works (if password reset is implemented)

---

## Troubleshooting

### Common Issues

#### "PrismaClientInitializationError: Can't reach database server"

**Cause**: The PostgreSQL database is not running or the connection string is incorrect.

**Fix**:
```bash
# Check if Docker containers are running
docker-compose ps

# If not running, start them
docker-compose up -d

# Verify the DATABASE_URL in .env.local matches your docker-compose.yml
# Default: postgresql://servehub_user:servehub_pass@localhost:5432/servehub_db
```

#### "Error: NEXTAUTH_SECRET is not set"

**Cause**: The `NEXTAUTH_SECRET` environment variable is missing.

**Fix**:
```bash
# Generate a secret
openssl rand -base64 32

# Add it to .env.local
echo 'NEXTAUTH_SECRET="your-generated-secret"' >> .env.local
```

#### Build fails with "Cannot find module '@prisma/client'"

**Cause**: Prisma client has not been generated.

**Fix**:
```bash
npx prisma generate
```

#### "Port 5432 is already in use"

**Cause**: Another PostgreSQL instance or Docker container is using port 5432.

**Fix**:
```bash
# Find what's using the port
lsof -i :5432

# Option 1: Stop the conflicting service
# Option 2: Change the port in docker-compose.yml
# Change "5432:5432" to "5433:5432" and update DATABASE_URL accordingly
```

#### "TypeError: fetch failed" in TanStack Query hooks

**Cause**: The API route is not returning a valid JSON response, or the server is not running.

**Fix**:
1. Verify the dev server is running (`npm run dev`)
2. Test the API endpoint directly: `curl http://localhost:3000/api/v1/services`
3. Check the browser console for CORS or network errors

#### Middleware redirect loop

**Cause**: `NEXTAUTH_URL` does not match the actual application URL.

**Fix**:
```bash
# Ensure NEXTAUTH_URL in .env.local exactly matches your dev server URL
NEXTAUTH_URL="http://localhost:3000"
```

#### "Hydration mismatch" warnings in console

**Cause**: Server-rendered HTML differs from client-rendered output (often from browser extensions or date formatting).

**Fix**:
- Ensure client components that use browser APIs are wrapped in `useEffect`
- Dates should be formatted consistently (use ISO strings from server, format on client)

#### Prisma migration fails with "database does not exist"

**Cause**: The PostgreSQL database has not been created yet.

**Fix**:
```bash
# If using Docker, ensure the container is running
docker-compose up -d

# Wait a few seconds for PostgreSQL to initialize
sleep 5

# Then run migrations
npx prisma migrate dev
```

#### Supabase connection timeout in production

**Cause**: Using the direct connection string instead of the connection pooler.

**Fix**:
- Use the **pooler** connection string (port 6543) for your `DATABASE_URL` in production
- Use the **direct** connection string (port 5432) only for running migrations locally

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
