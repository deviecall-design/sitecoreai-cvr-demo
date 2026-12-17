# CVR SitecoreAI — Sydney / Melbourne / Tokyo editorial tiles

**Prepared:** 17 December 2026 | **Status:** Content and assets prepared; **not uploaded to SitecoreAI, not committed to GitHub, not deployed to Vercel**.

## What is included

- `content.json` — final editorial draft for the existing **Home > In the news** section: 3 city-specific section headings/introductions, 6 tile titles/descriptions, 6 alt texts, optional CTAs and editorial sources. Tokyo copy is in Japanese with English reference translations.
- Six original **AI-generated** 1536×1024 editorial JPGs (<450 KB each), currently stored in this folder. They are illustrative, NOT documentary images of real places; do not credit them as photographs of named facilities.
- `sitecore-field-workbook.csv` — per-field import mapping. Target Sitecore item IDs, actual field names and variant IDs are intentionally blank until a Codespaces agent/operator verifies the target environment.
- `asset-register.csv` — filenames, checksums, alt texts, image captions and blank target media IDs/URLs.
- `prepare_import.py` — offline validation and deterministic CSV generation.
- `read_only_sitecore_discovery.py` — optional authenticated **read-only** GraphQL test, with schema introspection; never mutates.
- `CODESPACES_AGENT_INSTRUCTIONS.md` — copy/paste handoff to GitHub Codespaces Copilot Agent.

## Visual slots and locale mapping

| Existing slot | Sydney `?location=Sydney` | Melbourne `?location=Melbourne` | Tokyo `?location=Tokyo` |
|---|---|---|---|
| Existing heading `In the news` | Sydney Skate Scene | Melbourne Skate Scene | 東京のスケートカルチャー |
| Existing intro | Sydney coastal skating | Alexandra Gardens and Melbourne style | Japanese Shibuya intro |
| Left tile (was `Latest Streetwear`) | Ride the Bondi Bowl | Discover Riverslide | 渋谷で楽しむスケート |
| Right tile (was `Latest Products`) | Sydney Skate Essentials | Laneway Skate Style | 東京のスケートアイテム |

Six *personalized tile contents* are proposed for the **existing** section. No new page or CTA is required. Do not modify or replace default content, default news heading, or hero assets. If the section is a single composite Sitecore rendering rather than three components, map fields inside the real data source rather than assuming separate renderings.

## Operational handoff

1. In Codespaces, use the GitHub repository `deviecall-design/sitecoreai-cvr-demo`. Stay on `feature/cvr-geolocation` (or create a new branch from the confirmed working Preview commit). **Do not merge to main or change Production.**
2. Extract this ZIP into a directory outside the Git-tracked project temporarily, or copy `content.json`, `assets`, `tools` and mapping CSVs into a dedicated `content/cvr-geo/` folder of the branch. **No secrets in the repository.**
3. From this folder run: `python3 prepare_import.py`. The manifest uses `assets/<filename>` paths; the validator accepts both that layout and this package's flattened image files. Validate the two CSVs.
4. Inspect the actual repo to confirm whether the Home news components are Sitecore-rendered, site data sources, or locally hardcoded. Find current renderings, their data sources, fields, variant layout/personalization rules and media items for Sydney, Melbourne and Tokyo. **Do not assume the screenshots provide IDs.**
5. Inspect SitecoreAI `CVR-demo-base` Sitecore items with authorized access; identify which environment `CVR SAI Demo` and preview use. Locate the existing separate page variants. Avoid accidentally updating items shared by the default and other variants. Create distinct content data sources or item versions as needed, using the real field schema. Confirm language/fallback and presentation assignments.
6. Import the six JPGs in this folder to SitecoreAI Media Library (authenticated SitecoreAI UI or verified Media API), record new media item IDs and media URLs into a working copy of the asset register, and assign images with alt text. **Copying images into Next.js `public/` does not update the Sitecore Media Library.**
7. In each personalized Page Builder variant, **assign the distinct geographic content item to each personalized component**; do not inline-edit a variant (inline edits can affect default). If API access is suitable, use Sitecore Authoring and Management GraphQL only after schema introspection and a reviewed dry-run mapping. Do not assume `updateItem` arguments before checking the live schema.
8. Review content changes in draft and the Preview environment first. Publishing Sitecore content may affect live content delivery independently of Vercel: identify publishing target and do not publish where Production would change without explicit release approval.
9. Verify section heading, intro, both tile headings, descriptions, images and Japanese text for all three `?location=` links on **one** Preview deployment. Verify default without `location` and About page are unchanged. Avoid modifying geolocation helper, locale routing or working hero.
10. Only after these checks, have the operator approve any broader publish/merge/redeploy. No such actions are carried out by this handoff package.

