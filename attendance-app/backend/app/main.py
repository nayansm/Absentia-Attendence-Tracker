import hmac
import math
import os
import re
import uuid
from typing import Literal, Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from attendance_sync.sync_service import run_attendance_sync
from .database import Base, engine, get_db
from .models import AttendanceEntry, Course, SyncLog

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SIBM Nagpur MBA Semester 2 Attendance API",
    version="1.0.0",
    description="Course-wise attendance, 75%/90% eligibility math, and Moodle sync service.",
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type", "Authorization"],
)

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class CourseUpdatePayload(BaseModel):
    code: Optional[str] = Field(default=None, min_length=1, max_length=32)
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    instructor: Optional[str] = Field(default=None, min_length=1, max_length=255)
    planned_sessions: Optional[int] = Field(default=None, ge=1, le=200)
    selected: Optional[bool] = None


class AttendanceCreatePayload(BaseModel):
    course_id: str = Field(..., min_length=1, max_length=64)
    date: str
    status: Literal["Present", "Absent"]
    notes: str = Field(default="", max_length=500)

    @field_validator("date")
    @classmethod
    def validate_date(cls, v: str) -> str:
        if not DATE_RE.match(v):
            raise ValueError("date must be formatted as YYYY-MM-DD")
        return v


class AttendanceUpdatePayload(BaseModel):
    date: Optional[str] = None
    status: Optional[Literal["Present", "Absent"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)

    @field_validator("date")
    @classmethod
    def validate_date(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not DATE_RE.match(v):
            raise ValueError("date must be formatted as YYYY-MM-DD")
        return v


def compute_course_metrics(course: Course, entries: list[AttendanceEntry]) -> dict:
    present = sum(1 for e in entries if e.status == "Present")
    absent = sum(1 for e in entries if e.status == "Absent")
    conducted = present + absent
    required = course.required_percentage
    threshold = required / 100.0
    remaining_planned = max(0, course.planned_sessions - conducted)

    if conducted == 0:
        return {
            "course_id": course.id,
            "code": course.code,
            "title": course.title,
            "category": course.category,
            "instructor": course.instructor,
            "required_percentage": required,
            "planned_sessions": course.planned_sessions,
            "remaining_planned": remaining_planned,
            "conducted": 0,
            "present": 0,
            "absent": 0,
            "percentage": None,
            "eligible": None,
            "safe_to_miss": None,
            "recovery_classes_needed": 0,
        }

    pct = (present / conducted) * 100.0
    eligible = pct >= required
    if eligible:
        safe_to_miss = max(0, math.floor((present / threshold) - conducted + 1e-9))
        recovery_needed = 0
    else:
        safe_to_miss = 0
        recovery_needed = max(
            1,
            math.ceil(((threshold * conducted) - present) / (1.0 - threshold) - 1e-9),
        )

    return {
        "course_id": course.id,
        "code": course.code,
        "title": course.title,
        "category": course.category,
        "instructor": course.instructor,
        "required_percentage": required,
        "planned_sessions": course.planned_sessions,
        "remaining_planned": remaining_planned,
        "conducted": conducted,
        "present": present,
        "absent": absent,
        "percentage": round(pct, 2),
        "eligible": eligible,
        "safe_to_miss": safe_to_miss,
        "recovery_classes_needed": recovery_needed,
    }


def verify_sync_authorization(authorization: Optional[str] = Header(default=None)) -> None:
    configured_key = os.getenv("SYNC_API_KEY", "").strip()
    if not configured_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="SYNC_API_KEY is not configured on the server.",
        )
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Bearer authorization token.",
        )
    supplied = authorization.removeprefix("Bearer ").strip()
    if not hmac.compare_digest(supplied, configured_key):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid sync authorization token.",
        )


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/api/courses")
def list_courses(selected_only: bool = True, db: Session = Depends(get_db)):
    query = db.query(Course)
    if selected_only:
        query = query.filter(Course.selected.is_(True))
    return query.order_by(Course.category, Course.title).all()


