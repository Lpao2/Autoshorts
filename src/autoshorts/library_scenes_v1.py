"""Read-only scene library for the AutoShorts local editor.

Important: runtime combination of a scene with an educational mechanism has NOT
been approved. This API does not activate scene selection in the production path.
"""
from pathlib import Path
import hashlib, json, re
ROOT=Path(__file__).with_name('assets')/'expanded-scenes-v1'
CAT_SHA='c84a052222262f8b910080e07276baf105678735a6a65edb64e9f9c46e2e3e5a'

def _sha(data): return hashlib.sha256(data).hexdigest()
def _checked(file,expected):
    p=Path(file)
    if p.is_symlink() or not p.is_file(): raise ValueError('Scene file unavailable or symlink')
    b=p.read_bytes()
    if _sha(b)!=expected: raise ValueError('Scene resource hash mismatch: '+p.name)
    return b

def catalog():
    d=json.loads(_checked(ROOT/'catalog.json',CAT_SHA))
    if d.get('version')!=1 or d.get('agent_selection_enabled') is not False:
        raise ValueError('Unexpected scene catalog policy')
    return d

def available(kind=None, include_review=False):
    items=list(catalog()['scenes'].values())
    if kind is not None:items=[v for v in items if v['kind']==kind]
    if not include_review:items=[v for v in items if v['editorial_status']=='PILOT_CANDIDATE']
    return sorted(items,key=lambda x:x['name'])

def scene_for(scene_id):
    row=catalog()['scenes'].get(scene_id)
    if row is None:raise KeyError('Scene not in technical catalog')
    return row

def checked_sources(scene_id):
    """Return ordered (namespace, bytes, sha) for a FUTURE isolated compositor.

    No JavaScript is evaluated or installed into K by this function.
    """
    row=scene_for(scene_id);out=[]
    for dep in row['dependencies']:
        ns,h=dep['namespace'],dep['sha']
        if not re.fullmatch(r'MP[A-Za-z0-9_]+',ns):raise ValueError('Invalid dependency namespace')
        out.append((ns,_checked(ROOT/'dependencies'/(h+'.js'),h),h))
    out.append((row['factory'],_checked(ROOT/'sources'/(row['sha']+'.js'),row['sha']),row['sha']))
    return out

def safety_summary():
    rows=list(catalog()['scenes'].values())
    return {'technical_passed':len(rows),'pilot_candidates':sum(r['editorial_status']=='PILOT_CANDIDATE' for r in rows),
            'manual_review':sum(r['editorial_status']=='REVIEW_VISIBILITY' for r in rows),
            'agent_selection_enabled':False}
