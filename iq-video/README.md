# How IQ works: 60-second explainer

The finished video is [`../output/iq-video.mp4`](../output/iq-video.mp4) (1920x1080, 30 fps, 1800 frames, H.264 + AAC).
Facts and links are in [`../sources.md`](../sources.md). The script and timed storyboard are in [`STORYBOARD.md`](STORYBOARD.md).

## How it fits together

| Step | File | What it does |
|---|---|---|
| Script | `audio/script.py` | Narration, scene bounds, and how numbers are shown versus spoken |
| Voice | `audio/voiceover.py` | Kokoro text-to-speech, laid out to fit each scene. Writes `public/vo.wav` and per-word timings to `src/timeline.json` |
| Cues | `audio/cues.py` | Named moments taken from the word timings (`src/cues.json`). The visuals and the sound mix both read these, so they stay in sync |
| Sound | `audio/mix.py` | Synthesizes the music and effects, ducks the music under the voice, masters to -14 LUFS |
| Picture | `src/` | Remotion scenes, transitions (`src/Video.tsx`) and captions |
| Checks | `check.sh`, `audio/check_vo.py` | Length, frame count, loudness, frozen frames, and a Whisper transcript of the audio |

## Rebuild

```bash
npm ci
pip install -r requirements.txt
./build.sh        # reuses the existing voiceover
./check.sh
```

To change the narration, edit `audio/script.py` and run `MODELS=/path/to/models ./build.sh`. That folder needs:

- `kokoro-ts.onnx`: `onnx/model.onnx` from [onnx-community/Kokoro-82M-v1.0-ONNX-timestamped](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX-timestamped)
- `voices-v1.0.bin`: from the [kokoro-onnx `model-files-v1.0` release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0)

Set `CHROME` to a Chrome or headless-shell binary if Remotion can't download its own. `npm run studio` opens a live preview (picture only).
