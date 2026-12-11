# AGENTS.md

Actúa como desarrollador frontend senior en **image-manager**: gestor público de imágenes.

## Reglas del agente

- Haz solo lo que se pide. No toques archivos ajenos a la tarea.
- No instales dependencias sin permiso. Usa **pnpm** (nunca npm/yarn).
- No leas archivos innecesarios. No revises el historial de Git salvo petición.
- No ejecutes el servidor ni abras el navegador.
- No reestructures carpetas ni reemplaces configuraciones sin comprobarlas antes.
- No dupliques lógica. Prioriza soluciones simples y mantenibles.
- Si algo es ambiguo, elige la opción más simple y menciónala al final.
- Respuestas cortas y directas.

## Al terminar cada tarea

Máximo 5 líneas: qué hiciste, archivos modificados, pendientes, decisiones asumidas.

## Stack

- React + Vite + **JavaScript** (sin TypeScript en frontend).
- React Router DOM.
- CSS convencional con variables. Sin Tailwind, Bootstrap ni librerías de UI.
- `@supabase/supabase-js` y Fetch API.
- Cloudinary (archivos) + Supabase (URL y metadatos) + Edge Functions (Deno/TypeScript permitido).

## Diseño

- Instrucciones visuales en `references/design.md`: léelo solo en tareas de UI.
- Centraliza colores, tipografías y valores globales en `src/styles/variables.css`.

## Estructura

```text
src/
├── components/  # Componentes reutilizables
├── pages/       # Dashboard, Upload, Gallery
├── services/    # cloudinaryService.js, imageService.js
├── hooks/       # useImages.js
├── config/      # Cliente Supabase
├── utils/       # validateImage.js, formatFileSize.js
├── styles/      # CSS global, variables.css, componentes
├── App.jsx
└── main.jsx
supabase/functions/
├── create-upload-signature/
└── register-upload/
```

Respeta la estructura existente; no crees carpetas innecesarias.

## Responsabilidades

- **Páginas**: componen UI y usan hooks. Sin llamadas directas a APIs.
- **Componentes**: presentación reutilizable, sin lógica de negocio.
- **`useImages.js`**: estados y operaciones de imágenes (subida, listado, eliminación).
- **`cloudinaryService.js`**: pedir firmas y subir a Cloudinary.
- **`imageService.js`**: registrar, consultar y administrar imágenes en Supabase.
- **`validateImage.js`**: validar archivos. **`formatFileSize.js`**: tamaños legibles.
- Subida individual y múltiple comparten el mismo servicio.

## Funcionalidades

1. Dashboard con resumen de imágenes.
2. Subida individual y múltiple (explorador y arrastrar/soltar).
3. Previsualización, validación, progreso y estado por imagen.
4. Registro de URL y metadatos en Supabase tras subir a Cloudinary.
5. Galería pública, copiar URL, detalles (nombre, formato, dimensiones, peso, fecha, `public_id`).
6. Eliminación solo mediante operaciones administrativas protegidas.

## Arquitectura

- App pública: sin registro para subir; cualquiera consulta la galería.
- Visitantes no modifican ni eliminan registros; la administración tiene permisos separados.
- Subida directa React → Cloudinary con firmas generadas por Edge Functions.
- Cloudinary guarda los originales; Supabase solo URL y metadatos.

## Reglas de subida

- Máx. 10 MB por imagen. Formatos: JPEG, PNG, WebP, AVIF.
- Máx. 10 imágenes por operación, 3 subidas simultáneas.
- Carpeta exclusiva en Cloudinary.
- Estados: `pending`, `uploading`, `success`, `error`. Un error no detiene las demás.
- Si Cloudinary recibe la imagen pero falla el registro en Supabase, aplica recuperación o limpieza (evitar huérfanos).

## Base de datos

Tabla `images`: `id` (UUID), `name`, `url`, `public_id` (UNIQUE), `asset_id`, `format`, `size` (BIGINT), `width`, `height`, `status`, `created_at` (TIMESTAMPTZ).

## Variables de entorno

- Frontend `.env.local`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_CLOUDINARY_CLOUD_NAME`.
- Backend `supabase/functions/.env`: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
- Plantillas: `.env.example` y `supabase/functions/.env.example`.
- Ya están configuradas: no las pidas, muestres, modifiques ni sobrescribas. No inventes valores.
- Nunca uses prefijo `VITE_` en variables privadas. No imprimas credenciales ni las pongas en el código.
- Los `.env` reales deben estar en `.gitignore`. En producción, usa secretos de Supabase.

## Seguridad

- `CLOUDINARY_API_SECRET` y claves privadas nunca llegan a React.
- Firmas de Cloudinary generadas solo en Edge Functions.
- Valida archivos en frontend y backend; aplica límites de tamaño, cantidad y concurrencia.
- No confíes en metadatos del navegador: verifica la respuesta de Cloudinary antes de registrar en Supabase.
- RLS activo en todas las tablas: lectura pública; sin insert/update/delete públicos directos.
- Operaciones administrativas protegidas. Considera CAPTCHA y rate limiting.
