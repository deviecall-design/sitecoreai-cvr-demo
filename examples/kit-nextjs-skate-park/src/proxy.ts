import { NextResponse, type NextRequest } from 'next/server';
import {
  defineProxy,
  PreviewProxy,
  AppRouterMultisiteProxy,
  PersonalizeProxy,
  ProxyBase,
  RedirectsProxy,
  LocaleProxy,
} from '@sitecore-content-sdk/nextjs/proxy';
import sites from '.sitecore/sites.json';
import scConfig from 'sitecore.config';
import { routing } from './i18n/routing';
import client from './lib/sitecore-client';
import {
  getLocationContext,
  getPersonalizeGeoData,
  getVercelGeolocation,
} from './lib/geolocation';
import {
  instrumentPersonalizeHttp,
  normalizePersonalizationResult,
} from './lib/personalization';
import { getDemoLocationRewrite, resolveDemoLocation } from './lib/demo-location';

const preview = new PreviewProxy({
    client,
    ...scConfig.api.edge,
});

class CvrLocaleProxy extends LocaleProxy {
  protected getLanguage(req: NextRequest, res?: NextResponse): string {
    const cvrLocale = req.headers.get('x-cvr-locale');
    if (cvrLocale && routing.locales.includes(cvrLocale)) {
      return cvrLocale;
    }
    return super.getLanguage(req, res);
  }
}

const locale = new CvrLocaleProxy({
  /**
   * List of sites for site resolver to work with
   */
  sites,
  /**
   * List of all supported locales configured in routing.ts
   */
  locales: routing.locales.slice(),
  defaultLanguage: scConfig.defaultLanguage,
  // This function determines if the middleware should be turned off on per-request basis.
  // Certain paths are ignored by default (e.g. files and Next.js API routes), but you may wish to disable more.
  // This is an important performance consideration since Next.js Edge middleware runs on every request.
  // in multilanguage scenarios, we need locale middleware to always run first to ensure locale is set and used correctly by the rest of the middlewares
  skip: () => false,
});

const multisite = new AppRouterMultisiteProxy({
  /**
   * List of sites for site resolver to work with
   */
  sites,
  ...scConfig.api.edge,
  ...scConfig.multisite,
  // This function determines if the middleware should be turned off on per-request basis.
  // Certain paths are ignored by default (e.g. files and Next.js API routes), but you may wish to disable more.
  // This is an important performance consideration since Next.js Edge middleware runs on every request.
  skip: () => false,
});

const redirects = new RedirectsProxy({
  /**
   * List of sites for site resolver to work with
   */
  sites,
  ...scConfig.api.edge,
  ...scConfig.api.local,
  ...scConfig.redirects,
  // This function determines if the middleware should be turned off on per-request basis.
  // Certain paths are ignored by default (e.g. Next.js API routes), but you may wish to disable more.
  // By default it is disabled while in development mode.
  // This is an important performance consideration since Next.js Edge middleware runs on every request.
  skip: () => false,
});

const getDemoLocationForRequest = (req: NextRequest) => {
  return resolveDemoLocation(
    req.nextUrl.searchParams.get('location'),
    process.env,
    req.nextUrl.pathname === '/' ? getVercelGeolocation(req) : {}
  );
};

