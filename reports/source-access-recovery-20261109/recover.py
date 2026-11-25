"""One-off recovery via existing orchestrator leases; no manual publishing."""
from pathlib import Path
import datetime,json,os,shutil,sqlite3,subprocess,time
ROOT=Path('/srv/autoshorts')
report=ROOT/'run/source-access-recovery';report.mkdir(exist_ok=True,mode=0o700)
env=ROOT/'run/runtime.env';backup=report/'runtime.env.before'
if not backup.exists():shutil.copy2(env,backup);os.chmod(backup,0o600)
key='AUTOSHORTS_YOUTUBE_COOKIE_FILE'
lines=[x for x in env.read_text().splitlines() if not x.startswith(key+'=')]
lines.append(key+'=/srv/autoshorts/run/youtube-source.cookies.txt')
tmp=env.with_suffix('.source-part');tmp.write_text('\n'.join(lines)+'\n');os.chmod(tmp,0o600);tmp.replace(env)
from dotenv import load_dotenv
load_dotenv(env,override=True);load_dotenv(ROOT/'run/secrets.env')
from autoshorts.state_store import StateStore
from autoshorts.orchestrator_cli import main
checks=json.loads((ROOT/'run/source-access-check.json').read_text())
assert len(checks)==2 and all(x['passed'] for x in checks)
with StateStore(ROOT/'data/autoshorts.db') as state:
 for item in checks:
  rows=state.connection.execute('SELECT profile_id FROM youtube_source_failures WHERE youtube_id=?',(item['video_id'],)).fetchall()
  for row in rows:state.clear_source_failure(row[0],item['video_id'])

# Recover only the ingest stage. The existing worker resumes these cached sources;
# no second rendering/transcription loop and no restart of the busy main collector.
from datetime import datetime, timezone
from uuid import uuid4
from autoshorts.automation_config import load_automation_config
from autoshorts.collection import YouTubeAccess
from autoshorts.config import load_settings
from autoshorts.ingestion import ingest_with_replacement
from autoshorts.orchestrator import Orchestrator,PipelineChannelProducer
import hashlib
config=load_automation_config(ROOT/'config/automation.local.json')
settings=load_settings();workspace=ROOT/'data/automation'
access=YouTubeAccess(cookie_file=ROOT/'run/youtube-source.cookies.txt')
results=[]
with StateStore(ROOT/'data/autoshorts.db') as state:
 producer=PipelineChannelProducer(config,state,settings,workspace,access)
 orch=Orchestrator(config,state,producer)
 for context in orch.active_channels():
  key=context.channel.channel_id
  if key not in {'cbacbb98-91b5-51ae-91c2-669a6da3c0b9','e76405c6-5e84-502d-a851-4edfad3b4b92'}:continue
  owner='source-access-recovery-'+uuid4().hex
  if not state.acquire_orchestrator_lease(key,owner,datetime.now(timezone.utc),1800):
   results.append(dict(channel_id=key,status='LOCKED_BY_EXISTING_PRODUCER'));continue
  try:
   profiles=[p for p in state.theme_market_profiles() if p.theme_key==context.theme.output_subdirectory and p.platform=='youtube' and p.enabled]
   preferred=[p for p in profiles if p.is_default_for_theme]
   assert len(preferred or profiles)==1
   profile=(preferred or profiles)[0]
   source=producer._resumable_source(key)
   if source is None:
    from autoshorts.ingestion import SourceCandidate,ingest,_rejection_reason,_candidate_sort_key
    from autoshorts.collection import VideoCandidate
    from autoshorts.editorial_sources import SourceValidationStatus,SourceRightsStatus
    from datetime import date,timedelta
    linked=[(a,s) for a,s in state.theme_content_sources(profile.profile_id) if a.enabled and s.enabled and s.validation_status is SourceValidationStatus.VALIDATED and s.rights_status is not SourceRightsStatus.RESTRICTED]
    candidates=[]
    for association,origin in linked:
     rows=state.connection.execute("SELECT m.* FROM youtube_source_metadata m LEFT JOIN videos v USING(youtube_id) WHERE m.creator=? AND (v.status IS NULL OR v.status='FAILED') ORDER BY m.upload_date DESC",(origin.display_name,)).fetchall()
     for row in rows:
      published=date.fromisoformat(row['upload_date']) if row['upload_date'] else None
      if published is None or published<date.today()-timedelta(days=context.theme.policy.maximum_age_days):continue
      video=VideoCandidate(row['creator'],row['url'],row['title'],published,row['duration_seconds'],row['youtube_id'])
      if _rejection_reason(video,row['youtube_id'],association,state,profile.profile_id) is None:
       candidates.append(SourceCandidate(origin,association,video,row['youtube_id']))
    if not candidates:raise RuntimeError('No eligible cached source in existing authorized catalog')
    selected=min(candidates,key=_candidate_sort_key)
    print(json.dumps(dict(channel_id=key,stage='DOWNLOADING_VALIDATED_CACHED_CANDIDATE',video_id=selected.external_video_id)),flush=True)
    ingest(selected,profile,state,workspace=workspace,access=access,ffprobe_path=settings.ffprobe_path,ffmpeg_path=settings.ffmpeg_path)
    source=selected.external_video_id
    state.assign_source_to_channel(source,key)
   row=state.connection.execute('SELECT status,local_path,checksum FROM videos WHERE youtube_id=?',(source,)).fetchone()
   path=Path(row['local_path'])
   with path.open('rb') as stream:digest=hashlib.file_digest(stream,'sha256').hexdigest()
   assert digest==row['checksum']
   results.append(dict(channel_id=key,source_id=source,status=row['status'],checksum_verified=True))
  except Exception as error:
   results.append(dict(channel_id=key,status='FAILED',error=type(error).__name__,detail=str(error)[:350]))
  finally:state.release_orchestrator_lease(key,owner)
  (report/'results.json').write_text(json.dumps(results,indent=2));print(json.dumps(results[-1]),flush=True)
(report/'reload.json').write_text(json.dumps(dict(status='main_service_kept_running',reason='Session configured for next service load; cached sources recover current channels without interrupting active transcription')))
