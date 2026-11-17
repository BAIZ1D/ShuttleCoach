"""Bounded zero-PII anonymous telemetry ingestion routes."""

from collections import deque

from fastapi import APIRouter, status

from src.api.schemas import TelemetryBatchRequest, TelemetryBatchResponse

TELEMETRY_BUFFER: deque[dict] = deque(maxlen=500)

router = APIRouter(tags=["telemetry"])


def get_telemetry_buffer_count() -> int:
    """Return current number of anonymized telemetry events in the ring buffer."""
    return len(TELEMETRY_BUFFER)


@router.post(
    "/telemetry/batch",
    status_code=status.HTTP_202_ACCEPTED,
    response_model=TelemetryBatchResponse,
)
def ingest_telemetry_batch(payload: TelemetryBatchRequest) -> TelemetryBatchResponse:
    """Accept up to 50 anonymized rally scenario events into the bounded buffer."""
    for event in payload.events:
        TELEMETRY_BUFFER.append(event.model_dump())

    return TelemetryBatchResponse(
        status="accepted",
        accepted_count=len(payload.events),
        buffer_size=get_telemetry_buffer_count(),
    )
