import json,sqlite3
from pathlib import Path
from datetime import datetime,UTC
from dotenv import load_dotenv
from autoshorts.credential_store import FilesystemCredentialStore
from autoshorts.youtube_oauth import GoogleYouTubeOAuthBackend,YOUTUBE_SCOPES
from googleapiclient.discovery import build
from google.auth.transport.requests import Request
load_dotenv('/srv/autoshorts/run/runtime.env');load_dotenv('/srv/autoshorts/run/secrets.env')
db=sqlite3.connect('file:/srv/autoshorts/data/autoshorts.db?mode=ro',uri=True);db.row_factory=sqlite3.Row
rows=[];refs=[]
for r in db.execute('SELECT p.id,p.title,p.remote_video_id,p.published_at,p.status,p.privacy_status,p.video_path,p.video_checksum,p.publishing_channel_id,b.youtube_channel_title,b.youtube_channel_id,b.credential_ref FROM publications p LEFT JOIN channel_bindings b ON b.publishing_channel_id=p.publishing_channel_id WHERE p.remote_video_id IS NOT NULL ORDER BY p.published_at DESC'):
 try:m=json.loads((Path(r['video_path']).parent/'manifest.json').read_text())
 except (OSError,ValueError):continue
 if m.get('pipeline')!='maquina-preguica-3d' or m.get('channel_id')!=r['publishing_channel_id'] or m.get('checksums',{}).get('video')!=r['video_checksum']:continue
 d=dict(r);ref=d.pop('credential_ref');rows.append({**d,'job_id':m.get('job_id')});refs.append(ref)
youtube=None
for ref in dict.fromkeys(refs):
 try:
  c=GoogleYouTubeOAuthBackend().load(FilesystemCredentialStore().read(ref),YOUTUBE_SCOPES)
  if not c.valid:c.refresh(Request())
  youtube=build('youtube','v3',credentials=c,cache_discovery=False);break
 except Exception:continue
items={};warning=None
if youtube:
 try:
  for start in range(0,len(rows),50):
   resp=youtube.videos().list(part='snippet,statistics,status,contentDetails',id=','.join(r['remote_video_id'] for r in rows[start:start+50])).execute()
   items.update({v['id']:v for v in resp.get('items',[])})
 except Exception as e:warning=type(e).__name__
else:warning='OAuth unavailable'
for r in rows:
 v=items.get(r['remote_video_id'],{});r['metrics']=v.get('statistics');r['youtube_status']=v.get('status',{}).get('privacyStatus');r['youtube_published_at']=v.get('snippet',{}).get('publishedAt');r['duration']=v.get('contentDetails',{}).get('duration')
print(json.dumps({'collected_at':datetime.now(UTC).isoformat(),'warning':warning,'videos':rows},ensure_ascii=False))
