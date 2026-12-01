// Which web categories Azure assigns to a URL or FQDN: the same call the portal's Web Category
// Check makes (Firewall Policy > Settings). The call needs Microsoft.Network/azureWebCategories/*
// at the subscription level.
import { armRequest } from './arm';
import type { WebCategoryLookup } from '../shared/types';

const API_VERSION = '2021-02-01';
const MAX_URL_LENGTH = 2048;

interface Response {
  url?: string;
  categories?: { name?: string; group?: string }[];
}

/** The portal sends the site as typed, without a scheme. */
export function normalizeLookupUrl(input: unknown): string {
  if (typeof input !== 'string') throw new Error('Enter a URL or host name.');
  const url = input
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
    .replace(/\s/g, '');
  if (!url) throw new Error('Enter a URL or host name.');
  if (url.length > MAX_URL_LENGTH) throw new Error('That URL is too long.');
  return url;
}

export async function lookupWebCategory(
  subscriptionId: string,
  input: unknown,
): Promise<WebCategoryLookup> {
  const url = normalizeLookupUrl(input);
  const { data } = await armRequest<Response>(
    `/subscriptions/${subscriptionId}/providers/Microsoft.Network/azureWebCategories/GetWebCategoryForUrl?api-version=${API_VERSION}`,
    { method: 'POST', body: JSON.stringify({ Url: url }) },
  );
  return {
    url: data.url || url,
    categories: (Array.isArray(data.categories) ? data.categories : [])
      .filter((c): c is { name: string; group?: string } => !!c?.name)
      .map((c) => ({ name: c.name, group: c.group || undefined })),
  };
}
