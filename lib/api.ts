import { NextResponse } from 'next/server';

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedData<T> {
  data: T[];
  pagination: PaginationMeta;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: {
    pagination?: PaginationMeta;
    // Allow additional metadata extensions per-route
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [key: string]: any;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    message: string;
    code?: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getPaginationParamsFromSearchParams(
  searchParams: URLSearchParams,
  options?: {
    defaultPage?: number;
    defaultLimit?: number;
    maxLimit?: number;
  }
): PaginationParams {
  const defaultPage = options?.defaultPage ?? DEFAULT_PAGE;
  const defaultLimit = options?.defaultLimit ?? DEFAULT_LIMIT;
  const maxLimit = options?.maxLimit ?? MAX_LIMIT;

  const page = parsePositiveInt(searchParams.get('page'), defaultPage);
  const rawLimit = parsePositiveInt(searchParams.get('limit'), defaultLimit);
  const limit = Math.min(rawLimit, maxLimit);
  const skip = (page - 1) * limit;

  return { page, limit, skip };
}

export function buildPaginationMeta(
  total: number,
  params: Pick<PaginationParams, 'page' | 'limit'>
): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(total / params.limit || 1));
  return {
    page: params.page,
    limit: params.limit,
    total,
    totalPages,
  };
}

export function jsonOk<T>(
  data: T,
  options?: {
    status?: number;
    headers?: HeadersInit;
    meta?: ApiSuccessResponse<T>['meta'];
  }
): NextResponse<ApiSuccessResponse<T>> {
  const { status, headers, meta } = options ?? {};

  const body: ApiSuccessResponse<T> = meta
    ? { success: true, data, meta }
    : { success: true, data };

  return NextResponse.json(body, {
    status,
    headers,
  });
}

export function jsonError(
  options: {
    message: string;
    status?: number;
    code?: string;
    details?: unknown;
    headers?: HeadersInit;
  }
): NextResponse<ApiErrorResponse> {
  const { message, status = 500, code, details, headers } = options;

  return NextResponse.json(
    {
      success: false,
      error: {
        message,
        ...(code ? { code } : {}),
        ...(details !== undefined ? { details } : {}),
      },
    },
    {
      status,
      headers,
    }
  );
}