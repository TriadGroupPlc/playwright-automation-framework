import { test, expect } from '@playwright/test';

test('request without API key is rejected', async ({ request }) => {
  const response = await request.get('/api/users');
  expect(response.status()).toBe(401);
});

test('request with valid API key succeeds', async ({ request }) => {
  const response = await request.get('/api/users', {
    headers: {
      'x-api-key': process.env.REQRES_API_KEY!,
    },
  });
  expect(response.status()).toBe(200);
});