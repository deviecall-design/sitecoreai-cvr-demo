import { getPersonalizedRewrite } from '@sitecore-content-sdk/nextjs';
import type { CvrExperience } from './geolocation';

export type DemoLocation = Exclude<CvrExperience, 'Default'>;

export type DemoLocationEnvironment = Record<string, string | undefined>;

export type DemoLocationSelection = {
  city: DemoLocation;
  locale: 'en';
  variantId: string | undefined;
};

const normalizeDemoLocation = (
  value: string | null | undefined
): DemoLocation | undefined => {
  switch (value?.trim().toLowerCase()) {
    case 'sydney':
      return 'Sydney';
    case 'melbourne':
      return 'Melbourne';
    case 'tokyo':
      return 'Tokyo';
    default:
      return undefined;
  }
};

export const resolveDemoLocation = (
  value: string | null | undefined,
  environment: DemoLocationEnvironment
): DemoLocationSelection | undefined => {
  if (environment.DEMO_MODE_LOCATION !== 'true' || environment.VERCEL_ENV !== 'preview') {
    return undefined;
  }

  const city = normalizeDemoLocation(value);
  if (!city) {
    return undefined;
  }

  const variantIds: Record<DemoLocation, string | undefined> = {
    Sydney: environment.DEMO_MODE_LOCATION_SYDNEY_VARIANT_ID,
    Melbourne: environment.DEMO_MODE_LOCATION_MELBOURNE_VARIANT_ID,
    Tokyo: environment.DEMO_MODE_LOCATION_TOKYO_VARIANT_ID,
  };
  const variantId = variantIds[city]?.trim();

  return { city, locale: 'en', variantId: variantId || undefined };
};

export const getDemoLocationRewrite = (
  pathname: string,
  selection: DemoLocationSelection
): string | undefined =>
  selection.variantId
    ? getPersonalizedRewrite(pathname, [selection.variantId])
    : undefined;
