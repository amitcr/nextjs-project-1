import mongoose from 'mongoose';
import Booking from './booking.model';
import Event from './event.model';

describe('Booking Model', () => {
  describe('Field Validation', () => {
    it('should validate required fields correctly', async () => {
      // Test missing eventId
      const bookingWithoutEventId = new Booking({
        email: 'test@example.com',
      });

      await expect(bookingWithoutEventId.validate()).rejects.toThrow();
      await expect(bookingWithoutEventId.validate()).rejects.toMatchObject({
        errors: {
          eventId: expect.objectContaining({
            message: 'Event ID is required',
          }),
        },
      });

      // Test missing email
      const bookingWithoutEmail = new Booking({
        eventId: new mongoose.Types.ObjectId(),
      });

      await expect(bookingWithoutEmail.validate()).rejects.toThrow();
      await expect(bookingWithoutEmail.validate()).rejects.toMatchObject({
        errors: {
          email: expect.objectContaining({
            message: 'Email is required',
          }),
        },
      });

      // Test missing both fields
      const bookingWithoutFields = new Booking({});

      await expect(bookingWithoutFields.validate()).rejects.toThrow();
      const error = await bookingWithoutFields.validate().catch((e) => e);
      expect(error.errors.eventId).toBeDefined();
      expect(error.errors.email).toBeDefined();
    });

    it('should validate email format correctly', async () => {
      const eventId = new mongoose.Types.ObjectId();

      // Test invalid email formats
      const invalidEmails = [
        'invalid',
        'invalid@',
        '@example.com',
        'invalid@.com',
        'invalid@domain',
        'invalid @domain.com',
        'invalid@domain .com',
      ];

      for (const email of invalidEmails) {
        const booking = new Booking({ eventId, email });
        await expect(booking.validate()).rejects.toThrow();
        await expect(booking.validate()).rejects.toMatchObject({
          errors: {
            email: expect.objectContaining({
              message: 'Invalid email format',
            }),
          },
        });
      }
    });

    it('should accept valid email formats', async () => {
      const eventId = new mongoose.Types.ObjectId();

      // Test valid email formats
      const validEmails = [
        'user@example.com',
        'user.name@example.com',
        'user+tag@example.co.uk',
        'user_name@example.com',
        'user123@example123.com',
      ];

      for (const email of validEmails) {
        const booking = new Booking({ eventId, email });
        await expect(booking.validate()).resolves.not.toThrow();
      }
    });

    it('should trim and lowercase email', async () => {
      const eventId = new mongoose.Types.ObjectId();
      const booking = new Booking({
        eventId,
        email: '  TEST@EXAMPLE.COM  ',
      });

      await booking.validate();
      expect(booking.email).toBe('test@example.com');
    });
  });

  describe('Pre-save Hook - Event Existence Validation', () => {
    it('should prevent saving if the referenced eventId does not exist', async () => {
      // Create a booking with a non-existent event ID
      const nonExistentEventId = new mongoose.Types.ObjectId();
      const booking = new Booking({
        eventId: nonExistentEventId,
        email: 'test@example.com',
      });

      // Attempt to save should fail
      await expect(booking.save()).rejects.toThrow('Referenced event does not exist');
    });

    it('should allow saving if the referenced eventId exists', async () => {
      // First create an event
      const event = new Event({
        title: 'Test Event',
        description: 'Test Description',
        overview: 'Test Overview',
        image: 'https://example.com/image.jpg',
        venue: 'Test Venue',
        location: 'Test Location',
        date: '2025-12-31',
        time: '18:00',
        mode: 'online',
        audience: 'Everyone',
        agenda: ['Item 1', 'Item 2'],
        organizer: 'Test Organizer',
        tags: ['tag1', 'tag2'],
      });

      await event.save();

      // Now create a booking with the existing event ID
      const booking = new Booking({
        eventId: event._id,
        email: 'test@example.com',
      });

      // Should save successfully
      await expect(booking.save()).resolves.toBeDefined();
      expect(booking._id).toBeDefined();
      expect(booking.eventId).toEqual(event._id);
    });

    it('should validate event existence only when eventId is modified', async () => {
      // Create an event
      const event = new Event({
        title: 'Test Event',
        description: 'Test Description',
        overview: 'Test Overview',
        image: 'https://example.com/image.jpg',
        venue: 'Test Venue',
        location: 'Test Location',
        date: '2025-12-31',
        time: '18:00',
        mode: 'online',
        audience: 'Everyone',
        agenda: ['Item 1', 'Item 2'],
        organizer: 'Test Organizer',
        tags: ['tag1', 'tag2'],
      });

      await event.save();

      // Create and save a booking
      const booking = new Booking({
        eventId: event._id,
        email: 'test@example.com',
      });

      await booking.save();

      // Modify only the email (not eventId)
      booking.email = 'newemail@example.com';

      // Should save successfully without re-validating eventId
      await expect(booking.save()).resolves.toBeDefined();
      expect(booking.email).toBe('newemail@example.com');
    });

    it('should validate event existence when eventId is updated', async () => {
      // Create an event
      const event = new Event({
        title: 'Test Event',
        description: 'Test Description',
        overview: 'Test Overview',
        image: 'https://example.com/image.jpg',
        venue: 'Test Venue',
        location: 'Test Location',
        date: '2025-12-31',
        time: '18:00',
        mode: 'online',
        audience: 'Everyone',
        agenda: ['Item 1', 'Item 2'],
        organizer: 'Test Organizer',
        tags: ['tag1', 'tag2'],
      });

      await event.save();

      // Create and save a booking
      const booking = new Booking({
        eventId: event._id,
        email: 'test@example.com',
      });

      await booking.save();

      // Try to update eventId to a non-existent ID
      booking.eventId = new mongoose.Types.ObjectId();

      // Should fail validation
      await expect(booking.save()).rejects.toThrow('Referenced event does not exist');
    });
  });

  describe('Timestamps', () => {
    it('should automatically create timestamps on save', async () => {
      // Create an event first
      const event = new Event({
        title: 'Test Event',
        description: 'Test Description',
        overview: 'Test Overview',
        image: 'https://example.com/image.jpg',
        venue: 'Test Venue',
        location: 'Test Location',
        date: '2025-12-31',
        time: '18:00',
        mode: 'online',
        audience: 'Everyone',
        agenda: ['Item 1', 'Item 2'],
        organizer: 'Test Organizer',
        tags: ['tag1', 'tag2'],
      });

      await event.save();

      const booking = new Booking({
        eventId: event._id,
        email: 'test@example.com',
      });

      await booking.save();

      expect(booking.createdAt).toBeDefined();
      expect(booking.updatedAt).toBeDefined();
      expect(booking.createdAt).toBeInstanceOf(Date);
      expect(booking.updatedAt).toBeInstanceOf(Date);
    });

    it('should update updatedAt timestamp on modification', async () => {
      // Create an event first
      const event = new Event({
        title: 'Test Event',
        description: 'Test Description',
        overview: 'Test Overview',
        image: 'https://example.com/image.jpg',
        venue: 'Test Venue',
        location: 'Test Location',
        date: '2025-12-31',
        time: '18:00',
        mode: 'online',
        audience: 'Everyone',
        agenda: ['Item 1', 'Item 2'],
        organizer: 'Test Organizer',
        tags: ['tag1', 'tag2'],
      });

      await event.save();

      const booking = new Booking({
        eventId: event._id,
        email: 'test@example.com',
      });

      await booking.save();
      const originalUpdatedAt = booking.updatedAt;

      // Wait a bit to ensure timestamp difference
      await new Promise((resolve) => setTimeout(resolve, 10));

      booking.email = 'updated@example.com';
      await booking.save();

      expect(booking.updatedAt.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
    });
  });
});
