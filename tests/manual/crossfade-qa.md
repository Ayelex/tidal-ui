# Crossfade QA Checklist (Manual)

## Desktop (Chrome/Edge/Firefox)
- Enable crossfade (e.g., 6s) in settings; confirm normal sequential playback overlaps tracks smoothly.
- While a fade is active, click Next/Previous; confirm fade cancels immediately and the requested track starts cleanly.
- Spam-skip (Next 2-3 times within ~1s); confirm crossfade is suppressed for the next few seconds.
- Seek near the end of a track; confirm no immediate crossfade is triggered by the seek.
- Toggle mute during an active fade; confirm both decks mute/unmute together with no clicks.

## iOS Safari (iPhone/iPad)
- Enable crossfade and play a queue of 3+ tracks; confirm the incoming track starts at 0 volume and ramps up.
- Adjust volume slider during playback; confirm volume changes apply.
- Lock/unlock screen and resume playback; confirm crossfade still works after resuming.
- Trigger a manual skip during a fade; confirm the fade cancels and no overlap continues.

## Telemetry (Debug)
- With `tidal-debug-audio` enabled, verify logs for:
  - `crossfade-start`, `crossfade-cancel`, `crossfade-complete`
  - `audio-context-init` and `audio-context-resume` only when `audioCors=1` or `tidal-audio-cors` is enabled
