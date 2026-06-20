import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PostError } from './errors';

const fetchMock = vi.hoisted(() => vi.fn());

vi.unmock('#server/post');
vi.mock('#platform/server/fetch', () => ({
  fetch: fetchMock,
}));

async function getPostBinary() {
  const { postBinary } = await import('./post');
  return postBinary;
}

describe('postBinary', () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  it('lets fetch derive Content-Length for binary requests', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(new Uint8Array([1, 2, 3]), { status: 200 }),
    );

    const postBinary = await getPostBinary();
    await postBinary('https://example.com/sync', new Uint8Array([4, 5]), {
      Authorization: 'Bearer token',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://example.com/sync',
      expect.objectContaining({
        method: 'POST',
        headers: {
          Authorization: 'Bearer token',
          'Content-Type': 'application/actual-sync',
        },
      }),
    );
  });

  it('keeps the original fetch error as the network failure cause', async () => {
    const cause = new TypeError('fetch failed');
    fetchMock.mockRejectedValueOnce(cause);

    const postBinary = await getPostBinary();
    await expect(
      postBinary('https://example.com/sync', new Uint8Array([1]), {}),
    ).rejects.toMatchObject({
      reason: 'network-failure',
      cause,
    } satisfies Partial<PostError>);
  });
});
