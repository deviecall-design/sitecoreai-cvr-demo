#!/usr/bin/env python3
"""Validate and export a SitecoreAI editorial handoff. No remote calls or writes."""
import csv
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MANIFEST = ROOT / 'content.json'
EXPORT = ROOT / 'sitecore-field-workbook.csv'
ASSET_EXPORT = ROOT / 'asset-register.csv'
KEYS = ('sydney', 'melbourne', 'tokyo')


def load_validate():
    data = json.loads(MANIFEST.read_text(encoding='utf-8'))
    assert data['schema_version'] == '1.0'
    assert tuple(data['cities']) == KEYS, 'Three expected cities in stable order'
    assert all(c['variant_query_value'] == c['market'].split(',')[0] for c in data['cities'].values())
    found = set()
    for code, city in data['cities'].items():
        assert city['section']['heading'].strip() and city['section']['introduction'].strip()
        assert [t['slot'] for t in city['tiles']] == ['left', 'right']
        assert city['language'] == ('ja-JP' if code == 'tokyo' else 'en-AU')
        for tile in city['tiles']:
            assert tile['key'] not in found
            found.add(tile['key'])
            assert tile['title'].strip() and tile['description'].strip() and tile['image_alt'].strip()
            image = ROOT / tile['image']
            if not image.is_file():
                image = ROOT / Path(tile['image']).name
            assert image.is_file(), f'Missing image {image}'
            assert image.suffix == '.jpg' and image.stat().st_size > 10000
            assert not tile['optional_cta_url'] or tile['optional_cta_url'].startswith('https://')
    assert len(found) == 6
    return data


def export(data):
    # Item IDs and field names are deliberately blank: discover against the real environment.
    with EXPORT.open('w', encoding='utf-8-sig', newline='') as fp:
        w = csv.DictWriter(fp, fieldnames=['city','language','variant_query_value','component','slot',
          'proposed_item_name','field_role','proposed_value','target_sitecore_item_id','actual_field_name',
          'sitecore_page_variant','verify_component_is_independent','review_status'])
        w.writeheader()
        for code, city in data['cities'].items():
            for role in ['heading', 'introduction']:
                w.writerow(dict(city=code,language=city['language'],variant_query_value=city['variant_query_value'],
                    component='section',slot='section',proposed_item_name=f'CVR-{code}-news-intro',field_role=role,
                    proposed_value=city['section'][role],target_sitecore_item_id='',actual_field_name='',
                    sitecore_page_variant='',verify_component_is_independent='',review_status='PENDING'))
            for t in city['tiles']:
                for role in ['title','description','image','image_alt']:
                    w.writerow(dict(city=code,language=city['language'],variant_query_value=city['variant_query_value'],
                        component='tile',slot=t['slot'],proposed_item_name=f'CVR-{t["key"]}',field_role=role,
                        proposed_value=t[role],target_sitecore_item_id='',actual_field_name='',
                        sitecore_page_variant='',verify_component_is_independent='',review_status='PENDING'))
    with ASSET_EXPORT.open('w', encoding='utf-8-sig', newline='') as fp:
        w=csv.DictWriter(fp,fieldnames=['city','tile_key','local_filename','bytes','sha256','alt_text','caption','source_url','sitecore_media_item_id','sitecore_media_url'])
        w.writeheader()
        for code,city in data['cities'].items():
            for t in city['tiles']:
                p=ROOT/t['image']
                if not p.is_file():
                    p=ROOT/Path(t['image']).name
                w.writerow(dict(city=code,tile_key=t['key'],local_filename=p.relative_to(ROOT).as_posix(),bytes=p.stat().st_size,
                   sha256=hashlib.sha256(p.read_bytes()).hexdigest(),alt_text=t['image_alt'],
                   caption=t['image_caption'],source_url=t['source_url'] or '',sitecore_media_item_id='',sitecore_media_url=''))
    return EXPORT, ASSET_EXPORT


if __name__ == '__main__':
    try:
        data = load_validate(); files = export(data)
        print('PASS: 3 geo variants, 6 tiles, 6 images. Workbook: ' + ', '.join(str(x) for x in files))
    except (AssertionError, FileNotFoundError, KeyError, ValueError) as exc:
        print('FAIL: ' + str(exc), file=sys.stderr)
        sys.exit(1)
