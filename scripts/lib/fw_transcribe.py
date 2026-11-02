"""Word-level transcription with faster-whisper (CPU, no cmake needed).

Usage: python fw_transcribe.py <audio> <model> <download_root> <language> [hotwords]
Prints a JSON array of {"text", "startMs", "endMs"} to stdout. Progress goes to stderr.
"""

import json
import sys

from faster_whisper import WhisperModel


def main() -> None:
    audio, model_name, download_root, language = sys.argv[1:5]
    hotwords = sys.argv[5] if len(sys.argv) > 5 and sys.argv[5] else None
    model = WhisperModel(model_name, device="cpu", compute_type="int8", download_root=download_root)
    segments, _info = model.transcribe(
        audio,
        language=language,
        word_timestamps=True,
        vad_filter=False,
        condition_on_previous_text=False,
        hotwords=hotwords,
    )
    words = []
    for segment in segments:
        for w in segment.words or []:
            words.append(
                {
                    "text": w.word,
                    "startMs": round(w.start * 1000),
                    "endMs": round(w.end * 1000),
                }
            )
        print(f"  {segment.end:6.1f}s", file=sys.stderr)
    json.dump(words, sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    main()
