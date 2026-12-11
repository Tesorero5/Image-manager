const UPLOAD_FOLDER = 'image-manager'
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

  if (!cloudName || !apiKey || !apiSecret) {
    return jsonResponse(
      { error: 'Configuración de Cloudinary incompleta en el servidor.' },
      500,
      corsHeaders,
    )
  }

  const timestamp = Math.floor(Date.now() / 1000)
  const signature = await signCloudinaryParams(
    { folder: UPLOAD_FOLDER, timestamp },
    apiSecret,
  )

  return jsonResponse(
    {
      signature,
      timestamp,
      api_key: apiKey,
      cloud_name: cloudName,
      folder: UPLOAD_FOLDER,
    },
    200,
    corsHeaders,
  )
})
