# =============================================================================
# Stage 1: Install dependencies
# =============================================================================
FROM node:20-alpine AS deps

# Install libc compat for native modules on Alpine
RUN apk add --no-cache libc6-compat

WORKDIR /app

# Copy package manifests and install production + dev deps (needed for build)
COPY package.json package-lock.json* ./
RUN npm ci


# =============================================================================
# Stage 2: Build the Next.js application
# =============================================================================
FROM node:20-alpine AS builder

WORKDIR /app

# Re-use the installed node_modules from the deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy the full source
COPY . .

# Build-time env vars — these are PUBLIC and safe to pass at build time.
# Secret values (service role key, Groq, Stripe) are injected at runtime only.
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY

ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY

# Disable Next.js telemetry during build
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build


# =============================================================================
# Stage 3: Production runner (lean image)
# =============================================================================
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Create a non-root user for security
RUN addgroup --system --gid 1001 nodejs && \
    adduser  --system --uid 1001 nextjs

# Copy only the standalone server output produced by output: 'standalone'
COPY --from=builder /app/.next/standalone ./
# Copy the static assets
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# Copy the public directory
COPY --from=builder /app/public ./public

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# next.js standalone output generates server.js at the root of the standalone dir
CMD ["node", "server.js"]
