import { NextRequest, NextResponse } from "next/server";

export const DEFAULT_MAX_JSON_BYTES = 16 * 1024; // 16 KB
export const ADMISSION_MAX_JSON_BYTES = 3 * 1024 * 1024; // 3 MB (allows base64 passport photo)

const PROTOTYPE_POLLUTION_KEYS = new Set([
  "__proto__",
  "constructor",
  "prototype",
]);

function normalizeHostValue(rawHost: string | null | undefined): string {
  return String(rawHost ?? "")
    .trim()
    .toLowerCase();
}

function collectAllowedHosts(req: NextRequest): Set<string> {
  const hosts = new Set<string>();
  const reqHost = normalizeHostValue(req.headers.get("host"));
  if (reqHost) hosts.add(reqHost);

  const forwardedHost = normalizeHostValue(
    req.headers.get("x-forwarded-host")?.split(",")[0]
  );
  if (forwardedHost) hosts.add(forwardedHost);

  try {
    const reqUrlHost = normalizeHostValue(new URL(req.url).host);
    if (reqUrlHost) hosts.add(reqUrlHost);
  } catch {
    // Ignore malformed URL fallback
  }

  for (const envUrl of [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_APP_URL,
  ]) {
    if (envUrl) {
      try {
        hosts.add(normalizeHostValue(new URL(envUrl).host));
      } catch {
        // Ignore non-URL env value
      }
    }
  }

  return hosts;
}

/**
 * Verifies same-origin guarantees on browser-initiated state-changing requests (`POST`/`PATCH`/`DELETE`/`PUT`)
 * to mitigate Cross-Site Request Forgery (CSRF), while allowing signed external webhooks explicitly exempted.
 */
export function verifySameOrigin(
  req: NextRequest
): { ok: true } | { ok: false; response: NextResponse } {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return { ok: true };
  }

  const secFetchSite = req.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "অননুমোদিত ক্রস-অরিজিন অনুরোধ প্রত্যাখ্যাত হয়েছে। (Forbidden Cross-Origin)" },
        { status: 403 }
      ),
    };
  }

  const allowedHosts = collectAllowedHosts(req);
  const originHeader = req.headers.get("origin")?.trim();

  if (originHeader) {
    if (originHeader.toLowerCase() === "null") {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "অবৈধ অনুরোধ অরিজিন। (Forbidden Origin)" },
          { status: 403 }
        ),
      };
    }

    try {
      const originHost = normalizeHostValue(new URL(originHeader).host);
      if (!originHost || !allowedHosts.has(originHost)) {
        return {
          ok: false,
          response: NextResponse.json(
            { error: "অননুমোদিত অরিজিন থেকে অনুরোধ অনুমোদিত নয়। (Forbidden Origin)" },
            { status: 403 }
          ),
        };
      }
      return { ok: true };
    } catch {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "অবৈধ অরিজিন হেডার। (Invalid Origin)" },
          { status: 403 }
        ),
      };
    }
  }

  const refererHeader = req.headers.get("referer")?.trim();
  if (refererHeader) {
    try {
      const refererHost = normalizeHostValue(new URL(refererHeader).host);
      if (!refererHost || !allowedHosts.has(refererHost)) {
        return {
          ok: false,
          response: NextResponse.json(
            { error: "অননুমোদিত রেফারার উৎস। (Forbidden Referer)" },
            { status: 403 }
          ),
        };
      }
    } catch {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "অবৈধ রেফারার হেডার। (Invalid Referer)" },
          { status: 403 }
        ),
      };
    }
  }

  return { ok: true };
}

/**
 * Safely extracts and validates a JSON object request body with strict `Content-Type`
 * and byte-length ceilings (`413 Payload Too Large` on DoS payloads, `400 Bad Request` on invalid JSON).
 */
export async function parseSafeJsonBody(
  req: NextRequest,
  options?: { maxBytes?: number }
): Promise<
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; response: NextResponse }
> {
  const maxBytes = options?.maxBytes ?? DEFAULT_MAX_JSON_BYTES;
  const contentType = (req.headers.get("content-type") ?? "").toLowerCase();

  if (!contentType.includes("application/json")) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "অবৈধ Content-Type। কেবল application/json অনুরোধ গ্রহণযোগ্য। (Unsupported Content-Type)",
        },
        { status: 400 }
      ),
    };
  }

  const declaredLengthHeader = req.headers.get("content-length");
  if (declaredLengthHeader) {
    const declaredLength = Number(declaredLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            error:
              "অনুরোধের আকার অনুমোদিত সীমা অতিক্রম করেছে। (Payload Too Large)",
          },
          { status: 413 }
        ),
      };
    }
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "অনুরোধের বডি পাঠ করা যায়নি। (Invalid body)" },
        { status: 400 }
      ),
    };
  }

  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "অনুরোধের আকার অনুমোদিত সীমা অতিক্রম করেছে। (Payload Too Large)",
        },
        { status: 413 }
      ),
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "অবৈধ অনুরোধ ফরম্যাট। (Invalid JSON payload)" },
        { status: 400 }
      ),
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "অবৈধ JSON অবজেক্ট ফরম্যাট। (Expected JSON object)" },
        { status: 400 }
      ),
    };
  }

  // Prevent prototype pollution keys explicitly even if present as own properties
  for (const key of Object.getOwnPropertyNames(parsed)) {
    if (PROTOTYPE_POLLUTION_KEYS.has(key)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "অবৈধ ও অনিরাপদ অনুরোধ প্রোপার্টি। (Forbidden key)" },
          { status: 400 }
        ),
      };
    }
  }

  return { ok: true, data: parsed as Record<string, unknown> };
}

/**
 * Strictly rejects unexpected fields (`role`, `isAdmin`, `status`, `isActive`, `passwordHash`, etc.)
 * to eliminate Mass Assignment vulnerabilities on API write handlers.
 */
export function assertAllowedFields(
  obj: Record<string, unknown>,
  allowedKeys: readonly string[]
):
  | { ok: true }
  | { ok: false; unexpectedKeys: string[]; response: NextResponse } {
  const allowSet = new Set(allowedKeys);
  const unexpectedKeys = Object.keys(obj).filter(
    (k) => !allowSet.has(k) || PROTOTYPE_POLLUTION_KEYS.has(k)
  );

  if (unexpectedKeys.length > 0) {
    return {
      ok: false,
      unexpectedKeys,
      response: NextResponse.json(
        {
          error:
            "অননুমোদিত বা অতিরিক্ত তথ্য ফিল্ড গ্রহণযোগ্য নয়। (Unexpected request fields)",
        },
        { status: 400 }
      ),
    };
  }

  return { ok: true };
}

/**
 * Extracts bounded client IP for logging & rate-limiting cleanly.
 */
export function getSafeClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const candidate = forwarded?.split(",")[0]?.trim() || "local";
  return candidate.slice(0, 64);
}
