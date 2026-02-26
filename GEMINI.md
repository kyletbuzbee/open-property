# OpenProperty: Project Overview & Context

OpenProperty is a comprehensive property management platform built with the Next.js App Router, TypeScript, and Supabase. It provides features for landlords to manage properties, units, leases, maintenance tickets, and payments, while allowing tenants to view their lease details and submit maintenance requests.

---

## 🚀 Technology Stack

- **Framework:** [Next.js](https://nextjs.org/) (v15+) using the **App Router** and **Turbopack**.
- **Language:** [TypeScript](https://www.typescriptlang.org/) for type safety.
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) (v4) with [Shadcn UI](https://ui.shadcn.com/) components.
- **Database & Auth:** [Supabase](https://supabase.com/) (Postgres, Auth, RLS).
- **Form Handling:** [React Hook Form](https://react-hook-form.com/) with [Zod](https://zod.dev/) validation.
- **State Management:** Server Actions for data mutations and Next.js caching for state.
- **Payments:** [Stripe](https://stripe.com/) for automated rent payments.
- **AI Integration:** [OpenAI](https://openai.com/) for maintenance ticket analysis and categorization.

---

## 📂 Project Structure

- `actions/`: Next.js **Server Actions** for data operations (Properties, Units, Leases).
- `app/`: Next.js App Router structure.
  - `(auth)`: Login and signup routes.
  - `api/`: API routes (e.g., OpenAI analysis).
  - `dashboard/`: Main application interface for landlords and tenants.
- `components/`: UI components.
  - `ui/`: Base Shadcn UI components.
  - `forms/`: Reusable React Hook Form implementations.
- `lib/`: Shared utilities and configurations.
  - `supabase/`: Client and Server Supabase instances.
  - `validations/`: Shared Zod schemas for client and server-side validation.
- `supabase/migrations/`: SQL migration files for database schema and RLS policies.
- `types/`: TypeScript definitions, including `database.types.ts` generated from Supabase.

---

## 🛠️ Development & Building

### Key Commands

- **Development:** `npm run dev` (Starts the dev server with Turbopack).
- **Build:** `npm run build` (Builds the application for production).
- **Lint:** `npm run lint` (Runs ESLint for code quality).
- **Start:** `npm run start` (Starts the production server).

### Environment Variables

Ensure the following variables are set in `.env.local`:
- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anonymous key.
- `SUPABASE_SERVICE_ROLE_KEY`: For administrative operations (server-side only).
- `OPENAI_API_KEY`: For maintenance ticket analysis.
- `STRIPE_SECRET_KEY`: For payment processing.

---

## 📜 Coding Conventions

1. **Server Actions:** Use `'use server'` at the top of action files. Perform input validation using Zod schemas before database operations. Use `revalidatePath` to update the cache after mutations.
2. **Type Safety:** Always prefer the types defined in `types/database.types.ts`.
3. **Validation:** Shared Zod schemas should reside in `lib/validations/` to be used by both the UI and Server Actions.
4. **Database Access:** Use the `createClient` utility from `@/lib/supabase/server` for server-side access and `@/lib/supabase/client` for client-side access.
5. **UI Components:** Follow the Shadcn UI pattern by placing base components in `components/ui/` and complex feature components in the parent `components/` or `app/` directory.

---

## 🔐 Security & RLS

Row Level Security (RLS) is strictly enforced on the Supabase database.
- **Admins:** Have full access to all records.
- **Landlords:** Can only view/manage properties they own and related units/leases/tickets.
- **Tenants:** Can only view their own profile, their current lease, and maintenance tickets they submitted.

Always ensure RLS policies are updated in `supabase/migrations/` when adding new tables.
