import type { IEvent } from '@/database';
import type { ApiResponse, PaginatedData } from '@/lib/api';

export type EventMode = 'online' | 'offline' | 'hybrid';

// Payload for creating a new event via the API
export interface EventCreatePayload {
  title: string;
  description: string;
  overview: string;
  image: string;
  venue: string;
  location: string;
  date: string; // ISO date string (YYYY-MM-DD)
  time: string; // 24h time string (HH:MM)
  mode: EventMode;
  audience: string;
  agenda: string[];
  organizer: string;
  tags: string[];
}

// Payload for partially updating an event via the API
export type EventUpdatePayload = Partial<EventCreatePayload>;

export type EventListResponse = ApiResponse<PaginatedData<IEvent>>;

export type EventSingleResponse = ApiResponse<IEvent>;