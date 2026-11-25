"""Fresh-config publisher for 3D jobs; reuse the central scheduler and OAuth.

Legacy scheduler channel pauses deliberately isolate these channels. For this
route, posting_policy.enabled is the per-channel switch; global pause still wins.
"""

import json
from datetime import UTC, datetime
from pathlib import Path

from autoshorts.automation_store import AutomationStore
from autoshorts.credential_store import FilesystemCredentialStore
from autoshorts.scheduler import SchedulerService
from autoshorts.scheduler_cli import YouTubeSchedulerExecutor
from autoshorts.state_store import StateStore
from autoshorts.youtube_publishing import YouTubePublicationService


def targets(config):
    return {
        c.channel_id
        for t in config.themes
        for c in t.channels
        if c.enabled
        and c.posting_policy.enabled
        and "original-3d" in c.production_profile.recipes
        and c.production_profile.review_policy == "automatic_after_validation"
    }


class OriginalState(StateStore):
    def scheduler_jobs(self):
        superseded = set()
        if self.connection.execute(
            "SELECT 1 FROM sqlite_master WHERE name='production_supersessions'"
        ).fetchone():
            superseded = {
                r[0]
                for r in self.connection.execute(
                    "SELECT old_publication_id FROM production_supersessions"
                )
            }
        result = []
        for job in super().scheduler_jobs():
            if (
                job.publishing_channel_id not in self.original_targets
                or job.publication_id in superseded
            ):
                continue
            publication = self.publication(job.publication_id)
            if publication is None:
                continue
            try:
                manifest = json.loads(
                    (Path(publication.video_path).parent / "manifest.json").read_text()
                )
            except (OSError, ValueError):
                continue
            if (
                manifest.get("pipeline") == "maquina-preguica-3d"
                and manifest.get("channel_id") == job.publishing_channel_id
                and manifest.get("checksums", {}).get("video")
                == publication.video_checksum
            ):
                result.append(job)
        return tuple(result)

    def scheduler_channel_paused(self, channel_id):
        # Only this explicitly owned route bypasses the legacy dispatcher pause.
        return channel_id not in self.original_targets


def main():
    config = AutomationStore(
        Path("/srv/autoshorts/config/automation.local.json")
    ).load()
    with OriginalState(Path("/srv/autoshorts/data/autoshorts.db")) as state:
        state.original_targets = targets(config)
        service = YouTubePublicationService(config, state, FilesystemCredentialStore())
        scheduler = SchedulerService(config, state, YouTubeSchedulerExecutor(service))
        # Never recover another dispatcher's running/uncertain uploads here.
        result = scheduler.run_once(datetime.now(UTC))
        print(json.dumps([dict(job=j.job_id, state=j.state) for j in result]))


if __name__ == "__main__":
    main()
