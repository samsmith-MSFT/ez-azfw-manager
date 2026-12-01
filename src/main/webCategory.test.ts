import { beforeEach, describe, expect, it, vi } from 'vitest';

const arm = vi.hoisted(() => ({ armRequest: vi.fn() }));
vi.mock('./arm', () => arm);

const { lookupWebCategory, normalizeLookupUrl } = await import('./webCategory');

const SUB = '00000000-1111-2222-3333-444444444444';

beforeEach(() => {
  arm.armRequest.mockReset();
});

describe('normalizeLookupUrl', () => {
  it('drops the scheme and whitespace', () => {
    expect(normalizeLookupUrl('  https://www.contoso.com/a b ')).toBe(
      'www.contoso.com/ab',
    );
  });

  it('rejects empty and non-string input', () => {
    expect(() => normalizeLookupUrl('   ')).toThrow();
    expect(() => normalizeLookupUrl(undefined)).toThrow();
    expect(() => normalizeLookupUrl('a'.repeat(3000))).toThrow();
  });
});

describe('lookupWebCategory', () => {
  it('posts the URL the way the portal does and maps the categories', async () => {
    arm.armRequest.mockResolvedValue({
      data: {
        url: 'www.marlboro.com',
        categories: [
          { name: 'AlcoholAndTobacco', group: 'Liability' },
          { name: 'Business', group: 'BusinessUse' },
        ],
      },
    });
    const result = await lookupWebCategory(SUB, 'https://www.marlboro.com');
    expect(arm.armRequest).toHaveBeenCalledWith(
      `/subscriptions/${SUB}/providers/Microsoft.Network/azureWebCategories/GetWebCategoryForUrl?api-version=2021-02-01`,
      { method: 'POST', body: JSON.stringify({ Url: 'www.marlboro.com' }) },
    );
    expect(result).toEqual({
      url: 'www.marlboro.com',
      categories: [
        { name: 'AlcoholAndTobacco', group: 'Liability' },
        { name: 'Business', group: 'BusinessUse' },
      ],
    });
  });

  it('copes with a response that has no categories', async () => {
    arm.armRequest.mockResolvedValue({ data: {} });
    expect(await lookupWebCategory(SUB, 'example.org')).toEqual({
      url: 'example.org',
      categories: [],
    });
  });

  it('passes Azure errors through', async () => {
    arm.armRequest.mockRejectedValue(new Error('AuthorizationFailed'));
    await expect(lookupWebCategory(SUB, 'example.org')).rejects.toThrow(
      'AuthorizationFailed',
    );
  });
});
