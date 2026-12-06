# Use Bun's official image (latest)
FROM oven/bun:latest AS base

# Install dependencies only when needed
FROM base AS deps
WORKDIR /app

# Copy package files
COPY package.json bun.lock ./

# Install dependencies
RUN bun install --frozen-lockfile

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app

# next.config.ts shells out to git when inlining build metadata for /about/version
RUN apt-get update \
  && apt-get install -y --no-install-recommends git \
  && rm -rf /var/lib/apt/lists/*

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Copied .git is often owned by a different uid than root in the build container
RUN git config --global --add safe.directory /app

# Set environment variable for standalone build
ENV DOCKER_BUILD=true

# Set environment variable for Recaptcha site key
ARG NEXT_PUBLIC_RECAPTCHA_SITE_KEY
ENV NEXT_PUBLIC_RECAPTCHA_SITE_KEY=$NEXT_PUBLIC_RECAPTCHA_SITE_KEY

# Build the Next.js app
RUN bun run build

# Production image
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

# Create a non-root user (Debian/Ubuntu syntax)
RUN groupadd --system --gid 1001 appuser
RUN useradd --system --uid 1001 --gid appuser appuser

# Copy necessary files
COPY --from=builder --chown=appuser:appuser /app/.next/standalone ./
COPY --from=builder --chown=appuser:appuser /app/.next/static ./.next/static
COPY --from=builder --chown=appuser:appuser /app/public ./public

USER appuser

EXPOSE 8015

ENV PORT=8015
ENV HOSTNAME="0.0.0.0"

# Start the app
CMD ["bun", "server.js"]