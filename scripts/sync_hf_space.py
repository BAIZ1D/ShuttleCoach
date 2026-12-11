"""Stage and upload the slim ShuttleCoach SEA Tier-2 API bundle to Hugging Face Spaces.

Supports both automated GitHub Actions sync and local manual fallback pushes
to ``BA1Z1D/shuttlecoach-api`` without leaking secrets, planning files, or
heavyweight ML training dependencies.
"""

from __future__ import annotations

import argparse
import os
import shutil
import sys
import tempfile
from pathlib import Path

DEFAULT_SPACE_REPO = "BA1Z1D/shuttlecoach-api"
REPO_ROOT = Path(__file__).resolve().parents[1]

STATIC_FILE_MAP: tuple[tuple[Path, Path], ...] = (
    (Path("deploy/hf_space/README.md"), Path("README.md")),
    (Path("deploy/hf_space/app.py"), Path("app.py")),
    (Path("deploy/hf_space/requirements.txt"), Path("requirements.txt")),
    (Path("src/__init__.py"), Path("src/__init__.py")),
    (Path("models/onnx/manifest.json"), Path("models/onnx/manifest.json")),
)

REQUIRED_STAGED_PATHS: tuple[str, ...] = (
    "README.md",
    "app.py",
    "requirements.txt",
    "src/api/main.py",
    "models/onnx/manifest.json",
)


def _ignore_artifacts(_directory: str, names: list[str]) -> set[str]:
    """Exclude bytecode caches and macOS metadata files from staged trees."""
    ignored: set[str] = set()
    for name in names:
        if name in {"__pycache__", ".DS_Store"} or name.endswith((".pyc", ".pyo")):
            ignored.add(name)
    return ignored


def stage_space_bundle(target_dir: Path) -> list[str]:
    """Copy the explicit allowlist of Space runtime files into ``target_dir``.

    Raises ``FileNotFoundError`` if any required source path is missing.
    Returns the sorted list of staged relative POSIX file paths.
    """
    src_api_dir = REPO_ROOT / "src" / "api"
    missing_sources: list[str] = []

    for rel_src, _ in STATIC_FILE_MAP:
        src_path = REPO_ROOT / rel_src
        if not src_path.is_file():
            missing_sources.append(rel_src.as_posix())

    if not src_api_dir.is_dir():
        missing_sources.append("src/api")

    if missing_sources:
        raise FileNotFoundError(
            f"Missing required HF Space source paths: {', '.join(missing_sources)}"
        )

    target_dir.mkdir(parents=True, exist_ok=True)

    for rel_src, rel_dst in STATIC_FILE_MAP:
        dst_path = target_dir / rel_dst
        dst_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(REPO_ROOT / rel_src, dst_path)

    dst_api_dir = target_dir / "src" / "api"
    if dst_api_dir.exists():
        shutil.rmtree(dst_api_dir)
    shutil.copytree(src_api_dir, dst_api_dir, ignore=_ignore_artifacts)

    staged_files = sorted(
        path.relative_to(target_dir).as_posix()
        for path in target_dir.rglob("*")
        if path.is_file()
    )
    return staged_files


def _assert_required_staged(staged_files: list[str]) -> None:
    """Verify all mandatory Space entrypoint and manifest files are present."""
    staged_set = set(staged_files)
    missing = [req for req in REQUIRED_STAGED_PATHS if req not in staged_set]
    if missing:
        raise RuntimeError(f"Staged bundle missing required files: {', '.join(missing)}")


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    """Parse command-line options for Space staging and upload."""
    parser = argparse.ArgumentParser(
        description="Stage and sync the ShuttleCoach SEA Tier-2 API bundle to Hugging Face Spaces."
    )
    parser.add_argument(
        "--repo-id",
        default=os.getenv("HF_SPACE_REPO", DEFAULT_SPACE_REPO),
        help=f"Target Hugging Face Space repo ID (default: {DEFAULT_SPACE_REPO}).",
    )
    parser.add_argument(
        "--stage-only",
        action="store_true",
        help="Stage the bundle locally and verify its manifest without uploading.",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=None,
        help="Optional directory to write staged files into when using --stage-only.",
    )
    parser.add_argument(
        "--commit-message",
        default="Sync ShuttleCoach SEA Tier-2 API bundle",
        help="Commit message used when uploading to the Hugging Face Space.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    """Entrypoint for staging and optionally uploading the HF Space bundle."""
    args = parse_args(argv)

    if args.stage_only:
        if args.output_dir is not None:
            staging_dir = args.output_dir.resolve()
            if staging_dir.exists():
                shutil.rmtree(staging_dir)
            staged = stage_space_bundle(staging_dir)
            _assert_required_staged(staged)
            print(f"Staged {len(staged)} files for {args.repo_id} into {staging_dir}:")
            for rel_path in staged:
                print(f"  - {rel_path}")
            return 0

        with tempfile.TemporaryDirectory(prefix="shuttlecoach_hf_stage_") as tmp_dir:
            staged = stage_space_bundle(Path(tmp_dir))
            _assert_required_staged(staged)
            print(f"Staged {len(staged)} files for {args.repo_id} (dry-run verified):")
            for rel_path in staged:
                print(f"  - {rel_path}")
        return 0

    token = os.getenv("HF_TOKEN", "").strip()
    if not token:
        print(
            "Error: HF_TOKEN environment variable is required to upload to Hugging Face Spaces.\n"
            "Export a write-scoped Hugging Face token first:\n"
            "  export HF_TOKEN=hf_...\n"
            "Or run with --stage-only to verify the staged bundle without uploading.",
            file=sys.stderr,
        )
        return 1

    from huggingface_hub import HfApi  # Lazy import so --stage-only needs no network/hub dep

    with tempfile.TemporaryDirectory(prefix="shuttlecoach_hf_upload_") as tmp_dir:
        staging_dir = Path(tmp_dir)
        staged = stage_space_bundle(staging_dir)
        _assert_required_staged(staged)
        print(f"Uploading {len(staged)} staged files to Hugging Face Space '{args.repo_id}'...")
        api = HfApi(token=token)
        api.upload_folder(
            folder_path=str(staging_dir),
            repo_id=args.repo_id,
            repo_type="space",
            commit_message=args.commit_message,
            delete_patterns=["**"],
        )
        print(f"Successfully synced {len(staged)} files to https://huggingface.co/spaces/{args.repo_id}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
