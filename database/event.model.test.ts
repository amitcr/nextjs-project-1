import mongoose from 'mongoose';
import Event from './event.model';

describe('Event Model', () => {
  describe('Field Validation', () => {
    it('should validate required fields correctly', async () => {
      // Test with completely empty event
      const emptyEvent = new Event({});

      await expect(emptyEvent.validate()).rejects.toThrow();
      const error = await emptyEvent.validate().catch((e) => e);

      // Check that all required fields have validation errors
      expect(error.errors.title).toBeDefined();
      expect(error.errors.description).toBeDefined();
      expect(error.errors.overview).toBeDefined();
      expect(error.errors.image).toBeDefined();
      expect(error.errors.venue).toBeDefined();
      expect(error.errors.location).toBeDefined();
      expect(error.errors.date).toBeDefined();
      expect(error.errors.time).toBeDefined();
      expect(error.errors.mode).toBeDefined();
      expect(error.errors.audience).toBeDefined();
      expect(error.errors.agenda).toBeDefined();
      expect(error.errors.organizer).toBeDefined();
      expect(error.errors.tags).toBeDefined();
    });

    it('should validate mode enum correctly', async () => {
      const validModes = ['online', 'offline', 'hybrid'];

      // Test valid modes
      for (const mode of validModes) {
        const event = new Event({
          title: 'Test Event',
          description: 'Test Description',
          overview: 'Test Overview',
          image: 'https://example.com/image.jpg',
          venue: 'Test Venue',
          location: 'Test Location',
          date: '2025-12-31',
          time: '18:00',
          mode: mode,
          audience: 'Everyone',
          agenda: ['Item 1'],
          organizer: 'Test Organizer',
          tags: ['tag1'],
        });

        await expect(event.validate()).resolves.not.toThrow();
      }

      // Test invalid mode
      const invalidModeEvent = new Event({
        title: 'Test Event',
        description: 'Test Description',
        overview: 'Test Overview',
        image: 'https://example.com/image.jpg',
        venue: 'Test Venue',
        location: 'Test Location',
        date: '2025-12-31',
        time: '18:00',
        mode: 'invalid-mode',
        audience: 'Everyone',
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await expect(invalidModeEvent.validate()).rejects.toThrow();
      await expect(invalidModeEvent.validate()).rejects.toMatchObject({
        errors: {
          mode: expect.objectContaining({
            message: 'Mode must be online, offline, or hybrid',
          }),
        },
      });
    });

    it('should validate array lengths correctly for agenda', async () => {
      // Test empty agenda array
      const eventWithEmptyAgenda = new Event({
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
        agenda: [],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await expect(eventWithEmptyAgenda.validate()).rejects.toThrow();
      await expect(eventWithEmptyAgenda.validate()).rejects.toMatchObject({
        errors: {
          agenda: expect.objectContaining({
            message: 'Agenda must contain at least one item',
          }),
        },
      });

      // Test valid agenda with one item
      const eventWithValidAgenda = new Event({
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
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await expect(eventWithValidAgenda.validate()).resolves.not.toThrow();

      // Test valid agenda with multiple items
      const eventWithMultipleAgendaItems = new Event({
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
        agenda: ['Item 1', 'Item 2', 'Item 3'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await expect(eventWithMultipleAgendaItems.validate()).resolves.not.toThrow();
    });

    it('should validate array lengths correctly for tags', async () => {
      // Test empty tags array
      const eventWithEmptyTags = new Event({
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
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: [],
      });

      await expect(eventWithEmptyTags.validate()).rejects.toThrow();
      await expect(eventWithEmptyTags.validate()).rejects.toMatchObject({
        errors: {
          tags: expect.objectContaining({
            message: 'Tags must contain at least one item',
          }),
        },
      });

      // Test valid tags with one item
      const eventWithValidTags = new Event({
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
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await expect(eventWithValidTags.validate()).resolves.not.toThrow();

      // Test valid tags with multiple items
      const eventWithMultipleTags = new Event({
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
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1', 'tag2', 'tag3'],
      });

      await expect(eventWithMultipleTags.validate()).resolves.not.toThrow();
    });
  });

  describe('Pre-save Hook - Slug Generation', () => {
    it('should generate correct slug from title on create', async () => {
      const event = new Event({
        title: 'My Awesome Event 2025',
        description: 'Test Description',
        overview: 'Test Overview',
        image: 'https://example.com/image.jpg',
        venue: 'Test Venue',
        location: 'Test Location',
        date: '2025-12-31',
        time: '18:00',
        mode: 'online',
        audience: 'Everyone',
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await event.save();
      expect(event.slug).toBe('my-awesome-event-2025');
    });

    it('should remove special characters from slug', async () => {
      const event = new Event({
        title: 'Event! With@ Special# Characters$',
        description: 'Test Description',
        overview: 'Test Overview',
        image: 'https://example.com/image.jpg',
        venue: 'Test Venue',
        location: 'Test Location',
        date: '2025-12-31',
        time: '18:00',
        mode: 'online',
        audience: 'Everyone',
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await event.save();
      expect(event.slug).toBe('event-with-special-characters');
    });

    it('should replace spaces with hyphens', async () => {
      const event = new Event({
        title: 'Event With Multiple   Spaces',
        description: 'Test Description',
        overview: 'Test Overview',
        image: 'https://example.com/image.jpg',
        venue: 'Test Venue',
        location: 'Test Location',
        date: '2025-12-31',
        time: '18:00',
        mode: 'online',
        audience: 'Everyone',
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await event.save();
      expect(event.slug).toBe('event-with-multiple-spaces');
    });

    it('should remove leading and trailing hyphens', async () => {
      const event = new Event({
        title: '   -Event Title-   ',
        description: 'Test Description',
        overview: 'Test Overview',
        image: 'https://example.com/image.jpg',
        venue: 'Test Venue',
        location: 'Test Location',
        date: '2025-12-31',
        time: '18:00',
        mode: 'online',
        audience: 'Everyone',
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await event.save();
      expect(event.slug).toBe('event-title');
    });

    it('should regenerate slug when title is modified', async () => {
      const event = new Event({
        title: 'Original Title',
        description: 'Test Description',
        overview: 'Test Overview',
        image: 'https://example.com/image.jpg',
        venue: 'Test Venue',
        location: 'Test Location',
        date: '2025-12-31',
        time: '18:00',
        mode: 'online',
        audience: 'Everyone',
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await event.save();
      expect(event.slug).toBe('original-title');

      event.title = 'Updated Title';
      await event.save();
      expect(event.slug).toBe('updated-title');
    });

    it('should not regenerate slug when other fields are modified', async () => {
      const event = new Event({
        title: 'Original Title',
        description: 'Test Description',
        overview: 'Test Overview',
        image: 'https://example.com/image.jpg',
        venue: 'Test Venue',
        location: 'Test Location',
        date: '2025-12-31',
        time: '18:00',
        mode: 'online',
        audience: 'Everyone',
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await event.save();
      const originalSlug = event.slug;

      event.description = 'Updated Description';
      await event.save();
      expect(event.slug).toBe(originalSlug);
    });
  });

  describe('Pre-save Hook - Date Normalization', () => {
    it('should accept valid ISO date format (YYYY-MM-DD)', async () => {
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
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await event.save();
      expect(event.date).toBe('2025-12-31');
    });

    it('should normalize various date formats to ISO format', async () => {
      const testCases = [
        { input: 'December 31, 2025', expected: '2025-12-31' },
        { input: '12/31/2025', expected: '2025-12-31' },
        { input: '2025/12/31', expected: '2025-12-31' },
      ];

      for (const testCase of testCases) {
        const event = new Event({
          title: `Test Event ${testCase.input}`,
          description: 'Test Description',
          overview: 'Test Overview',
          image: 'https://example.com/image.jpg',
          venue: 'Test Venue',
          location: 'Test Location',
          date: testCase.input,
          time: '18:00',
          mode: 'online',
          audience: 'Everyone',
          agenda: ['Item 1'],
          organizer: 'Test Organizer',
          tags: ['tag1'],
        });

        await event.save();
        expect(event.date).toBe(testCase.expected);
      }
    });

    it('should throw error for invalid date format', async () => {
      const event = new Event({
        title: 'Test Event',
        description: 'Test Description',
        overview: 'Test Overview',
        image: 'https://example.com/image.jpg',
        venue: 'Test Venue',
        location: 'Test Location',
        date: 'invalid-date',
        time: '18:00',
        mode: 'online',
        audience: 'Everyone',
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await expect(event.save()).rejects.toThrow(
        'Invalid date format. Use YYYY-MM-DD or a valid date string'
      );
    });

    it('should only normalize date when date field is modified', async () => {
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
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await event.save();
      const originalDate = event.date;

      event.description = 'Updated Description';
      await event.save();
      expect(event.date).toBe(originalDate);
    });
  });

  describe('Pre-save Hook - Time Normalization', () => {
    it('should accept valid 24-hour time format (HH:MM)', async () => {
      const validTimes = ['00:00', '09:30', '12:00', '18:45', '23:59'];

      for (const time of validTimes) {
        const event = new Event({
          title: `Test Event ${time}`,
          description: 'Test Description',
          overview: 'Test Overview',
          image: 'https://example.com/image.jpg',
          venue: 'Test Venue',
          location: 'Test Location',
          date: '2025-12-31',
          time: time,
          mode: 'online',
          audience: 'Everyone',
          agenda: ['Item 1'],
          organizer: 'Test Organizer',
          tags: ['tag1'],
        });

        await event.save();
        expect(event.time).toBe(time);
      }
    });

    it('should normalize 12-hour AM/PM format to 24-hour format', async () => {
      const testCases = [
        { input: '12:00 AM', expected: '00:00' },
        { input: '1:00 AM', expected: '01:00' },
        { input: '9:30 AM', expected: '09:30' },
        { input: '12:00 PM', expected: '12:00' },
        { input: '1:00 PM', expected: '13:00' },
        { input: '6:45 PM', expected: '18:45' },
        { input: '11:59 PM', expected: '23:59' },
      ];

      for (const testCase of testCases) {
        const event = new Event({
          title: `Test Event ${testCase.input}`,
          description: 'Test Description',
          overview: 'Test Overview',
          image: 'https://example.com/image.jpg',
          venue: 'Test Venue',
          location: 'Test Location',
          date: '2025-12-31',
          time: testCase.input,
          mode: 'online',
          audience: 'Everyone',
          agenda: ['Item 1'],
          organizer: 'Test Organizer',
          tags: ['tag1'],
        });

        await event.save();
        expect(event.time).toBe(testCase.expected);
      }
    });

    it('should handle lowercase am/pm', async () => {
      const testCases = [
        { input: '9:30 am', expected: '09:30' },
        { input: '6:45 pm', expected: '18:45' },
      ];

      for (const testCase of testCases) {
        const event = new Event({
          title: `Test Event ${testCase.input}`,
          description: 'Test Description',
          overview: 'Test Overview',
          image: 'https://example.com/image.jpg',
          venue: 'Test Venue',
          location: 'Test Location',
          date: '2025-12-31',
          time: testCase.input,
          mode: 'online',
          audience: 'Everyone',
          agenda: ['Item 1'],
          organizer: 'Test Organizer',
          tags: ['tag1'],
        });

        await event.save();
        expect(event.time).toBe(testCase.expected);
      }
    });

    it('should throw error for invalid time format', async () => {
      const event = new Event({
        title: 'Test Event',
        description: 'Test Description',
        overview: 'Test Overview',
        image: 'https://example.com/image.jpg',
        venue: 'Test Venue',
        location: 'Test Location',
        date: '2025-12-31',
        time: 'invalid-time',
        mode: 'online',
        audience: 'Everyone',
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await expect(event.save()).rejects.toThrow(
        'Invalid time format. Use HH:MM (24-hour) or HH:MM AM/PM'
      );
    });

    it('should only normalize time when time field is modified', async () => {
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
        agenda: ['Item 1'],
        organizer: 'Test Organizer',
        tags: ['tag1'],
      });

      await event.save();
      const originalTime = event.time;

      event.description = 'Updated Description';
      await event.save();
      expect(event.time).toBe(originalTime);
    });
  });
});
