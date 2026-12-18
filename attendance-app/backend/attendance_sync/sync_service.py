import asyncio
import logging
import os
import uuid
from datetime import datetime, timezone
from logging.handlers import RotatingFileHandler
from pathlib import Path

from dotenv import load_dotenv

from app.database import Base, SessionLocal, engine
from app.models import AttendanceEntry, Course, SyncLog
from .moodle_client import MoodleClient, MoodleConfigError

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

LOG_DIR = BASE_DIR / "logs"
LOG_DIR.mkdir(parents=True, exist_ok=True)
LOG_FILE = LOG_DIR / "sync.log"


def configure_logger() -> logging.Logger:
    logger = logging.getLogger("attendance_sync")
    if logger.handlers:
        return logger

    level_name = os.getenv("LOG_LEVEL", "INFO").upper()
    logger.setLevel(getattr(logging, level_name, logging.INFO))

    formatter = logging.Formatter(
        "%(asctime)s [%(levelname)s] %(name)s: %(message)s"
    )

    file_handler = RotatingFileHandler(
        LOG_FILE, maxBytes=2_000_000, backupCount=5, encoding="utf-8"
    )
    file_handler.setFormatter(formatter)
    logger.addHandler(file_handler)

    stream_handler = logging.StreamHandler()
    stream_handler.setFormatter(formatter)
    logger.addHandler(stream_handler)

    return logger


logger = configure_logger()


def normalize_moodle_status(acronym: str) -> str | None:
    """Map Moodle attendance status acronyms (P/L/A/E) strictly to Present or Absent without artificial buffers."""
    clean = (acronym or "").strip().upper()
    if clean in {"P", "PRESENT", "L", "LATE"}:
        return "Present"
    if clean in {"A", "ABSENT", "E", "EXCUSED"}:
        return "Absent"
    return None


async def run_attendance_sync() -> dict:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    started_at = datetime.now(timezone.utc)
    sync_log = SyncLog(started_at=started_at, status="running", message="")
    db.add(sync_log)
    db.commit()
    db.refresh(sync_log)

    courses_synced = 0
    records_added = 0

    try:
        user_id_raw = os.getenv("MOODLE_USER_ID", "").strip()
        if not user_id_raw.isdigit():
            raise MoodleConfigError(
                "MOODLE_USER_ID must be set to a numeric Moodle user ID."
            )

        client = MoodleClient()
        user_id = int(user_id_raw)
        moodle_courses = await client.get_user_courses(user_id)

        for mc in moodle_courses:
            moodle_cid = mc.get("id")
            if moodle_cid is None:
                continue

            course = (
                db.query(Course)
                .filter(Course.moodle_course_id == int(moodle_cid))
                .first()
            )
            if not course:
                title = (mc.get("fullname") or f"Course {moodle_cid}").strip()
                is_vac = "VAC" in title.upper()
                course = Course(
                    id=f"moodle-{moodle_cid}",
                    moodle_course_id=int(moodle_cid),
                    code=(mc.get("shortname") or "TBD")[:32],
                    title=title[:255],
                    category="VAC" if is_vac else "Regular",
                    instructor="TBA",
                    required_percentage=90 if is_vac else 75,
                    planned_sessions=8 if is_vac else 30,
                    selected=True,
                )
                db.add(course)
                db.flush()

            courses_synced += 1

        instances = await client.get_attendance_instances(
            [int(mc["id"]) for mc in moodle_courses if mc.get("id") is not None]
        )

        for inst in instances:
            attendance_id = inst.get("id")
            moodle_cid = inst.get("course")
            if attendance_id is None or moodle_cid is None:
                continue

            course = (
                db.query(Course)
                .filter(Course.moodle_course_id == int(moodle_cid))
                .first()
            )
            if not course:
                continue

            sessions = await client.get_attendance_sessions(int(attendance_id))
            for sess in sessions:
                sess_id = sess.get("id")
                sess_date_ts = sess.get("sessdate")
                statuses = sess.get("statuses") or []
                taken_log = sess.get("attendance_log") or {}
                status_id = taken_log.get("statusid")

                if sess_id is None or sess_date_ts is None or status_id is None:
                    continue

                matched_status = next(
                    (s for s in statuses if s.get("id") == status_id), None
                )
                normalized = normalize_moodle_status(
                    matched_status.get("acronym", "") if matched_status else ""
                )
                if not normalized:
                    continue

                existing = (
                    db.query(AttendanceEntry)
                    .filter(
                        AttendanceEntry.course_id == course.id,
                        AttendanceEntry.moodle_session_id == int(sess_id),
                    )
                    .first()
                )
                if existing:
                    continue

                iso_date = datetime.fromtimestamp(
                    int(sess_date_ts), tz=timezone.utc
                ).strftime("%Y-%m-%d")

                entry = AttendanceEntry(
                    id=f"sync-{uuid.uuid4().hex[:12]}",
                    course_id=course.id,
                    date=iso_date,
                    status=normalized,
                    notes=(sess.get("description") or "").strip()[:500],
                    source="moodle_sync",
                    moodle_session_id=int(sess_id),
                )
                db.add(entry)
                records_added += 1

        db.commit()
        sync_log.status = "success"
        sync_log.courses_synced = courses_synced
        sync_log.records_added = records_added
        sync_log.message = (
            f"Synced {courses_synced} courses and added {records_added} records."
        )
        sync_log.finished_at = datetime.now(timezone.utc)
        db.commit()
        logger.info(sync_log.message)

        return {
            "status": "success",
            "courses_synced": courses_synced,
            "records_added": records_added,
        }

    except MoodleConfigError as exc:
        sync_log.status = "skipped"
        sync_log.message = str(exc)
        sync_log.finished_at = datetime.now(timezone.utc)
        db.commit()
        logger.warning("Moodle sync skipped: %s", exc)
        return {"status": "skipped", "reason": str(exc)}

    except Exception as exc:
        db.rollback()
        sync_log.status = "error"
        sync_log.message = f"Sync failed: {exc}"
        sync_log.finished_at = datetime.now(timezone.utc)
        db.commit()
        logger.exception("Moodle sync failed")
        return {"status": "error", "reason": str(exc)}

    finally:
        db.close()


if __name__ == "__main__":
    asyncio.run(run_attendance_sync())
