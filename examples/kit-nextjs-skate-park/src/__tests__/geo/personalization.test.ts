import {
  inspectPersonalizeResponseShape,
  instrumentPersonalizeHttp,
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

  it('diagnoses a successful response and confirms variantId presence', async () => {
    const originalFetch = globalThis.fetch;
    const responseData = { variantId: 'sydney-variant' };
    globalThis.fetch = jest.fn(async () =>
      ({
        status: 200,
        json: async () => responseData,
        clone: () => ({ json: async () => responseData }),
      }) as unknown as Response
    );
    const diagnostics: unknown[] = [];

    try {
      const result = await instrumentPersonalizeHttp(
        async () => {
          const response = await globalThis.fetch('/v1/personalize?siteId=test');
          return response.json();
        },
        true,
        true,
        (diagnostic) => diagnostics.push(diagnostic)
      );

      expect(result).toEqual({ variantId: 'sydney-variant' });
      expect(diagnostics).toEqual([
        expect.objectContaining({
          edgeHostname: 'https://localhost',
          resolvedSiteId: 'test',
          responseReceived: true,
          httpStatus: 200,
          responseShape: 'object',
          responseKeyNames: ['variantId'],
          variantIdExists: true,
          scopeConfigured: true,
          contextConfigured: true,
        }),
      ]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('diagnoses a failed HTTP response without a variantId', async () => {
    const originalFetch = globalThis.fetch;
    const responseData = { status: 'error', code: 'unauthorized' };
    globalThis.fetch = jest.fn(async () =>
      ({
        status: 401,
        json: async () => responseData,
        clone: () => ({ json: async () => responseData }),
      }) as unknown as Response
    );
    const diagnostics: unknown[] = [];

    try {
      await instrumentPersonalizeHttp(
        async () => {
          const response = await globalThis.fetch('/v1/personalize?siteId=test');
          return response.json();
        },
        false,
        true,
        (diagnostic) => diagnostics.push(diagnostic)
      );

      expect(diagnostics).toEqual([
        expect.objectContaining({
          edgeHostname: 'https://localhost',
          resolvedSiteId: 'test',
          responseReceived: true,
          httpStatus: 401,
          responseShape: 'object',
          variantIdExists: false,
          scopeConfigured: false,
          contextConfigured: true,
        }),
      ]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('diagnoses a null JSON response and classifies it separately', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = jest.fn(async () =>
      ({
        status: 200,
        json: async () => null,
        clone: () => ({ json: async () => null }),
      }) as unknown as Response
    );
    const diagnostics: unknown[] = [];

    try {
      await instrumentPersonalizeHttp(
        async () => {
          const response = await globalThis.fetch('/v1/personalize?siteId=test');
          return response.json();
        },
        true,
        true,
        (diagnostic) => diagnostics.push(diagnostic)
      );

      expect(diagnostics).toEqual([
        expect.objectContaining({
          edgeHostname: 'https://localhost',
          resolvedSiteId: 'test',
          responseReceived: true,
          httpStatus: 200,
          responseShape: 'null',
          responseKeyNames: [],
          variantIdExists: false,
        }),
      ]);
      expect(inspectPersonalizeResponseShape(null)).toEqual({
        responseShape: 'null',
        responseKeyNames: [],
        variantIdExists: false,
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('diagnoses transport failure with no HTTP response', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = jest.fn(async () => {
      throw new Error('network failure');
    });
    const diagnostics: unknown[] = [];

    try {
      await instrumentPersonalizeHttp(
        async () => {
          await globalThis.fetch('/v1/personalize?siteId=test');
          return null;
        },
        true,
        true,
        (diagnostic) => diagnostics.push(diagnostic)
      );
    } catch {
      // The instrumented transport failure is expected.
    } finally {
      expect(diagnostics).toEqual([
        expect.objectContaining({
          edgeHostname: 'https://localhost',
          resolvedSiteId: 'test',
          responseReceived: false,
          httpStatus: null,
          responseShape: 'transport_error',
          variantIdExists: false,
        }),
      ]);
      globalThis.fetch = originalFetch;
    }
  });
});
