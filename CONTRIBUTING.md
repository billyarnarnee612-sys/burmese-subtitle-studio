# Contributing

This editor is an early-stage, MIT-licensed project for Myanmar subtitle workflows. Small, clear improvements are welcome.

- Open a local copy and reproduce the issue with sample captions when possible.
- Include browser, device, and a short UTF-8 example of incorrect behavior. Avoid sharing private videos, personal data, or content you are not authorized to share.
- For Burmese rendering, please distinguish a display issue from encoding (Unicode versus Zawgyi), and supply the expected spelling.
- Keep the editor offline-first. Do not introduce tracking, paid services, or dependencies on remote translation or storage without discussion.
- Run `node --test tests/*.test.js` before offering a change. Rebuild with `python3 build.py`, and check both HTML entry points in your browser.
- For manual testing, try importing sample/demo.srt, editing text and timestamps, loading a short local video, exporting SRT/JSON, reopening the JSON, and using a narrow mobile viewport.

No downloads, users or repository contributions are claimed until the project has actually been released and measured.