class DemoLocationVariantProxy extends ProxyBase {
  async handle(req: NextRequest, res: NextResponse): Promise<NextResponse> {
    const selection = getDemoLocationForRequest(req);
    if (!selection || this.disabled(req, res) || this.isPreview(req)) {
      return res;
    }

    const rewritePath = getDemoLocationRewrite(this.getPathname(req, res), selection);
    if (!rewritePath) {
      const message = `Demo mode variant ID is not configured for ${selection.city}.`;
      console.error(`[DemoLocationVariantProxy] ${message}`);
      return new NextResponse(message, {
        status: 500,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    }

    return this.rewrite(rewritePath, req, res);
  }
}

const demoLocationVariant = new DemoLocationVariantProxy({ sites });

class CvrPersonalizeProxy extends PersonalizeProxy {
  protected async personalize({
    params,
    friendlyId,
    language,
    timeout,
    variantIds,
    geo,
  }: {
    params: {
      referrer: string;
      utm: {
        campaign: string | undefined;
        source: string | undefined;
        medium: string | undefined;
        content: string | undefined;
        [key: string]: string | undefined;
      };
    };
    friendlyId: string;
    language: string;
    timeout?: number;
    variantIds?: string[];
    geo?: { city?: string; country?: string; region?: string };
  }): Promise<{ variantId: string }> {
    try {
      const result = await instrumentPersonalizeHttp(
        () =>
          super.personalize({
            params,
            friendlyId,
            language,
            timeout,
            variantIds,
            geo,
          }),
        Boolean(scConfig.personalize?.scope),
        Boolean(scConfig.api.edge.contextId)
      );
      if (result && typeof result === 'object' && 'variantId' in result) {
        const variantId =
          typeof result.variantId === 'string' && result.variantId.length > 0
            ? 'matched'
            : 'no_match';
        console.debug('[PersonalizeProxy] Personalization result', {
          result: variantId,
          friendlyIdConfigured: Boolean(friendlyId),
          variantCount: variantIds?.length ?? 0,
          geoFields: [
            ...(geo?.city ? ['city'] : []),
            ...(geo?.country ? ['country'] : []),
            ...(geo?.region ? ['region'] : []),
          ],
          scopeConfigured: Boolean(scConfig.personalize?.scope),
        });
      } else {
        console.debug('[PersonalizeProxy] Personalization returned null or no usable response');
      }
      return normalizePersonalizationResult(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      let reason = 'request_error';
      if (message.includes('[IE-003] Timeout exceeded')) {
        reason = 'timeout';
      } else if (/auth|401|403|unauthor|forbidden/i.test(message)) {
        reason = 'authentication_or_authorization';
      }
      console.debug('[PersonalizeProxy] Personalization unavailable; using default', {
        reason,
        scopeConfigured: Boolean(scConfig.personalize?.scope),
      });
      return { variantId: '' };
    }
  }
}

const personalize = new CvrPersonalizeProxy({
  /**
   * List of sites for site resolver to work with
   */
  sites,
  ...scConfig.api.edge,
  ...scConfig.personalize,
  extractGeoDataCb: (req) => {
    if (!req) {
      return {};
    }
    return getPersonalizeGeoData(req);
  },
  // This function determines if the middleware should be turned off on per-request basis.
  // Certain paths are ignored by default (e.g. Next.js API routes), but you may wish to disable more.
  // By default it is disabled while in development mode.
  // This is an important performance consideration since Next.js Edge middleware runs on every request.
  skip: (req) => Boolean(getDemoLocationForRequest(req)),
});

export default async function proxy(req: NextRequest) {
  const location = getLocationContext(req);
  const demoLocation = getDemoLocationForRequest(req);
  const requestLocale = demoLocation?.locale ?? location.locale;

  req.headers.set('x-cvr-location', location.experience);
  req.headers.set('x-cvr-locale', requestLocale);
  if (location.geo.city) req.headers.set('x-cvr-city', location.geo.city);
  if (location.geo.country) req.headers.set('x-cvr-country', location.geo.country);
  if (location.geo.region) req.headers.set('x-cvr-region', location.geo.region);

  const response = await defineProxy(
    preview,
    locale,
    multisite,
    redirects,
    demoLocationVariant,
    personalize
  ).exec(req);

  if (location.override) {
    response.cookies.set('cvr_location', location.override.toLowerCase(), {
      path: '/',
      httpOnly: false,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  response.headers.set('x-cvr-location', location.experience);
  response.headers.set('x-cvr-locale', requestLocale);

  return response;
}

export const config = {
  /*
   * Match all paths except for:
   * 1. API route handlers
   * 2. /_next (Next.js internals)
   * 3. /sitecore/api (Sitecore API routes)
   * 4. /- (Sitecore media)
   * 5. /healthz (Health check)
   * 7. all root files inside /public
   */
  matcher: [
    '/',
    '/((?!api/|\\.well-known/|sitemap|robots|llms|_next/|healthz|sitecore/api/|-/|favicon.ico|sc_logo.svg|ai/).*)',
  ],
};