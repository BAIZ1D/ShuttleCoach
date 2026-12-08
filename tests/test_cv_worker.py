"""Wave-0 synthetic-video OpenCV test suite for low-angle behind-baseline CV projection."""

from __future__ import annotations

import math
import threading
import uuid
from pathlib import Path

import cv2
import numpy as np

from src.api.cv_worker import extract_timeline_from_file, process_video_session
from src.api.schemas import VideoTimelineEvent


def _write_synthetic_rally_mp4(
    path: Path,
    width: int,
    height: int,
    fps: float = 15.0,
    duration_s: float = 6.0,
    add_sideline_spectator: bool = True,
    multi_peak: bool = False,
) -> None:
    """Synthesize a behind-baseline badminton clip on a wooden/gray floor (no green mat)."""
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(path), fourcc, fps, (width, height))
    assert writer.isOpened(), f"Failed to open cv2.VideoWriter for {path}"

    total_frames = int(round(fps * duration_s))
    is_landscape = (float(width) / float(max(height, 1))) >= 1.1

    # Wooden/concrete gray court floor proving zero dependency on green-mat detection (D-10)
    base_frame = np.full((height, width, 3), (185, 195, 205), dtype=np.uint8)
    # Draw subtle wooden floor planks
    for row in range(0, height, max(12, height // 24)):
        cv2.line(base_frame, (0, row), (width - 1, row), (175, 185, 195), 1)

    try:
        for idx in range(total_frames):
            frame = base_frame.copy()
            # Keep first 2 frames static so running background model initializes cleanly
            if idx < 2:
                writer.write(frame)
                continue

            t = float(idx - 2) / float(max(total_frames - 3, 1))
            # Sweep smoothly through front -> mid -> back -> front court depth
            phase = t * 2.0 * math.pi * (3.5 if multi_peak else 1.5)
            near_depth_frac = 0.5 + 0.5 * math.sin(phase - math.pi / 2.0)  # 0 (front) -> 1 (back)
            far_depth_frac = 0.5 + 0.5 * math.cos(phase)  # 0 (far-back) -> 1 (far-front)

            if is_landscape:
                near_foot_y = int(round((0.57 + 0.34 * near_depth_frac) * height))
                far_foot_y = int(round((0.36 + 0.13 * far_depth_frac) * height))
                near_cx = int(round((0.46 + 0.08 * math.sin(phase * 1.3)) * width))
                far_cx = int(round((0.50 + 0.06 * math.cos(phase * 1.1)) * width))
            else:
                near_foot_y = int(round((0.60 + 0.30 * near_depth_frac) * height))
                far_foot_y = int(round((0.40 + 0.12 * far_depth_frac) * height))
                near_cx = int(round((0.45 + 0.10 * math.sin(phase * 1.3)) * width))
                far_cx = int(round((0.50 + 0.08 * math.cos(phase * 1.1)) * width))

            # Draw tall dark near-player silhouette anchored at near_foot_y
            near_w = max(14, int(round(width * 0.075)))
            near_h = max(36, int(round(height * 0.22)))
            if multi_peak and (idx % 6 == 0):
                # Periodic lunge/swing burst to create distinct motion-energy peaks
                near_cx += int(round(width * 0.06))
                near_w = int(round(near_w * 1.35))
            cv2.rectangle(
                frame,
                (max(0, near_cx - near_w // 2), max(0, near_foot_y - near_h)),
                (min(width - 1, near_cx + near_w // 2), min(height - 1, near_foot_y)),
                (28, 32, 42),
                -1,
            )

            # Draw smaller dark far-opponent silhouette anchored at far_foot_y
            far_w = max(10, int(round(width * 0.045)))
            far_h = max(24, int(round(height * 0.12)))
            cv2.rectangle(
                frame,
                (max(0, far_cx - far_w // 2), max(0, far_foot_y - far_h)),
                (min(width - 1, far_cx + far_w // 2), min(height - 1, far_foot_y)),
                (38, 42, 52),
                -1,
            )

            # Optional bright moving sideline spectator outside the right ROI margin
            if add_sideline_spectator and is_landscape:
                spec_y = int(round((0.30 + 0.45 * (0.5 + 0.5 * math.sin(phase * 2.5))) * height))
                cv2.rectangle(
                    frame,
                    (int(round(0.955 * width)), max(0, spec_y - 40)),
                    (width - 1, min(height - 1, spec_y + 40)),
                    (250, 250, 250),
                    -1,
                )

            writer.write(frame)
    finally:
        writer.release()


def test_low_angle_landscape_full_depth_and_sideline_suppression(tmp_path: Path) -> None:
    """16:9 low-angle clip projects near/far players across full court depth and masks sidelines."""
    clip_path = tmp_path / "landscape_low_angle.mp4"
    _write_synthetic_rally_mp4(
        clip_path,
        width=640,
        height=360,
        fps=15.0,
        duration_s=6.0,
        add_sideline_spectator=True,
    )

    events = extract_timeline_from_file(str(clip_path), camera_angle="court_level")
    assert len(events) >= 3
    assert all(isinstance(ev, VideoTimelineEvent) for ev in events)

    near_ys = [ev.player_y_m for ev in events]
    far_ys = [ev.opponent_y_m for ev in events]
    near_xs = [ev.player_x_m for ev in events]

    assert min(near_ys) <= 9.0, f"Near player never reached front court: {near_ys}"
    assert max(near_ys) >= 10.8, f"Near player never reached back court: {near_ys}"
    assert (max(near_ys) - min(near_ys)) >= 2.0, f"Near depth collapsed: {near_ys}"
    assert (max(far_ys) - min(far_ys)) >= 1.5, f"Far depth collapsed: {far_ys}"

    # Sideline spectator at x > 0.95w must be masked out (player_x_m stays near center court)
    avg_near_x = sum(near_xs) / len(near_xs)
    assert 1.2 <= avg_near_x <= 4.1, f"Sideline spectator pulled player_x_m off center: {near_xs}"


def test_low_angle_portrait_full_depth(tmp_path: Path) -> None:
    """9:16 portrait low-angle clip projects players inside BWF bounds with full front-to-back spread."""
    clip_path = tmp_path / "portrait_low_angle.mp4"
    _write_synthetic_rally_mp4(
        clip_path,
        width=360,
        height=640,
        fps=15.0,
        duration_s=6.0,
        add_sideline_spectator=False,
    )

    events = extract_timeline_from_file(str(clip_path), camera_angle="court_level")
    assert len(events) >= 3
    near_ys = [ev.player_y_m for ev in events]
    assert (max(near_ys) - min(near_ys)) >= 2.0, f"Portrait depth spread too narrow: {near_ys}"
    for ev in events:
        assert 0.0 <= ev.player_x_m <= 5.18
        assert 6.7 <= ev.player_y_m <= 13.4
        assert 0.0 <= ev.opponent_x_m <= 5.18
        assert 0.0 <= ev.opponent_y_m <= 6.7
        assert 1 <= ev.incoming_landing_zone <= 9
        assert 0 <= ev.incoming_core_type_code <= 10


def test_camera_angle_and_explicit_calibration(tmp_path: Path) -> None:
    """court_level, high_angle, and explicit 4-point calibration all return canonical events."""
    clip_path = tmp_path / "calibrated_clip.mp4"
    _write_synthetic_rally_mp4(
        clip_path,
        width=640,
        height=360,
        fps=15.0,
        duration_s=5.0,
        add_sideline_spectator=False,
    )

    events_court = extract_timeline_from_file(str(clip_path), camera_angle="court_level")
    events_high = extract_timeline_from_file(str(clip_path), camera_angle="high_angle")
    explicit_corners = [(230.0, 122.0), (410.0, 122.0), (550.0, 338.0), (90.0, 338.0)]
    events_cal = extract_timeline_from_file(
        str(clip_path),
        calibration_points=explicit_corners,
        camera_angle="court_level",
    )

    for bundle in (events_court, events_high, events_cal):
        assert len(bundle) >= 3
        assert bundle[0].incoming_core_type_code == 10
        assert bundle[0].ball_round == 1
        for ev in bundle:
            assert 0 <= ev.incoming_core_type_code <= 10
            assert 1 <= ev.incoming_landing_zone <= 9


def test_shot_cap_and_corrupt_file_fallback_cleanup(tmp_path: Path) -> None:
    """Long multi-peak clip caps at <= 15 shots; corrupt clip degrades cleanly and unlinks temp files."""
    long_clip = tmp_path / "long_rally.mp4"
    _write_synthetic_rally_mp4(
        long_clip,
        width=640,
        height=360,
        fps=15.0,
        duration_s=14.0,
        add_sideline_spectator=True,
        multi_peak=True,
    )
    events = extract_timeline_from_file(str(long_clip), camera_angle="court_level")
    assert 6 <= len(events) <= 15, f"Expected 6..15 shots, got {len(events)}"

    staging_dir = tmp_path / "corrupt_stage"
    staging_dir.mkdir()
    corrupt_path = staging_dir / "assembled.mp4"
    corrupt_path.write_bytes(b"not-a-valid-mp4-stream" * 2048)

    sid = str(uuid.uuid4())
    store = {
        sid: {
            "status": "processing",
            "progress_pct": 60,
            "events": [],
            "error": None,
        }
    }
    lock = threading.Lock()
    process_video_session(
        sid,
        str(corrupt_path),
        str(staging_dir),
        store,
        lock,
        calibration_points=None,
        camera_angle="high_angle",
    )

    assert store[sid]["status"] == "completed"
    assert store[sid]["progress_pct"] == 100
    fallback_events = store[sid]["events"]
    assert 3 <= len(fallback_events) <= 6
    assert fallback_events[0].incoming_core_type_code == 10
    assert all(0 <= ev.incoming_core_type_code <= 10 for ev in fallback_events)
    assert not corrupt_path.exists()
    assert not staging_dir.exists()
