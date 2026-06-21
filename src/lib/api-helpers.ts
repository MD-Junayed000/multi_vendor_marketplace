import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Role } from "@prisma/client";

/**
 * RFC 7807 Problem Details error response
 */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
}

export function errorResponse(
  status: number,
  title: string,
  detail: string,
  type?: string
): NextResponse<ProblemDetails> {
  return NextResponse.json(
    {
      type: type || `https://httpstatuses.com/${status}`,
      title,
      status,
      detail,
    },
    { status }
  );
}

export function validationError(detail: string): NextResponse<ProblemDetails> {
  return errorResponse(400, "Validation Error", detail);
}

export function unauthorizedError(
  detail = "Authentication is required"
): NextResponse<ProblemDetails> {
  return errorResponse(401, "Unauthorized", detail);
}

export function forbiddenError(
  detail = "You do not have permission to perform this action"
): NextResponse<ProblemDetails> {
  return errorResponse(403, "Forbidden", detail);
}

export function notFoundError(
  detail = "The requested resource was not found"
): NextResponse<ProblemDetails> {
  return errorResponse(404, "Not Found", detail);
}

export function conflictError(detail: string): NextResponse<ProblemDetails> {
  return errorResponse(409, "Conflict", detail);
}

export function internalError(
  detail = "An unexpected error occurred"
): NextResponse<ProblemDetails> {
  return errorResponse(500, "Internal Server Error", detail);
}

/**
 * Get the current authenticated session or return an error response.
 * Optionally check for required roles.
 */
export async function getAuthenticatedSession(requiredRoles?: Role[]) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return { error: unauthorizedError(), session: null };
  }

  if (requiredRoles && requiredRoles.length > 0) {
    const userRole = session.user.role as Role;
    if (!requiredRoles.includes(userRole)) {
      return { error: forbiddenError(), session: null };
    }
  }

  return { error: null, session };
}

/**
 * Parse cursor-based pagination parameters from URL search params.
 */
export function parsePagination(searchParams: URLSearchParams) {
  const cursor = searchParams.get("cursor") || undefined;
  const takeParam = searchParams.get("take");
  const take = takeParam ? Math.min(Math.max(parseInt(takeParam, 10) || 20, 1), 100) : 20;

  return { cursor, take };
}

/**
 * Build cursor-based pagination result.
 */
export function buildPaginatedResponse<T extends { id: string }>(
  items: T[],
  take: number
) {
  const hasMore = items.length > take;
  const results = hasMore ? items.slice(0, take) : items;
  const next_cursor = hasMore ? results[results.length - 1].id : null;

  return {
    data: results,
    next_cursor,
  };
}

/**
 * Simple in-memory rate limiter.
 */
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
  key: string,
  maxRequests: number = 60,
  windowMs: number = 60000
): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count >= maxRequests) {
    return false;
  }

  entry.count++;
  return true;
}

export function rateLimitError(): NextResponse<ProblemDetails> {
  return errorResponse(429, "Too Many Requests", "Rate limit exceeded. Please try again later.");
}
