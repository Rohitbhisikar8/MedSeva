import { NextResponse, type NextRequest } from "next/server";

const configuredOrigins = (process.env.CORS_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const localOrigins = [
  "http://localhost:3000",
  "http://localhost:8081",
  "http://localhost:19006",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:8081",
];

function corsHeaders(origin: string | null) {
  const allowed =
    origin &&
    (configuredOrigins.includes(origin) || localOrigins.includes(origin));
  return {
    "Access-Control-Allow-Origin": allowed ? origin : "null",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export function middleware(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (request.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: corsHeaders(origin),
    });
  }
  const response = NextResponse.next();
  if (origin) {
    const headers = corsHeaders(origin);
    Object.entries(headers).forEach(([key, value]) =>
      response.headers.set(key, value),
    );
  }
  return response;
}

export const config = { matcher: "/api/:path*" };
