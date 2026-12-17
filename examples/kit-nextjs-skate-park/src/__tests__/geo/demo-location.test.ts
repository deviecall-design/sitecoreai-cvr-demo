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
  DEMO_MODE_LOCATION_TOKYO_VARIANT_ID: 'tokyo-published-id',
};

describe('demo location variants', () => {
  it('resolves requested city names to their configured published variant IDs', () => {
    expect(resolveDemoLocation('Sydney', previewEnvironment)).toEqual({
      city: 'Sydney',
      variantId: 'sydney-published-id',
    });
    expect(resolveDemoLocation('MELBOURNE', previewEnvironment)).toEqual({
      city: 'Melbourne',
      variantId: 'melbourne-published-id',
    });
    expect(resolveDemoLocation('Tokyo', previewEnvironment)).toEqual({
      city: 'Tokyo',
      variantId: 'tokyo-published-id',
    });
  });

  it('uses the Content SDK variant rewrite for the selected ID', () => {
    const selection = resolveDemoLocation('Sydney', previewEnvironment);

    expect(selection && getDemoLocationRewrite('/skate-park/en', selection)).toBe(
      '/skate-park/en/_variantId_sydney-published-id'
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

    expect(selection).toEqual({ city: 'Tokyo', variantId: undefined });
    expect(selection && getDemoLocationRewrite('/skate-park/ja', selection)).toBeUndefined();
  });
});
