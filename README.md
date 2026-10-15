# WayGuard Frontend

A production-grade [Next.js](https://nextjs.org) App Router application for discovering and sharing nearby places.

## Technology Stack

- **Next.js 16** (App Router, React Server Components, partial prefetching)
- **React 19** with TypeScript
- **Tailwind CSS v4**
- **Leaflet** for interactive maps (client-only dynamic import)
- **Axios** for API communication
- **ESLint** with `eslint-config-next`

## Getting Started

1. Copy `.env.example` to `.env.local` and point `NEXT_PUBLIC_API_BASE_URL` at your WayGuard API:

   ```bash
   NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Run the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — start development server with Turbopack
- `npm run build` — create an optimized production build
- `npm run start` — start the production server
- `npm run lint` — run ESLint

## Project Structure

```
src/
  app/              # App Router pages and layouts
  components/       # Reusable components and page shells
  lib/              # API client, types, and utilities
```
