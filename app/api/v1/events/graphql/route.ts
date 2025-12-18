import { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { buildSchema, graphql } from 'graphql';

import dbConnect from '@/lib/mongoose';
import { Event } from '@/database';
import type { IEvent } from '@/database';
import { jsonError, jsonOk, buildPaginationMeta, type PaginatedData } from '@/lib/api';
import { validateEventCreatePayload } from './validators';

export const dynamic = 'force-dynamic';

interface GraphQLRequestBody {
  query: string;
  variables?: Record<string, unknown> | null;
  operationName?: string | null;
}

function isValidObjectId(id: string): boolean {
  return Types.ObjectId.isValid(id);
}

const schema = buildSchema(`
  scalar Date

  type Event {
    id: ID!
    title: String!
    slug: String!
    description: String!
    overview: String!
    image: String!
    venue: String!
    location: String!
    date: String!
    time: String!
    mode: String!
    audience: String!
    agenda: [String!]!
    organizer: String!
    tags: [String!]!
    createdAt: String
    updatedAt: String
  }

  type EventPage {
    data: [Event!]!
    page: Int!
    limit: Int!
    total: Int!
    totalPages: Int!
  }

  input EventInput {
    title: String!
    description: String!
    overview: String!
    image: String!
    venue: String!
    location: String!
    date: String!
    time: String!
    mode: String!
    audience: String!
    agenda: [String!]!
    organizer: String!
    tags: [String!]!
  }

  type Query {
    events(
      page: Int
      limit: Int
      search: String
      mode: String
      tags: [String!]
    ): EventPage!
    event(id: ID, slug: String): Event
  }

  type Mutation {
    createEvent(input: EventInput!): Event!
  }
`);

interface EventsArgs {
  page?: number | null;
  limit?: number | null;
  search?: string | null;
  mode?: string | null;
  tags?: string[] | null;
}

interface EventArgs {
  id?: string | null;
  slug?: string | null;
}

interface CreateEventArgs {
  input: Record<string, unknown>;
}

const root = {
  events: async (args: EventsArgs) => {
    await dbConnect();

    const page = args.page && args.page > 0 ? args.page : 1;
    const limitRaw = args.limit && args.limit > 0 ? args.limit : 20;
    const limit = Math.min(limitRaw, 100);
    const skip = (page - 1) * limit;

    const search = args.search?.trim();
    const mode = args.mode?.toLowerCase().trim();
    const tags = Array.isArray(args.tags)
      ? Array.from(
          new Set(
            args.tags
              .map((t) => (typeof t === 'string' ? t.trim() : ''))
              .filter(Boolean)
          )
        )
      : [];

    const query: Record<string, unknown> = {};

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

    const pageResult: PaginatedData<IEvent> = {
      data: items,
      pagination,
    };

    return {
      data: pageResult.data.map((e) => ({
        ...e,
        id: (e as unknown as { _id: string })._id ?? undefined,
      })),
      page: pagination.page,
      limit: pagination.limit,
      total: pagination.total,
      totalPages: pagination.totalPages,
    };
  },
  event: async (args: EventArgs) => {
    await dbConnect();

    const { id, slug } = args;

    if (!id && !slug) {
      return null;
    }

    if (id && isValidObjectId(id)) {
      const byId = await Event.findById(id).lean<IEvent | null>().exec();
      if (byId) {
        return {
          ...byId,
          id: (byId as unknown as { _id: string })._id ?? undefined,
        };
      }
    }

    if (slug) {
      const bySlug = await Event.findOne({ slug }).lean<IEvent | null>().exec();
      if (bySlug) {
        return {
          ...bySlug,
          id: (bySlug as unknown as { _id: string })._id ?? undefined,
        };
      }
    }

    return null;
  },
  createEvent: async (args: CreateEventArgs) => {
    await dbConnect();

    const validation = validateEventCreatePayload(args.input);

    if (!validation.ok || !validation.data) {
      const error = new Error('Invalid event input');
      // Attach validation errors for logging/inspection if needed
      (error as Error & { details?: unknown }).details = validation.errors;
      throw error;
    }

    const created = await Event.create(validation.data);
    const createdObj = created.toObject() as IEvent & { _id?: string };

    return {
      ...createdObj,
      id: createdObj._id ?? undefined,
    };
  },
};

export async function POST(req: NextRequest) {
  let body: GraphQLRequestBody;

  try {
    body = (await req.json()) as GraphQLRequestBody;
  } catch {
    return jsonError({ status: 400, message: 'Invalid JSON body.' });
  }

  const { query, variables, operationName } = body;

  if (typeof query !== 'string' || !query.trim()) {
    return jsonError({ status: 400, message: 'Missing or invalid GraphQL query.' });
  }

  try {
    const result = await graphql({
      schema,
      source: query,
      rootValue: root,
      variableValues: variables ?? undefined,
      operationName: operationName ?? undefined,
    });

    // Follow standard GraphQL response shape { data, errors }
    // but still wrap via jsonOk to keep consistent headers/status handling.
    if (result.errors && result.errors.length > 0) {
      return jsonError({
        status: 400,
        message: 'GraphQL execution error.',
        details: result.errors.map((e) => ({ message: e.message })),
      });
    }

    return jsonOk(result, { status: 200 });
  } catch (error: unknown) {
    console.error('POST /api/v1/events/graphql error', error);
    return jsonError({ status: 500, message: 'Failed to execute GraphQL request.' });
  }
}