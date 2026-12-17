#!/usr/bin/env python3
"""Optional read-only Sitecore Authoring GraphQL environment smoke test.

This tool never submits a mutation. Requires SITECORE_CM_URL, SITECORE_ACCESS_TOKEN.
Do not commit the token or paste it into a chat. Default action is no network request.
Usage: python tools/read_only_sitecore_discovery.py --query-sites
       python tools/read_only_sitecore_discovery.py --schema-summary
"""
import argparse
import json
import os
import sys
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

DOC_ENDPOINT = '/sitecore/api/authoring/graphql/v1/'

def call(query):
    host = os.environ.get('SITECORE_CM_URL', '').rstrip('/')
    token = os.environ.get('SITECORE_ACCESS_TOKEN', '')
    parsed = urlparse(host)
    if parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.password or parsed.path not in ('','/'):
        raise ValueError('SITECORE_CM_URL must be a plain https://<trusted-cm-host> origin (no path)')
    if not token:
        raise ValueError('Missing SITECORE_ACCESS_TOKEN (never log or commit credentials)')
    url = host + DOC_ENDPOINT
    request = Request(url, data=json.dumps({'query':query}).encode('utf-8'), method='POST',
                      headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'})
    with urlopen(request, timeout=20) as response:
        data=json.load(response)
    if data.get('errors'): raise RuntimeError('GraphQL response errors: '+json.dumps(data['errors'])[:500])
    return data.get('data')

if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    group=parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--query-sites',action='store_true')
    group.add_argument('--schema-summary',action='store_true')
    args=parser.parse_args()
    try:
        if args.query_sites: result=call('query { sites { name } }')
        else: result=call('query { __schema { queryType { name fields { name } } mutationType { name fields { name } } } }')
        if args.schema_summary:
            schema=result['__schema']
            print(json.dumps({'query_operations':[o['name'] for o in schema['queryType']['fields']],
              'mutation_operations_available_for_review':[o['name'] for o in (schema.get('mutationType') or {}).get('fields',[])]},indent=2))
        else: print(json.dumps(result,ensure_ascii=False,indent=2))
    except (ValueError,KeyError,RuntimeError,HTTPError,URLError,TimeoutError) as exc:
        print('Discovery failed: '+str(exc),file=sys.stderr);sys.exit(1)
