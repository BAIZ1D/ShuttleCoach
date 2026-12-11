"""Hugging Face Spaces entrypoint mounting ShuttleCoach SEA FastAPI + minimal Gradio status page."""

import os

import gradio as gr
import uvicorn
from fastapi import HTTPException

from src.api.main import app as fastapi_app
from src.api.routes.model import load_onnx_manifest

try:
    import spaces

    @spaces.GPU(duration=1)
    def _zerogpu_health_probe() -> str:
        """Top-level ZeroGPU hook so the Space boots cleanly on ZeroGPU hardware."""
        return "ok"
except ImportError:
    pass

PWA_URL = "https://baiz1d.github.io/ShuttleCoach/"


def _render_status_markdown() -> str:
    """Render minimal live service status and quick links for fast cold-start."""
    try:
        manifest = load_onnx_manifest()
        status_line = f"**Status:** Online · **Model Version:** `{manifest.model_version}`"
    except HTTPException:
        status_line = "**Status:** Degraded · **Model Version:** Unavailable"

    return "\n".join(
        [
            "# 🏸 ShuttleCoach SEA — Tier-2 API",
            "",
            status_line,
            "",
            "Lightweight FastAPI + OpenCV backend powering model manifest sync, anonymous telemetry, and video clip analysis.",
            "",
            f"- **Live Coaching PWA:** [{PWA_URL}]({PWA_URL})",
            "- **Interactive API Docs (Swagger):** [`/docs`](/docs)",
            "- **Service Health JSON:** [`/api/v1/health`](/api/v1/health)",
        ]
    )


with gr.Blocks(title="ShuttleCoach SEA API") as demo:
    status_md = gr.Markdown(value=_render_status_markdown)
    demo.load(fn=_render_status_markdown, outputs=status_md)

app = gr.mount_gradio_app(fastapi_app, demo, path="/")


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("GRADIO_SERVER_PORT", "7860")))
