import { NextRequest } from 'next/server';
import { Types } from 'mongoose';

import dbConnect from '@/lib/mongoose';
import { Event } from '@/database';
import type { IEvent } from '@/database';
import { jsonError, jsonOk } from '@/lib/api';
import { validateEventCreatePayload, validateEventUpdatePayload } from './validators';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: {
    id: string;
  };
};

function isValidObjectId(id: string): boolean {
  return Types.ObjectId.isValid(id);
}

async function findEventById(id: string): Promise<IEvent | null> {
  await dbConnect();
  return Event.findById(id).exec();
}

async function findEventByIdOrSlug(idOrSlug: string): Promise<IEvent | null> {
  await dbConnect();

  // If it's a valid ObjectId, search by _id first for best performance.
  if (isValidObjectId(idOrSlug)) {
    const byId = await Event.findById(idOrSlug).exec();
    if (byId) return byId;
  }

  // Fallback to slug lookup (slug is unique per schema/index).
  return Event.findOne({ slug: idOrSlug }).exec();
}

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const { id } = context.params;

    const event = await findEventByIdOrSlug(id);

    if (!event) {
      return jsonError({ status: 404, message: 'Event not found.' });
    }

    return jsonOk(event.toObject(), { status: 200 });
  } catch (error: unknown) {
    console.error(`GET /api/v1/events/${context.params.id} error`, error);
    return jsonError({ status: 500, message: 'Failed to fetch event. Please try again later.' });
  }
}

export async function PUT(req: NextRequest, context: RouteContext) {
  try {
    const { id } = context.params;

    if (!isValidObjectId(id)) {
      return jsonError({ status: 400, message: 'Invalid event id.' });
    }

    const json = await req.json().catch(() => undefined);
    const validation = validateEventCreatePayload(json);

    if (!validation.ok || !validation.data) {
      return jsonError({
        status: 400,
        message: 'Invalid request body.',
        details: validation.errors,
      });
    }

    const event = await findEventById(id);

    if (!event) {
      return jsonError({ status: 404, message: 'Event not found.' });
    }

    event.set(validation.data);
    const updated = await event.save();

    return jsonOk(updated.toObject(), { status: 200 });
  } catch (error: unknown) {
    console.error(`PUT /api/v1/events/${context.params.id} error`, error);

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
        message: 'Validation failed when updating the event.',
        details: mongooseValidationError.errors ?? mongooseValidationError.message,
      });
    }

    return jsonError({ status: 500, message: 'Failed to update event. Please try again later.' });
  }
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const { id } = context.params;

    if (!isValidObjectId(id)) {
      return jsonError({ status: 400, message: 'Invalid event id.' });
    }

    const json = await req.json().catch(() => undefined);
    const validation = validateEventUpdatePayload(json);

    if (!validation.ok || !validation.data) {
      return jsonError({
        status: 400,
        message: 'Invalid request body.',
        details: validation.errors,
      });
    }

    const event = await findEventById(id);

    if (!event) {
      return jsonError({ status: 404, message: 'Event not found.' });
    }

    event.set(validation.data);
    const updated = await event.save();

    return jsonOk(updated.toObject(), { status: 200 });
  } catch (error: unknown) {
    console.error(`PATCH /api/v1/events/${context.params.id} error`, error);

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
        message: 'Validation failed when updating the event.',
        details: mongooseValidationError.errors ?? mongooseValidationError.message,
      });
    }

    return jsonError({ status: 500, message: 'Failed to update event. Please try again later.' });
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const { id } = context.params;

    if (!isValidObjectId(id)) {
      return jsonError({ status: 400, message: 'Invalid event id.' });
    }

    await dbConnect();

    const deleted = await Event.findByIdAndDelete(id).exec();

    if (!deleted) {
      return jsonError({ status: 404, message: 'Event not found.' });
    }

    return jsonOk({ message: 'Event deleted successfully.' }, { status: 200 });
  } catch (error: unknown) {
    console.error(`DELETE /api/v1/events/${context.params.id} error`, error);
    return jsonError({ status: 500, message: 'Failed to delete event. Please try again later.' });
  }
}