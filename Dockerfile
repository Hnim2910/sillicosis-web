# Web SilicoCare (Next.js, output "standalone"). Build: docker build -t silicocare-web .
# NEXT_PUBLIC_* được gắn vào bundle LÚC BUILD: đổi giá trị thì phải build lại image.
#   NEXT_PUBLIC_API_URL=/   → gọi API cùng địa chỉ với web (qua reverse proxy, xem silicosis-backend/deploy)
#   NEXT_PUBLIC_API_URL=http://localhost:8080 → gọi thẳng backend (cần cấu hình CORS bên backend)

# ---------- cài thư viện ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---------- build ----------
FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_API_URL=/
ARG NEXT_PUBLIC_PREDICTION_TIMEOUT_MS=
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_PREDICTION_TIMEOUT_MS=$NEXT_PUBLIC_PREDICTION_TIMEOUT_MS \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---------- run ----------
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/public ./public
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
USER app
EXPOSE 3000
CMD ["node", "server.js"]