@app.put("/api/courses/{course_id}")
def update_course(
    course_id: str, payload: CourseUpdatePayload, db: Session = Depends(get_db)
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    if payload.code is not None:
        course.code = payload.code.strip()
    if payload.title is not None:
        course.title = payload.title.strip()
    if payload.instructor is not None:
        course.instructor = payload.instructor.strip()
    if payload.planned_sessions is not None:
        course.planned_sessions = payload.planned_sessions
    if payload.selected is not None:
        course.selected = payload.selected

    db.commit()
    db.refresh(course)
    return course


@app.get("/api/attendance")
def list_attendance(
    course_id: Optional[str] = Query(default=None),
    status_filter: Optional[Literal["Present", "Absent"]] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(AttendanceEntry)
    if course_id:
        query = query.filter(AttendanceEntry.course_id == course_id)
    if status_filter:
        query = query.filter(AttendanceEntry.status == status_filter)
    return query.order_by(AttendanceEntry.date.desc(), AttendanceEntry.created_at.desc()).all()


@app.post("/api/attendance", status_code=status.HTTP_201_CREATED)
def create_attendance_entry(
    payload: AttendanceCreatePayload, db: Session = Depends(get_db)
):
    course = db.query(Course).filter(Course.id == payload.course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    entry = AttendanceEntry(
        id=f"att-{uuid.uuid4().hex[:12]}",
        course_id=payload.course_id,
        date=payload.date,
        status=payload.status,
        notes=payload.notes.strip(),
        source="manual",
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@app.put("/api/attendance/{record_id}")
def update_attendance_entry(
    record_id: str, payload: AttendanceUpdatePayload, db: Session = Depends(get_db)
):
    entry = db.query(AttendanceEntry).filter(AttendanceEntry.id == record_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    if payload.date is not None:
        entry.date = payload.date
    if payload.status is not None:
        entry.status = payload.status
    if payload.notes is not None:
        entry.notes = payload.notes.strip()

    db.commit()
    db.refresh(entry)
    return entry


@app.delete("/api/attendance/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_attendance_entry(record_id: str, db: Session = Depends(get_db)):
    entry = db.query(AttendanceEntry).filter(AttendanceEntry.id == record_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    db.delete(entry)
    db.commit()


@app.get("/api/summary")
def attendance_summary(db: Session = Depends(get_db)):
    courses = db.query(Course).filter(Course.selected.is_(True)).all()
    entries = db.query(AttendanceEntry).all()

    by_course: dict[str, list[AttendanceEntry]] = {}
    for entry in entries:
        by_course.setdefault(entry.course_id, []).append(entry)

    course_summaries = [compute_course_metrics(c, by_course.get(c.id, [])) for c in courses]
    total_conducted = sum(item["conducted"] for item in course_summaries)
    total_present = sum(item["present"] for item in course_summaries)
    total_absent = sum(item["absent"] for item in course_summaries)
    overall_pct = (
        round((total_present / total_conducted) * 100.0, 2) if total_conducted > 0 else None
    )

    return {
        "total_selected_courses": len(courses),
        "total_conducted": total_conducted,
        "total_present": total_present,
        "total_absent": total_absent,
        "overall_percentage": overall_pct,
        "courses_above_required": sum(1 for item in course_summaries if item["eligible"] is True),
        "courses_below_required": sum(1 for item in course_summaries if item["eligible"] is False),
        "courses": course_summaries,
    }


@app.post("/api/sync/trigger", dependencies=[Depends(verify_sync_authorization)])
async def trigger_moodle_sync():
    result = await run_attendance_sync()
    return result


@app.get("/api/sync/logs")
def get_sync_logs(limit: int = Query(default=20, ge=1, le=100), db: Session = Depends(get_db)):
    return db.query(SyncLog).order_by(SyncLog.started_at.desc()).limit(limit).all()
