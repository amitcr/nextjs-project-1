import type { EventCreatePayload, EventUpdatePayload, EventMode } from './types';

const ALLOWED_MODES: readonly EventMode[] = ['online', 'offline', 'hybrid'] as const;

const MAX_STRING_LENGTH = 1024;
const MAX_ARRAY_LENGTH = 64;

type ValidationErrors = Record<string, string>;

interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  errors?: ValidationErrors;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MAX_ARRAY_LENGTH &&
    value.every((item) => typeof item === 'string' && item.trim().length > 0)
  );
}

function sanitizeString(value: string): string {
  const trimmed = value.trim();
  return trimmed.length > MAX_STRING_LENGTH
    ? trimmed.slice(0, MAX_STRING_LENGTH)
    : trimmed;
}

function baseValidateEventPayload(
  payload: unknown,
  { requireAllFields }: { requireAllFields: boolean }
): ValidationResult<EventCreatePayload | EventUpdatePayload> {
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      ok: false,
      errors: { root: 'Invalid body. Expected a JSON object.' },
    };
  }

  const input = payload as Record<string, unknown>;
  const errors: ValidationErrors = {};

  const fields = {
    title: input.title,
    description: input.description,
    overview: input.overview,
    image: input.image,
    venue: input.venue,
    location: input.location,
    date: input.date,
    time: input.time,
    mode: input.mode,
    audience: input.audience,
    agenda: input.agenda,
    organizer: input.organizer,
    tags: input.tags,
  };

  const result: Partial<EventCreatePayload> = {};

  const validateField = (
    key: keyof EventCreatePayload,
    value: unknown,
    options?: { required?: boolean }
  ) => {
    const required = options?.required ?? requireAllFields;

    if (value === undefined || value === null) {
      if (required) {
        errors[key] = 'This field is required.';
      }
      return;
    }

    if (!isNonEmptyString(value)) {
      errors[key] = 'Must be a non-empty string.';
      return;
    }

    result[key] = sanitizeString(value) as never;
  };

  validateField('title', fields.title);
  validateField('description', fields.description);
  validateField('overview', fields.overview);
  validateField('image', fields.image);
  validateField('venue', fields.venue);
  validateField('location', fields.location);
  validateField('date', fields.date);
  validateField('time', fields.time);
  validateField('audience', fields.audience);
  validateField('organizer', fields.organizer);

  // mode
  if (fields.mode === undefined || fields.mode === null) {
    if (requireAllFields) {
      errors.mode = 'This field is required.';
    }
  } else if (typeof fields.mode !== 'string') {
    errors.mode = 'Must be a string.';
  } else {
    const mode = (fields.mode as string).toLowerCase().trim();
    if (!ALLOWED_MODES.includes(mode as EventMode)) {
      errors.mode = `Mode must be one of: ${ALLOWED_MODES.join(', ')}`;
    } else {
      result.mode = mode as EventMode;
    }
  }

  // agenda
  if (fields.agenda === undefined || fields.agenda === null) {
    if (requireAllFields) {
      errors.agenda = 'This field is required.';
    }
  } else if (!isStringArray(fields.agenda)) {
    errors.agenda = 'Must be a non-empty array of strings.';
  } else {
    result.agenda = (fields.agenda as string[]).map(sanitizeString);
  }

  // tags
  if (fields.tags === undefined || fields.tags === null) {
    if (requireAllFields) {
      errors.tags = 'This field is required.';
    }
  } else if (!isStringArray(fields.tags)) {
    errors.tags = 'Must be a non-empty array of strings.';
  } else {
    result.tags = (fields.tags as string[]).map(sanitizeString);
  }

  if (!requireAllFields && Object.keys(result).length === 0) {
    return {
      ok: false,
      errors: {
        root: 'At least one updatable field must be provided.',
      },
    };
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, data: result as EventCreatePayload | EventUpdatePayload };
}

export function validateEventCreatePayload(
  payload: unknown
): ValidationResult<EventCreatePayload> {
  const base = baseValidateEventPayload(payload, { requireAllFields: true });

  if (!base.ok) {
    return base as ValidationResult<EventCreatePayload>;
  }

  return { ok: true, data: base.data as EventCreatePayload };
}

export function validateEventUpdatePayload(
  payload: unknown
): ValidationResult<EventUpdatePayload> {
  const base = baseValidateEventPayload(payload, { requireAllFields: false });

  if (!base.ok) {
    return base as ValidationResult<EventUpdatePayload>;
  }

  return { ok: true, data: base.data as EventUpdatePayload };
}