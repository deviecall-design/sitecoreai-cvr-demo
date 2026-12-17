# Paste into GitHub Codespaces Copilot Agent

Work on `deviecall-design/sitecoreai-cvr-demo` for the CVR SitecoreAI Skate Park demo. The working single Vercel Preview has Sydney, Melbourne and Tokyo via query-string location; default Production homepage works and must remain unchanged.

The attached `cvr-geo-content/` contains `content.json`, six original AI-generated JPGs (currently at the package root), `sitecore-field-workbook.csv`, `asset-register.csv` and scripts. Goal: replace placeholder **Home > In the news** section (heading, introduction, two tiles) **only within each geo-personalized variant** with this localized content, preferably as native SitecoreAI editable items, plus images in SitecoreAI Media Library.

## Constraints

- Do **not** modify main, Production, default Home variant, existing homepage hero, About, geolocation query override or Tokyo locale routing.
- Base work on `feature/cvr-geolocation` or a new feature branch from the confirmed working Preview commit. Avoid altering existing successful geo behavior.
- No actual Sitecore edits, media upload, publish, redeploy or git push until environment/branch and target item map have been confirmed in a read-only pass. Report the target scope before write operations. Never log/commit Sitecore access tokens, client secrets or `.sitecore/user.json`.
- SitecoreAI personalization variants can require **different content items assigned to each component**; do not inline edit default-shared items. Don't blindly patch the Next.js presentation with hardcoded copy and claim that SitecoreAI content is updated.
- The illustrations are AI-generated conceptual art, not photos of Bondi, Riverslide, or Miyashita Park; do not present them as documentary photography.
- Keep Tokyo strings UTF-8 and `ja-JP`. `content.json` is the only source of editorial truth.

## Discovery phase (read-only)

1. Run `python3 prepare_import.py` from `cvr-geo-content/`. Review `README.md`, `content.json`, generated workbooks and all 6 assets.
2. Inspect repo config and code paths to identify how Home news content is rendered, and if it's actually Sitecore-managed. Report exact components, props/field names, current data source paths and whether section/tiles are separate or composite renderings. Check `package.json`, Sitecore config, query/layout pipelines, and any existing test scripts. Do not assume field names.
3. From authorized SitecoreAI access in Codespaces identify the **CM environment**, Preview target, Home page item, default item IDs, Sydney/Melbourne/Tokyo page variant IDs, rendering/data source IDs, language versions and publishing targets. Verify that changes to each proposed item won't touch other variants or the default. Record this mapping in a local CSV, but don't commit any secrets.
4. If using Sitecore Authoring GraphQL, use `SITECORE_CM_URL` (https origin) and `SITECORE_ACCESS_TOKEN` securely as environment secrets, then run `python3 read_only_sitecore_discovery.py --query-sites` and `--schema-summary` from `cvr-geo-content/`. Introspect the exact query/mutation types and field input schema via the authenticated IDE before building any mutation. Don't assume `updateItem` syntax. Alternatively use the authenticated SitecoreAI Page Builder and Media Library UI.
5. Show a brief dry-run inventory before changing anything: 3 variants, expected item IDs and fields, six proposed image paths, publishing target and rollback backup plan. Flag any unresolved targets rather than guessing.

## Implementation phase (only after target confirmation)

6. Create independent content data sources or independent item versions for the News heading/intro and left/right tiles per city where supported by the actual component schema. Map text fields from `content.json` exactly; verify Japanese text rendering. Preserve all default data sources and rules.
7. Upload each of the six package JPGs to the intended Sitecore media library, capture media item ID and public media URL, provide image alt text from manifest, then attach it to corresponding content item. Ensure no Sitecore DAM/Media API assumptions absent documentation or working auth. Optional CTA labels/URLs only where the component has an existing functional CTA.
8. Assign new item(s) to the correct component(s) in each existing personalization variant using SitecoreAI Page Builder. If a composite section is a single item, update only its independent variant-specific copy. Read back draft items for exact match.
9. Review **only** on Preview / draft channels that won't change Production. Content publish and Vercel deploy are separate; determine publication scope before touching live content. If environment can't isolate Production, stop after preparing a reviewable change set and give manual instructions to the authorized operator.
10. Run repo lint/typecheck/test commands (using project-specific scripts), visual QA on *one* Preview deployment for `?location=Sydney`, `?location=Melbourne`, `?location=Tokyo` and no override. Confirm 2 tiles per city, section, images, alt texts, Tokyo Japanese, default hero and About unchanged. Log results and exact commit/deployment IDs; never claim deployment succeeded without actual verification.

## Output expected from the agent

- Discovery map: names/paths/IDs of source items, variants and media destinations; actual field types; precise scope of proposed modifications.
- Changes limited to a reviewed feature branch and/or isolated Sitecore Preview items; README of how the CMS content can be edited afterwards.
- Verification report: field diffs, Sitecore media item links, screenshots, tests and 4 location URL outcomes.
- Explicit status for draft, Sitecore publish, Vercel preview deploy and Production (not attempted / done with evidence / blocked).

Work in the order above. Do not fill in missing IDs, URLs, credentials or a false success status. Refer to `README.md` for sources and optional links.
