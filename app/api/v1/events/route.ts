import { NextRequest } from 'next/server';
import type { FilterQuery } from 'mongoose';

import dbConnect from '@/lib/mongoose';
import { Event } from '@/database';
import type { IEvent } from '@/database';
import {
  buildPaginationMeta,
  getPaginationParamsFromSearchParams,
  jsonError,
  jsonOk,
  type PaginatedData,
} from '@/lib/api';
import { validateEventCreatePayload } from './validators';

export const dynamic = 'force-dynamic';

function parseTags(searchParams: URLSearchParams): string[] {
  const tagParams = searchParams.getAll('tag');
  const tagsParam = searchParams.get('tags');

  const tags: string[] = [];

  if (tagsParam) {
    tags.push(
      ...tagsParam
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    );
  }

  if (tagParams.length > 0) {
    tags.push(
      ...tagParams
        .map((t) => t.trim())
        .filter(Boolean)
    );
  }

  return Array.from(new Set(tags));
}

export async function GET(req: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(req.url);

    const paginationParams = getPaginationParamsFromSearchParams(searchParams);
    const { page, limit, skip } = paginationParams;

    const search = searchParams.get('search')?.trim();
    const tags = parseTags(searchParams);
    const mode = searchParams.get('mode')?.toLowerCase().trim();

    const query: FilterQuery<IEvent> = {};

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { overview: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
        { venue: { $regex: search, $options: 'i' } },
        { organizer: { $regex: search, $options: 'i' } },
      ];
    }

    if (tags.length > 0) {
      query.tags = { $in: tags };
    }

    if (mode) {
      query.mode = mode;
    }

    const [items, total] = await Promise.all([
      Event.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean<IEvent[]>()
        .exec(),
      Event.countDocuments(query),
    ]);

    const pagination = buildPaginationMeta(total, { page, limit });

    const result: PaginatedData<IEvent> = {
      data: items,
      pagination,
    };

    return jsonOk(result, {
      status: 200,
      meta: { pagination },
    });
  } catch (error: unknown) {
    console.error('GET /api/v1/events error', error);

    return jsonError({
      status: 500,
      message: 'Failed to fetch events. Please try again later.',
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    await dbConnect();

    const json = await req.json().catch(() => undefined);

    const validation = validateEventCreatePayload(json);

    if (!validation.ok || !validation.data) {
      return jsonError({
        status: 400,
        message: 'Invalid request body.',
        details: validation.errors,
      });
    }

    const created = await Event.create(validation.data);
    const createdObject = created.toObject();

    return jsonOk(createdObject, { status: 201 });
  } catch (error: unknown) {
    console.error('POST /api/v1/events error', error);

    const anyError = error as { code?: number; keyPattern?: Record<string, unknown> };
    if (anyError?.code === 11000) {
      return jsonError({
        status: 409,
        message: 'Event with the same slug or title already exists.',
        code: 'EVENT_DUPLICATE',
        details: anyError.keyPattern,
      });
    }

    const mongooseValidationError = error as { name?: string; message?: string; errors?: unknown };
    if (mongooseValidationError?.name === 'ValidationError') {
      return jsonError({
        status: 400,
        message: 'Validation failed when saving the event.',
        details: mongooseValidationError.errors ?? mongooseValidationError.message,
      });
    }

    return jsonError({
      status: 500,
      message: 'Failed to create event. Please try again later.',
    });
  }
}