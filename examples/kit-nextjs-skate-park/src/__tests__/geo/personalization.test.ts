import {
  normalizePersonalizationResult,
  parsePersonalizationTimeout,
  PREVIEW_PERSONALIZATION_TIMEOUT_LIMIT,
  resolvePersonalizeScope,
} from '@/lib/personalization';

describe('personalization response safety', () => {
  it('normalizes a null SDK no-match response to default behavior', () => {
    expect(normalizePersonalizationResult(null)).toEqual({ variantId: '' });
  });

  it('normalizes an undefined SDK response to default behavior', () => {
    expect(normalizePersonalizationResult(undefined)).toEqual({ variantId: '' });
  });

  it('preserves a genuine SDK variant match', () => {
    expect(normalizePersonalizationResult({ variantId: 'experience-variant-id' })).toEqual({
      variantId: 'experience-variant-id',
    });
  });

  it('falls back to the SDK default for missing timeout settings', () => {
    expect(parsePersonalizationTimeout(undefined)).toBe(500);
  });

  it('caps Preview SDK timeouts below the Vercel Edge/CDP budget', () => {
    expect(parsePersonalizationTimeout('2000')).toBe(
      PREVIEW_PERSONALIZATION_TIMEOUT_LIMIT
    );
  });

  it('prefers the public scope and falls back to connected environment scopes', () => {
    expect(resolvePersonalizeScope('public-scope', 'pages-scope', 'sitecore-scope')).toBe(
      'public-scope'
    );
    expect(resolvePersonalizeScope(undefined, 'pages-scope', 'sitecore-scope')).toBe(
      'pages-scope'
    );
    expect(resolvePersonalizeScope(undefined, undefined, 'sitecore-scope')).toBe(
      'sitecore-scope'
    );
  });
});
