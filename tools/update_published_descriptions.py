"""Apply niche descriptions to current published batch; preserve video metadata."""
import json
from pathlib import Path
from autoshorts.channel_growth import description
from autoshorts.channel_library import ChannelLibrary
from autoshorts.library_branding import resolve
from autoshorts.library_production import remote

root = Path.home()/'.local/state/autoshorts/original-cycle/2026-11-18'
report = json.loads((root/'public-release.json').read_text())
updates=[]
for slug, job in report['jobs'].items():
    if job.get('status') != 'PUBLISHED':
        continue
    state=json.loads((root/(slug+'.json')).read_text())
    updates.append({'slug':slug,'id':job['receipt']['remote_video_id'],
                    'channel_id':ChannelLibrary(include_legacy=True).get(slug).channel_id,
                    'description':description(slug,state['plan']['topic'],resolve(slug)['handle'])})
code='''import json,sys,os
from pathlib import Path
from datetime import datetime,UTC
from googleapiclient.discovery import build
from autoshorts.automation_store import AutomationStore
from autoshorts.credential_store import FilesystemCredentialStore
from autoshorts.youtube_publishing import YouTubePublicationService
from autoshorts.state_store import StateStore
os.environ['AUTOSHORTS_CREDENTIALS_DIR']='/srv/autoshorts/credentials'
updates=json.load(sys.stdin);results=[]
archive=Path('/srv/autoshorts/data/archives')/('descriptions-'+datetime.now(UTC).strftime('%Y%m%dT%H%M%SZ'));archive.mkdir(parents=True)
with StateStore(Path('/srv/autoshorts/data/autoshorts.db')) as state:
 service=YouTubePublicationService(AutomationStore(Path('/srv/autoshorts/config/automation.local.json')).load(),state,FilesystemCredentialStore())
 for item in updates:
  try:
   creds=service.connection_service.load_verified_credentials(item['channel_id']);yt=build('youtube','v3',credentials=creds,cache_discovery=False)
   video=yt.videos().list(part='snippet,statistics',id=item['id']).execute()['items'][0]
   row=state.connection.execute('SELECT youtube_channel_id FROM publications WHERE remote_video_id=?',(item['id'],)).fetchone()
   if video['snippet']['channelId']!=row[0]:raise ValueError('Channel mismatch')
   (archive/(item['slug']+'.json')).write_text(json.dumps(video,ensure_ascii=False,indent=2))
   snippet={k:v for k,v in video['snippet'].items() if k in ['title','categoryId','tags','defaultLanguage','defaultAudioLanguage']};snippet['description']=item['description']
   if video['snippet']['description']!=item['description']:
    updated=yt.videos().update(part='snippet',body={'id':item['id'],'snippet':snippet}).execute()
    if updated['snippet']['description']!=item['description']:raise RuntimeError('API did not accept the description')
   with state.connection:state.connection.execute('UPDATE publications SET description=?,updated_at=? WHERE remote_video_id=?',(item['description'],datetime.now(UTC).isoformat(),item['id']))
   results.append({'slug':item['slug'],'updated':True,'statistics':video.get('statistics',{}),'analytics_scope':any('yt-analytics' in s for s in (creds.granted_scopes or creds.scopes or []))})
  except Exception as e:results.append({'slug':item['slug'],'error':str(e)})
print(json.dumps({'archive':str(archive),'results':results}))
'''
result=remote(code,updates,timeout=180)
path=Path.home()/'.local/state/autoshorts/description-update-receipt.json'
path.write_text(json.dumps(result,ensure_ascii=False,indent=2))
print(json.dumps(result,ensure_ascii=False))
