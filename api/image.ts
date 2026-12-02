import type { VercelRequest, VercelResponse } from '@vercel/node';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // The site calls this from its own origin, so no CORS headers are needed. Leaving them off stops other sites
  // from using this proxy (and its API key) to pull images.
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const IMMICH_BASE_URL = process.env.IMMICH_BASE_URL || 'https://immich.finleyharrison.ca';
  const apiKey = process.env.IMMICH_API_KEY;
  const { id, size } = req.query;

  if (!apiKey) {
    return res.status(500).json({ error: "Image proxy is not configured" });
  }

  // The id is placed into the Immich URL together with the API key, so it must be exactly an asset UUID.
  // Anything else (such as "../users/me") could reach other Immich endpoints with that key.
  if (typeof id !== 'string' || !UUID_PATTERN.test(id)) {
    return res.status(400).json({ error: "Invalid asset ID" });
  }

  const thumbSize = size === 'original' ? 'original' : 'preview';
  const immichImageurl = `${IMMICH_BASE_URL}/api/assets/${id}/thumbnail?size=${thumbSize}`;

  try {
    const imageRes = await fetch(immichImageurl, {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
      },
    });

    if (!imageRes.ok) {
      return res.status(imageRes.status).send("Failed to fetch image from Immich");
    }

    // Forward the correct content type (e.g., image/jpeg)
    const contentType = imageRes.headers.get('content-type') || 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for performance

    // Stream the image binary data back to the browser
    const buffer = Buffer.from(await imageRes.arrayBuffer());
    return res.status(200).send(buffer);
  } catch (error) {
    console.error('Immich image fetch failed:', error);
    return res.status(502).json({ error: "Failed to fetch image" });
  }
}