import { NextRequest, NextResponse } from "next/server";

function getCloudName(): string {
  const envUrl = process.env.CLOUDINARY_URL || "";
  const match = envUrl.match(/cloudinary:\/\/(?:\d+):(?:[^@]+)@(.+)/);
  if (match && match[1]) {
    return match[1].trim();
  }
  return "fifvpxxi";
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const imagePath = (path || []).join("/");
  const cloudName = getCloudName();
  // Ensure Cloudinary delivers automatically optimized format (AVIF/WebP) and quality
  const cleanPath = imagePath.replace(/^f_auto,q_auto\//, "");
  const targetUrl = `https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_auto/${cleanPath}`;

  try {
    // Abort slow upstream fetches so a stalled image never ties up the
    // (single, shared-hosting) Node process while Googlebot is crawling.
    const upstreamRes = await fetch(targetUrl, {
      signal: AbortSignal.timeout(10000),
    });

    if (!upstreamRes.ok || !upstreamRes.body) {
      console.error(`[Media Proxy] Upstream returned ${upstreamRes.status} for /media/${imagePath}`);
      return new NextResponse(`Image not found on storage (${upstreamRes.status})`, {
        status: upstreamRes.ok ? 502 : upstreamRes.status,
      });
    }

    const headers: Record<string, string> = {
      "Content-Type": upstreamRes.headers.get("content-type") || "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
    };

    // Stream the body through instead of buffering the whole image in memory.
    return new NextResponse(upstreamRes.body, { status: 200, headers });
  } catch (error: any) {
    console.error(`[Media Proxy] Error fetching /media/${imagePath}:`, error?.message);
    return new NextResponse("Internal Server Error while streaming image", { status: 500 });
  }
}

export async function HEAD(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const res = await GET(req, context);
  // Release the upstream stream; HEAD must not return a body.
  await res.body?.cancel();
  return new NextResponse(null, {
    status: res.status,
    headers: res.headers,
  });
}
