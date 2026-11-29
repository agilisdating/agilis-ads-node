// Runs against the real API in Test mode. Reads, plus dryRun calls that create nothing.
// Needs AGILIS_TEST_API_KEY; skipped without it. Refuses a Live key.
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { Agilis, InvalidRequestError, NotFoundError, PermissionError } from '../../src/index.js';

const apiKey = process.env.AGILIS_TEST_API_KEY ?? '';
const baseURL = process.env.AGILIS_BASE_URL || undefined;

if (apiKey.startsWith('pk_live_')) {
  throw new Error('Refusing to run the integration tests with a Live key. Use a pk_test_ key.');
}

// Offer images: 1080 x 1080. Event images must be at least 1280 x 720.
const offerImage = fileURLToPath(new URL('../fixtures/sample-offer.png', import.meta.url));
const eventImage = fileURLToPath(new URL('../fixtures/sample-event.png', import.meta.url));

// A refusal sent with HTTP 200 (for example a balance too low) still shows the request was
// understood. A 400 or 422 means the request itself was wrong, so the test fails.
function expectBusinessRefusal(error: unknown): void {
  expect(error).toBeInstanceOf(InvalidRequestError);
  expect((error as InvalidRequestError).status).toBe(200);
}

function future(days: number): string {
  const date = new Date(Date.now() + days * 86_400_000);
  date.setUTCMinutes(0, 0, 0);
  return date.toISOString().replace('.000Z', 'Z');
}

describe.skipIf(apiKey === '')('Test mode', () => {
  // The suite body is collected even when skipped, so only build the client with a key.
  const client = apiKey ? new Agilis({ apiKey, baseURL }) : (undefined as unknown as Agilis);

  it('uses a Test key', () => {
    expect(client.mode).toBe('test');
  });

  it('lists categories and interests', async () => {
    const categories = await client.categories.list();
    expect(Array.isArray(categories.categories)).toBe(true);
    expect(categories.lastResponse.status).toBe(200);
    const interests = await client.interests.list();
    expect(Array.isArray(interests.interests)).toBe(true);
  });

  it('lists Offers and Events', async () => {
    const offers = await client.offers.list({ limit: 5 });
    expect(Array.isArray(offers.data)).toBe(true);
    const events = await client.events.list({ limit: 5 });
    expect(Array.isArray(events.data)).toBe(true);
  });

  // The same calls as the README's quick start.
  it('runs the README quick start', async () => {
    const { categories = [] } = await client.categories.list();
    expect(categories.length).toBeGreaterThan(0);
    const estimate = await client.offers.estimatePrice({
      start_datetime: future(7),
      end_datetime: future(9),
      location: [51.5074, -0.1278],
      radius: 10,
    });
    expect(typeof estimate.estimated_cost).not.toBe('undefined');
  });

  it('reads one Offer and its analytics, when the key has an Offer', async (ctx) => {
    const offers = await client.offers.list({ limit: 1 });
    const first = offers.data?.[0];
    if (first?.offer_id === undefined) {
      ctx.skip(); // this Test key has no Offers yet
      return;
    }
    const offer = await client.offers.get(first.offer_id);
    expect(offer.offer_id).toBe(first.offer_id);
    expect(typeof offer.offer_status).toBe('string');

    const analytics = await client.offers.analytics(first.offer_id, { interval: '7d' });
    expect(typeof analytics.time_zone).toBe('string');
    expect(Array.isArray(analytics.by_day)).toBe(true);
    expect(analytics.demographics?.views?.groups).toHaveLength(18);
    for (const group of analytics.demographics?.views?.groups ?? []) {
      if (group.hidden) expect(group.count).toBeNull();
    }
  });

  it('gives NotFoundError for an Offer the key cannot read', async () => {
    await expect(client.offers.get(2_000_000_000)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('estimates an Offer price', async () => {
    const estimate = await client.offers.estimatePrice({
      start_datetime: future(7),
      end_datetime: future(9),
      location: [51.5074, -0.1278],
      radius: 10,
    });
    expect(estimate.return_code).toBe('S1');
  });

  it('reads the event config', async () => {
    const config = await client.eventConfig.get();
    expect(config.lastResponse.status).toBe(200);
  });

  it('lists webhook endpoints and events', async () => {
    try {
      const endpoints = await client.webhookEndpoints.list();
      expect(Array.isArray(endpoints.data)).toBe(true);
      const events = await client.webhookEvents.list({ limit: 5 });
      expect(Array.isArray(events.data)).toBe(true);
    } catch (error) {
      // An Advertiser's key may not manage webhooks.
      expect(error).toBeInstanceOf(PermissionError);
    }
  });

  it('checks an Offer with dryRun', async () => {
    const categories = await client.categories.list();
    const categoryId = categories.categories?.[0]?.category_id ?? 1;
    try {
      const result = await client.offers.create(
        {
          category_id: categoryId,
          title: 'SDK dry run',
          description: 'A dry run from the Node.js SDK tests. Nothing is created.',
          push_notification_title: 'SDK dry run',
          push_notification_message: 'A dry run from the Node.js SDK tests.',
          url: 'https://www.agilis.dating',
          image: offerImage,
          location: [51.5074, -0.1278],
          radius: 10,
          start_datetime: future(7),
          expiry_datetime: future(9),
          payment_method: 'B',
        },
        { dryRun: true },
      );
      expect(result.return_code).toMatch(/^S/);
    } catch (error) {
      expectBusinessRefusal(error);
    }
  });

  it('checks an Event with dryRun', async () => {
    try {
      const result = await client.events.publish(
        {
          title: 'SDK dry run social',
          description: 'A dry run from the Node.js SDK tests. Nothing is published.',
          venue_name: 'Test venue',
          address: '1 Test Street',
          city: 'London',
          country_code: 'GB',
          location: [51.5133, -0.13],
          starts_at: future(14),
          ends_at: future(14.125),
          url: 'https://www.agilis.dating',
          image: eventImage,
          payment_method: 'B',
        },
        { dryRun: true },
      );
      expect(result.return_code).toMatch(/^S/);
    } catch (error) {
      expectBusinessRefusal(error);
    }
  });
});
