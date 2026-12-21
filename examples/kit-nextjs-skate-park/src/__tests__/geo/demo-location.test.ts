import {
  getDemoLocationRewrite,
  resolveDemoLocation,
  type DemoLocationEnvironment,
} from '@/lib/demo-location';

jest.mock('@sitecore-content-sdk/nextjs', () => ({
  getPersonalizedRewrite: (pathname: string, variantIds: string[]) =>
    `${pathname}${variantIds.map((variantId) => `/_variantId_${variantId}`).join('')}`,
}));

const previewEnvironment: DemoLocationEnvironment = {
  DEMO_MODE_LOCATION: 'true',
  VERCEL_ENV: 'preview',
  DEMO_MODE_LOCATION_SYDNEY_VARIANT_ID: 'sydney-published-id',
  DEMO_MODE_LOCATION_MELBOURNE_VARIANT_ID: 'melbourne-published-id',
  DEMO_MODE_LOCATION_TOKYO_VARIANT_ID: 'c9e9e91f2d904d60b015e81ff0a7a380',
};

describe('demo location variants', () => {
  it('resolves requested city names to their configured published variant IDs', () => {
    expect(resolveDemoLocation('Sydney', previewEnvironment)).toEqual({
      city: 'Sydney',
      locale: 'en',
      variantId: 'sydney-published-id',
    });
    expect(resolveDemoLocation('MELBOURNE', previewEnvironment)).toEqual({
      city: 'Melbourne',
      locale: 'en',
      variantId: 'melbourne-published-id',
    });
    expect(resolveDemoLocation('Tokyo', previewEnvironment)).toEqual({
      city: 'Tokyo',
      locale: 'en',
      variantId: 'c9e9e91f2d904d60b015e81ff0a7a380',
    });
  });

  it('uses the Content SDK variant rewrite for the selected ID', () => {
    const selection = resolveDemoLocation('Sydney', previewEnvironment);

    expect(selection && getDemoLocationRewrite('/skate-park/en', selection)).toBe(
      '/skate-park/en/_variantId_sydney-published-id'
    );
  });

  it('selects the Sydney variant from normalized Australian geo headers', () => {
    expect(
      resolveDemoLocation(null, previewEnvironment, {
        country: ' au ',
        city: ' sYDNeY ',
      })
    ).toEqual({
      city: 'Sydney',
      locale: 'en',
      variantId: 'sydney-published-id',
    });
  });

  it('selects the Melbourne variant from Australian geo headers', () => {
    expect(
      resolveDemoLocation(null, previewEnvironment, {
        country: 'AU',
        city: 'Melbourne',
      })
    ).toEqual({
      city: 'Melbourne',
      locale: 'en',
      variantId: 'melbourne-published-id',
    });
  });

  it('selects the Tokyo variant for Japan regardless of city', () => {
    expect(
      resolveDemoLocation(null, previewEnvironment, {
        country: ' jp ',
        city: 'Osaka',
      })
    ).toEqual({
      city: 'Tokyo',
      locale: 'en',
      variantId: 'c9e9e91f2d904d60b015e81ff0a7a380',
    });
  });

  it('leaves unmatched or missing geo locations on the normal homepage', () => {
    expect(
      resolveDemoLocation(null, previewEnvironment, {
        country: 'US',
        city: 'Seattle',
      })
    ).toBeUndefined();
    expect(resolveDemoLocation(null, previewEnvironment)).toBeUndefined();
  });

  it('gives a valid manual location override priority over geo headers', () => {
    expect(
      resolveDemoLocation(' Sydney ', previewEnvironment, {
        country: 'AU',
        city: 'Melbourne',
      })
    ).toEqual({
      city: 'Sydney',
      locale: 'en',
      variantId: 'sydney-published-id',
    });
  });

  it('uses English and the published Tokyo variant ID for the Tokyo demo override', () => {
    const selection = resolveDemoLocation('Tokyo', previewEnvironment);

    expect(selection?.locale).toBe('en');
    expect(
      selection && getDemoLocationRewrite('/skate-park/en', selection)
    ).toBe(
      '/skate-park/en/_variantId_c9e9e91f2d904d60b015e81ff0a7a380'
    );
  });

  it.each([
    ['Production', { ...previewEnvironment, VERCEL_ENV: 'production' }],
    ['disabled', { ...previewEnvironment, DEMO_MODE_LOCATION: 'false' }],
    ['local', { ...previewEnvironment, VERCEL_ENV: undefined }],
  ])('does not activate in %s', (_environment, environment) => {
    expect(resolveDemoLocation('Sydney', environment)).toBeUndefined();
  });

  it('does not resolve unsupported locations or missing variant IDs', () => {
    expect(resolveDemoLocation('Default', previewEnvironment)).toBeUndefined();
    const selection = resolveDemoLocation('Tokyo', {
      ...previewEnvironment,
      DEMO_MODE_LOCATION_TOKYO_VARIANT_ID: '',
    });

    expect(selection).toEqual({
      city: 'Tokyo',
      locale: 'en',
      variantId: undefined,
    });
    expect(selection && getDemoLocationRewrite('/skate-park/ja', selection)).toBeUndefined();
  });
});
