import { createClient } from 'npm:@supabase/supabase-js@2'

const UPLOAD_FOLDER = 'image-manager'
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024
const ALLOWED_FORMATS = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif'])
const ALLOWED_METHODS = ['POST', 'OPTIONS']
const CORS_ALLOW_HEADERS =
  'authorization, x-client-info, apikey, content-type'

function parseAllowedOrigins(): string[] {
  const raw = Deno.env.get('ALLOWED_ORIGINS') ?? ''
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function isAllowedOrigin(origin: string | null): origin is string {
  if (!origin) return false

  const configured = parseAllowedOrigins()
  if (configured.length > 0) {
    return configured.includes(origin)
  }

  try {
    const parsed = new URL(origin)
    const isLocalHost =
      parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'
    return parsed.protocol === 'http:' && isLocalHost
  } catch {
    return false
  }
}

function buildCorsHeaders(origin: string): HeadersInit {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': CORS_ALLOW_HEADERS,
    Vary: 'Origin',
  }
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  extraHeaders: HeadersInit = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...extraHeaders,
    },
  })
}

function isValidPublicIdInput(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!trimmed || trimmed !== value) return false
  if (trimmed.includes('..') || trimmed.includes('?') || trimmed.includes('#')) {
    return false
  }
  return true
}

async function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string,
): Promise<string> {
  const serialized = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&')

  const data = new TextEncoder().encode(`${serialized}${apiSecret}`)
  const digest = await crypto.subtle.digest('SHA-1', data)

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

interface CloudinaryResource {
  public_id: string
  asset_id?: string
  secure_url?: string
  url?: string
  format?: string
  bytes?: number
  width?: number
  height?: number
  resource_type?: string
  type?: string
  folder?: string
  asset_folder?: string
  display_name?: string
  original_filename?: string
}

async function fetchCloudinaryResource(
  cloudName: string,
  apiKey: string,
  apiSecret: string,
  publicId: string,
): Promise<
  | { ok: true; resource: CloudinaryResource }
  | { ok: false; status: number; error: string }
> {
  const encodedPath = publicId.split('/').map(encodeURIComponent).join('/')
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/image/upload/${encodedPath}`
  const credentials = btoa(`${apiKey}:${apiSecret}`)

  const response = await fetch(endpoint, {
    method: 'GET',
    headers: {
      Authorization: `Basic ${credentials}`,
    },
  })

  if (response.status === 404) {
    return {
      ok: false,
      status: 404,
      error: 'El recurso no existe en Cloudinary.',
    }
  }

  if (!response.ok) {
    return {
      ok: false,
      status: 502,
      error: 'No se pudo verificar el recurso en Cloudinary.',
    }
  }

  const resource = (await response.json()) as CloudinaryResource
  return { ok: true, resource }
}

async function destroyCloudinaryResource(
  cloudName: string,
  apiKey: string,
  apiSecret: string,
  publicId: string,
): Promise<void> {
  const timestamp = Math.floor(Date.now() / 1000)
  const signature = await signCloudinaryParams(
    { public_id: publicId, timestamp },
    apiSecret,
  )

  const formData = new FormData()
  formData.append('public_id', publicId)
  formData.append('api_key', apiKey)
  formData.append('timestamp', String(timestamp))
  formData.append('signature', signature)

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`
  await fetch(endpoint, {
    method: 'POST',
    body: formData,
  }).catch(() => undefined)
}

function validateCloudinaryResource(
  resource: CloudinaryResource,
): string | null {
  if (resource.resource_type !== 'image' || resource.type !== 'upload') {
    return 'El recurso de Cloudinary no corresponde a una imagen válida.'
  }

  const inExclusiveFolder =
    resource.asset_folder === UPLOAD_FOLDER ||
    resource.folder === UPLOAD_FOLDER ||
    resource.public_id?.startsWith(`${UPLOAD_FOLDER}/`)

  if (!inExclusiveFolder) {
    return 'El recurso no pertenece a la carpeta exclusiva permitida.'
  }

  const format = String(resource.format ?? '').toLowerCase()
  if (!ALLOWED_FORMATS.has(format)) {
    return 'El formato de la imagen no está permitido.'
  }

  if (
    typeof resource.bytes !== 'number' ||
    resource.bytes <= 0 ||
    resource.bytes > MAX_IMAGE_SIZE_BYTES
  ) {
    return 'El tamaño de la imagen supera el límite permitido.'
  }

  if (!resource.secure_url) {
    return 'Cloudinary no devolvió una URL segura válida.'
  }

  return null
}

Deno.serve(async (req: Request): Promise<Response> => {
  const origin = req.headers.get('origin')
  if (!isAllowedOrigin(origin)) {
    return jsonResponse({ error: 'Origen no permitido.' }, 403)
  }

  const corsHeaders = buildCorsHeaders(origin)

  if (!ALLOWED_METHODS.includes(req.method)) {
    return jsonResponse(
      { error: 'Método no permitido.' },
      405,
      { ...corsHeaders, Allow: 'POST, OPTIONS' },
    )
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders })
  }

  const cloudName = Deno.env.get('CLOUDINARY_CLOUD_NAME')?.trim()
  const apiKey = Deno.env.get('CLOUDINARY_API_KEY')?.trim()
  const apiSecret = Deno.env.get('CLOUDINARY_API_SECRET')?.trim()
  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim()
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim()

  if (!cloudName || !apiKey || !apiSecret || !supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { error: 'Configuración incompleta en el servidor.' },
      500,
      corsHeaders,
    )
  }

  const body = await req.json().catch(() => null)
  const publicId = body?.public_id

  if (!isValidPublicIdInput(publicId)) {
    return jsonResponse(
      { error: 'El campo public_id es obligatorio y debe ser válido.' },
      400,
      corsHeaders,
    )
  }

  const verification = await fetchCloudinaryResource(
    cloudName,
    apiKey,
    apiSecret,
    publicId,
  )

  if (!verification.ok) {
    return jsonResponse(
      { error: verification.error },
      verification.status,
      corsHeaders,
    )
  }

  const { resource } = verification
  const validationError = validateCloudinaryResource(resource)

  if (validationError) {
    return jsonResponse({ error: validationError }, 400, corsHeaders)
  }

  const fallbackName =
    resource.public_id.split('/').pop() || resource.public_id
  const name =
    resource.display_name || resource.original_filename || fallbackName

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const record = {
    name,
    url: resource.secure_url,
    public_id: resource.public_id,
    asset_id: resource.asset_id ?? null,
    format: String(resource.format).toLowerCase(),
    size: resource.bytes,
    width:
      typeof resource.width === 'number' && resource.width > 0
        ? resource.width
        : null,
    height:
      typeof resource.height === 'number' && resource.height > 0
        ? resource.height
        : null,
    status: 'success',
  }

  try {
    const { data: inserted, error: insertError } = await supabaseAdmin
      .from('images')
      .insert(record)
      .select(
        'id, name, url, public_id, asset_id, format, size, width, height, status, created_at',
      )
      .single()

    if (insertError) {
      if (insertError.code === '23505') {
        return jsonResponse(
          { error: 'La imagen ya estaba registrada.' },
          409,
          corsHeaders,
        )
      }

      throw insertError
    }

    return jsonResponse({ image: inserted }, 201, corsHeaders)
  } catch {
    await destroyCloudinaryResource(
      cloudName,
      apiKey,
      apiSecret,
      resource.public_id,
    )

    return jsonResponse(
      { error: 'No se pudo registrar la imagen en la base de datos.' },
      500,
      corsHeaders,
    )
  }
})
