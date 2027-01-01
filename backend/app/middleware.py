"""Production-grade middleware for RightsFinder API.

Provides:
- Request ID tracing (`X-Request-ID`)
- Latency telemetry (`X-Response-Time-Ms`)
- Hardened HTTP security headers
- Sliding-window rate limiting on compute/AI endpoints (`POST /api/analyze`, `POST /api/chat`)
"""

import time
import uuid
from collections import defaultdict, deque
from typing import Deque, Dict

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.config import MANDATORY_DISCLAIMER

# Paths subject to per-IP sliding-window rate limiting.
RATE_LIMITED_PATHS = {"/api/analyze", "/api/chat"}
RATE_LIMIT_MAX_REQUESTS = 30
RATE_LIMIT_WINDOW_SECONDS = 60


class SecurityAndTracingMiddleware(BaseHTTPMiddleware):
    """Adds security headers, request IDs, and response-time telemetry."""

    async def dispatch(self, request: Request, call_next):
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        start = time.perf_counter()

        response = await call_next(request)

        elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Response-Time-Ms"] = str(elapsed_ms)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(), camera=(), microphone=(self)"
        return response


class SlidingWindowRateLimiter(BaseHTTPMiddleware):
    """Simple in-memory per-IP sliding-window rate limiter for AI endpoints."""

    def __init__(self, app, max_requests: int = RATE_LIMIT_MAX_REQUESTS, window_seconds: int = RATE_LIMIT_WINDOW_SECONDS):
        super().__init__(app)
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)

    def _client_ip(self, request: Request) -> str:
        forwarded = request.headers.get("X-Forwarded-For", "").split(",")[0].strip()
        if forwarded:
            return forwarded
        return request.client.host if request.client else "unknown"

    async def dispatch(self, request: Request, call_next):
        if request.method == "POST" and request.url.path in RATE_LIMITED_PATHS:
            now = time.monotonic()
            ip = self._client_ip(request)
            bucket = self._hits[ip]

            # Evict expired timestamps
            cutoff = now - self.window_seconds
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= self.max_requests:
                retry_after = max(1, int(self.window_seconds - (now - bucket[0])))
                return JSONResponse(
                    status_code=429,
                    content={
                        "detail": "Rate limit exceeded. Please wait a moment before sending more requests.",
                        "retry_after_seconds": retry_after,
                        "disclaimer": MANDATORY_DISCLAIMER,
                    },
                    headers={
                        "Retry-After": str(retry_after),
                        "X-RateLimit-Limit": str(self.max_requests),
                        "X-RateLimit-Remaining": "0",
                    },
                )

            bucket.append(now)
            remaining = max(0, self.max_requests - len(bucket))
            response = await call_next(request)
            response.headers["X-RateLimit-Limit"] = str(self.max_requests)
            response.headers["X-RateLimit-Remaining"] = str(remaining)
            return response

        return await call_next(request)
