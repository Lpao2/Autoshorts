"""Read-only public statistics, matched to local 3D production artifacts."""
import json
from pathlib import Path
from datetime import datetime,UTC
from autoshorts.channel_library import ChannelLibrary
from autoshorts.credential_store import FilesystemCredentialStore
from autoshorts.youtube_oauth import GoogleYouTubeOAuthBackend,YOUTUBE_SCOPES
from googleapiclient.discovery import build
from google.auth.transport.requests import Request
report=Path(__file__).parent;machine=Path.home()/'Desktop/maquina-preguica-3d'
profiles=ChannelLibrary().list();yt=None
for p in profiles:
 try:
  c=GoogleYouTubeOAuthBackend().load(FilesystemCredentialStore().read(p.channel_id+'.json'),YOUTUBE_SCOPES)
  if not c.valid:c.refresh(Request())
  yt=build('youtube','v3',credentials=c,cache_discovery=False);break
 except Exception:continue
if yt is None:raise RuntimeError('No locally available OAuth for read-only metrics')
local=[]
for f in machine.glob('videos/original-*/testes/automation.json'):
 try:
  d=json.loads(f.read_text());root=f.parent.parent
  r=d.get('receipt') or {}
  if not r:continue
  script=json.loads((root/'roteiro.json').read_text())
  title=script.get('titulo') or script.get('title')
  visual=json.loads((f.parent/'visual-selection.json').read_text()) if (f.parent/'visual-selection.json').exists() else {}
  env=visual.get('environment') or {}
  local.append({'job_id':root.name,'channel_id':d.get('youtube_channel_id'),'title':title,'topic':d.get('topic'),'publication_id':r.get('publication_id'),'remote_video_id':r.get('remote_video_id'),'scheduled_at':r.get('scheduled_at'),'direction_version':d.get('authoring_direction_version'),'transitions':script.get('direcaoVisual',{}).get('transitions'),'actorFacing':script.get('direcaoVisual',{}).get('actorFacing'),'background':script.get('direcaoVisual',{}).get('background'),'ambienteAutoShorts':script.get('ambienteAutoShorts'),'environment_namespace':env.get('namespace'),'assignment_id':env.get('assignment_id')})
 except (OSError,ValueError):continue
ids=list(dict.fromkeys([p.youtube_id for p in profiles if p.youtube_id]+[d['channel_id'] for d in local if d['channel_id']]));channels={}
for item in yt.channels().list(part='contentDetails,snippet',id=','.join(ids)).execute().get('items',[]):channels[item['id']]=item
videos=[]
for cid,ch in channels.items():
 playlist=ch['contentDetails']['relatedPlaylists']['uploads']
 for item in yt.playlistItems().list(part='snippet,contentDetails',playlistId=playlist,maxResults=20).execute().get('items',[]):
  s=item['snippet'];vid=item['contentDetails']['videoId']
  matches=[d for d in local if d['channel_id']==cid and (d['remote_video_id']==vid or d['title']==s['title'])]
  if len(matches)!=1:continue
  videos.append({**matches[0],'remote_video_id':vid,'channel':ch['snippet']['title'],'youtube_title':s['title'],'published_at':item['contentDetails'].get('videoPublishedAt'),'match':'remote_id' if matches[0]['remote_video_id']==vid else 'exact_channel_and_unique_title'})
for start in range(0,len(videos),50):
 batch=videos[start:start+50]
 remote={v['id']:v for v in yt.videos().list(part='statistics,status,contentDetails',id=','.join(v['remote_video_id'] for v in batch)).execute().get('items',[])}
 for row in batch:
  v=remote.get(row['remote_video_id'],{});row['metrics']=v.get('statistics');row['privacy']=v.get('status',{}).get('privacyStatus');row['duration']=v.get('contentDetails',{}).get('duration')
result={'collected_at':datetime.now(UTC).isoformat(),'source':'YouTube Data API read-only; local production matching, central server offline','coverage':'Latest 20 uploads/channel; only uniquely matched delivered local originals. Central checksum relation cannot be refreshed. No retention/CTR data.','local_deliveries':len(local),'videos':videos,'local_artifacts':local}
(report/'metrics-local.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
print(json.dumps({'matched':len(videos),'public':sum(v['privacy']=='public' for v in videos),'local_deliveries':len(local)},ensure_ascii=False))
