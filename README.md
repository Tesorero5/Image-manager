# image-manager

Gestor público de imágenes desarrollado con React y Vite. Permite consultar una galería pública, visualizar detalles de cada imagen y subir archivos de forma individual o múltiple directamente a Cloudinary mediante firmas generadas por Supabase Edge Functions, registrando únicamente URLs y metadatos en Supabase.

## Stack

- **Frontend:** React, Vite, React Router DOM, CSS con variables
- **Backend / Servicios:** Supabase (PostgreSQL + Edge Functions en Deno) y Cloudinary

## Requisitos previos

- Node.js y `pnpm`
- Una cuenta de Cloudinary
- Un proyecto de Supabase (y Supabase CLI si se ejecutan Edge Functions en local)

## Cómo correrlo en local

1. **Instala las dependencias:**

   ```bash
   pnpm install
   ```

2. **Configura las variables de entorno:**

   - Frontend: copia `.env.example` a `.env.local` y completa:
     - `VITE_SUPABASE_URL`
     - `VITE_SUPABASE_PUBLISHABLE_KEY`
     - `VITE_CLOUDINARY_CLOUD_NAME`
   - Edge Functions: copia `supabase/functions/.env.example` a `supabase/functions/.env` y completa:
     - `CLOUDINARY_CLOUD_NAME`
     - `CLOUDINARY_API_KEY`
     - `CLOUDINARY_API_SECRET`
     - `ADMIN_TOKEN`
     - `ALLOWED_ORIGINS` (orígenes permitidos separados por comas, ej. `http://localhost:5173`)

3. **Prepara Supabase:**

   - Ejecuta el contenido de `supabase/images.sql` en el editor SQL de tu proyecto de Supabase.
   - Levanta en local o despliega las Edge Functions de `supabase/functions/` (`create-upload-signature`, `register-upload`, `delete-image`) usando las variables configuradas.

4. **Inicia el servidor de desarrollo:**

   ```bash
   pnpm dev
   ```

## Scripts disponibles

- `pnpm dev`: inicia el entorno de desarrollo con Vite.
- `pnpm build`: genera el build de producción.
- `pnpm preview`: previsualiza el build de producción.
- `pnpm lint`: ejecuta ESLint sobre el proyecto.