## Demo Preview location URLs (reported working previously; NOT reverified here)

- Sydney: `https://sitecoreai-cvr-demo-owg11l930-damienc13-5532s-projects.vercel.app/?location=Sydney`
- Melbourne: `https://sitecoreai-cvr-demo-owg11l930-damienc13-5532s-projects.vercel.app/?location=Melbourne`
- Tokyo: `https://sitecoreai-cvr-demo-owg11l930-damienc13-5532s-projects.vercel.app/?location=Tokyo`

These URLs were confirmed in the prior conversation, but were not independently retrievable in the preparation environment. Use the active Vercel Preview deployment if a newer deployment replaces them.

## Editorial fact-check/source notes

- **Sydney**: Waverley Council calls Bondi Skate Park a Campbell Parade, Bondi Beach facility built into its present form in 2004. It specifies intermediate-to-advanced use, sunrise-to-sunset access, safety equipment and respectful flow. https://www.waverley.nsw.gov.au/people-and-participation/parks-and-reserves/bondi-skate-park (accessed 17 Dec 2026). The tile copy avoids suggesting it is ideal for beginners.
- **Melbourne**: Riverslide's official YMCA site identifies it in Alexandra Gardens just outside the Melbourne CBD and describes lessons, skate shop and café. https://riverslide.ymca.org.au/ (accessed 17 Dec 2026).
- **Tokyo**: The official Shibuya Miyashita Park site identifies a skateboard area and an ongoing skateboard school. https://www.seibu-la.co.jp/park/miyashita-park/ (accessed 17 Dec 2026). The previous demo described its hero as 'Shibuya Skate Park'; the editorial content deliberately uses the verified **Miyashita Park** skate facility, not an unverified formal park name.

The news section is treated as evergreen editorial highlights, not date-specific current news, events or offers. The optional outbound links are sources, not required shop or product CTAs. Obtain permissions and validate brand review if using any named organization in a commercial showcase.

## Sitecore references

- Variant editing: https://doc.sitecore.com/sai/en/users/sitecoreai/personalize-and-test/personalize/edit-a-page-variant.html — requires assigning different content items to personalized components; inline editing may affect default.
- Modern Media Library upload: https://doc.sitecore.com/sai/en/users/sitecoreai/manage-content/modern-media-library/upload-a-media-file.html — availability may vary by tenant.
- Authoring GraphQL: https://doc.sitecore.com/sai/en/developers/sitecoreai/content-modeling-and-presentation/sitecore-authoring-and-management-graphql-api.html
- API authorization: https://doc.sitecore.com/sai/en/developers/sitecoreai/content-modeling-and-presentation/sitecore-authoring-and-management-graphql-api/walkthrough--enabling-and-authorizing-requests-to-the-authoring-and-management-api.html

## Status / restrictions

This sandbox could not authenticate to the GitHub repository (HTTP 401/403) or retrieve the Vercel Preview (403/404). There was no authenticated access to `CVR SAI Demo` Sitecore content items. Therefore **actual content item IDs, field names, Sitecore media paths, page variant IDs and publishing targets remain unverified**. The ZIP provides editorial content, images, mapping workbooks, read-only tooling and instructions, not a successful CMS installation. The geo integration ZIP seen in search could not be downloaded, so it is not bundled.
