import ipaddress
import os
from typing import Any
from urllib.parse import urlparse

import httpx


class MoodleConfigError(RuntimeError):
    """Raised when Moodle URL or credentials are invalid or missing."""


def validate_moodle_base_url(raw_url: str) -> str:
    parsed = urlparse(raw_url.strip())
    if parsed.scheme not in {"https", "http"} or not parsed.hostname:
        raise MoodleConfigError("MOODLE_BASE_URL must be a valid http(s) URL.")

    hostname = parsed.hostname.lower()
    if hostname in {"localhost", "metadata.google.internal"}:
        raise MoodleConfigError("Refusing unsafe Moodle host target.")

    try:
        ip = ipaddress.ip_address(hostname)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            raise MoodleConfigError("Refusing private or link-local Moodle IP target.")
    except ValueError:
        # Hostname is a DNS domain, which is expected
        pass

    return raw_url.rstrip("/")


class MoodleClient:
    """Async Moodle Web Services client using POST form params so tokens stay out of URLs/logs."""

    def __init__(
        self,
        base_url: str | None = None,
        token: str | None = None,
        timeout_seconds: float = 20.0,
    ) -> None:
        raw_url = (base_url or os.getenv("MOODLE_BASE_URL", "")).strip()
        raw_token = (token or os.getenv("MOODLE_TOKEN", "")).strip()

        if not raw_url or not raw_token:
            raise MoodleConfigError("MOODLE_BASE_URL and MOODLE_TOKEN must be configured.")

        self.base_url = validate_moodle_base_url(raw_url)
        self._token = raw_token
        self.endpoint = f"{self.base_url}/webservice/rest/server.php"
        self.timeout = timeout_seconds

    async def call_ws(
        self, wsfunction: str, params: dict[str, Any] | None = None
    ) -> Any:
        payload: dict[str, Any] = {
            "wstoken": self._token,
            "wsfunction": wsfunction,
            "moodlewsrestformat": "json",
        }
        if params:
            payload.update(params)

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.post(self.endpoint, data=payload)
            response.raise_for_status()
            data = response.json()

        if isinstance(data, dict) and data.get("exception"):
            raise RuntimeError(
                f"Moodle WS error ({data.get('errorcode', 'unknown')}): {data.get('message', '')}"
            )
        return data

    async def get_user_courses(self, user_id: int) -> list[dict[str, Any]]:
        data = await self.call_ws(
            "core_enrol_get_users_courses", {"userid": user_id}
        )
        return data if isinstance(data, list) else []

    async def get_attendance_instances(
        self, course_ids: list[int]
    ) -> list[dict[str, Any]]:
        if not course_ids:
            return []
        params = {f"courseids[{idx}]": cid for idx, cid in enumerate(course_ids)}
        data = await self.call_ws(
            "mod_attendance_get_courses_with_today_sessions", params
        )
        return data if isinstance(data, list) else []

    async def get_attendance_sessions(
        self, attendance_id: int
    ) -> list[dict[str, Any]]:
        data = await self.call_ws(
            "mod_attendance_get_sessions", {"attendanceid": attendance_id}
        )
        return data if isinstance(data, list) else []
