import { createClient } from 'npm:@supabase/supabase-js@2'

const UPLOAD_FOLDER = 'image-manager'
const ALLOWED_METHODS = ['POST', 'DELETE', 'OPTIONS']
const CORS_ALLOW_HEADERS =
  'authorization, x-client-info, apikey, content-type, x-admin-token'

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
    'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS',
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

function timingSafeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder()
  const bytesA = encoder.encode(a)
  const bytesB = encoder.encode(b)

  if (bytesA.length !== bytesB.length) {
    return false
  }

  let diff = 0
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i]
  }
  return diff === 0
}

function extractRequestToken(req: Request): string | null {
  const headerToken = req.headers.get('x-admin-token')?.trim()
  if (headerToken) return headerToken

  const authHeader = req.headers.get('authorization')?.trim()
  if (authHeader?.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim()
    return bearer || null
  }

  return null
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

async function destroyCloudinaryResource(
  cloudName: string,
  apiKey: string,
  apiSecret: string,
  publicId: string,
): Promise<{ ok: boolean; error?: string }> {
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
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  })

  const payload = await response.json().catch(() => null)
  const result = payload?.result

  if (!response.ok || (result !== 'ok' && result !== 'not found')) {
    return {
      ok: false,
      error: 'No se pudo eliminar la imagen en Cloudinary.',
    }
  }

  return { ok: true }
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
      { ...corsHeaders, Allow: 'POST, DELETE, OPTIONS' },
    )
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders })
  }

  const expectedAdminToken = Deno.env.get('ADMIN_TOKEN')?.trim()
  const cloudName = Deno.env.get('CLOUDINARY_CLOUD_NAME')?.trim()
  const apiKey = Deno.env.get('CLOUDINARY_API_KEY')?.trim()
  const apiSecret = Deno.env.get('CLOUDINARY_API_SECRET')?.trim()
  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim()
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim()

  if (
    !expectedAdminToken ||
    !cloudName ||
    !apiKey ||
    !apiSecret ||
    !supabaseUrl ||
    !serviceRoleKey
  ) {
    return jsonResponse(
      { error: 'Configuración incompleta en el servidor.' },
      500,
      corsHeaders,
    )
  }

  const providedToken = extractRequestToken(req)
  if (!providedToken || !timingSafeEqual(providedToken, expectedAdminToken)) {
    return jsonResponse(
      { error: 'No autorizado.' },
      401,
      corsHeaders,
    )
  }

  const url = new URL(req.url)
  const body = await req.json().catch(() => null)
  const publicId =
    typeof body?.public_id === 'string'
      ? body.public_id.trim()
      : url.searchParams.get('public_id')?.trim()
  const id =
    typeof body?.id === 'string'
      ? body.id.trim()
      : url.searchParams.get('id')?.trim()

  if (!publicId && !id) {
    return jsonResponse(
      { error: 'Se requiere public_id o id para eliminar la imagen.' },
      400,
      corsHeaders,
    )
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  let lookup = supabaseAdmin.from('images').select('id, public_id')
  lookup = publicId ? lookup.eq('public_id', publicId) : lookup.eq('id', id)

  const { data: existing, error: lookupError } = await lookup.maybeSingle()

  if (lookupError) {
    return jsonResponse(
      { error: 'No se pudo consultar la imagen en la base de datos.' },
      500,
      corsHeaders,
    )
  }

  if (!existing) {
    return jsonResponse(
      { error: 'La imagen no existe en la base de datos.' },
      404,
      corsHeaders,
    )
  }

  if (
    typeof existing.public_id !== 'string' ||
    !existing.public_id.startsWith(`${UPLOAD_FOLDER}/`)
  ) {
    return jsonResponse(
      { error: 'El recurso no pertenece a la carpeta exclusiva permitida.' },
      403,
      corsHeaders,
    )
  }

  const cloudinaryResult = await destroyCloudinaryResource(
    cloudName,
    apiKey,
    apiSecret,
    existing.public_id,
  )

  if (!cloudinaryResult.ok) {
    return jsonResponse(
      { error: cloudinaryResult.error },
      502,
      corsHeaders,
    )
  }

  const { error: deleteError } = await supabaseAdmin
    .from('images')
    .delete()
    .eq('id', existing.id)

  if (deleteError) {
    return jsonResponse(
      {
        error:
          'Se eliminó en Cloudinary, pero falló la eliminación en la base de datos.',
      },
      500,
      corsHeaders,
    )
  }

  return jsonResponse(
    { deleted: { id: existing.id, public_id: existing.public_id } },
    200,
    corsHeaders,
  )
})
