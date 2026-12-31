# Burmese Subtitle Studio

**Version 0.1.0 — initial release**

A free, local-first subtitle editor designed for Myanmar creators. Create and time Unicode Burmese captions next to a video preview without uploading any files or needing a paid API.

## Getting started

1. Download and unzip the project. Open **index.html** in a modern desktop browser (Chrome, Edge, Firefox or Safari). No server, install or login is needed.
2. Choose a local video (MP4/WebM support depends on your browser), or press **Try sample** to explore captions without a video.
3. Import a UTF-8 SRT file or **Add caption**. Edit the text and start/end times in `HH:MM:SS,mmm`.
4. Play or scrub the video. Use **Set** next to Start or End to capture the current preview time and **Jump** to inspect a caption.
5. Resolve errors, review warnings and click **Export SRT**. Use **Save project** to save a JSON backup for later editing.

The same interface is available as **burmese-subtitle-studio.html**, a single-file offline build with the fonts embedded. On a Mac, download it and double-click it to open in your browser.

## Features

- Unicode Burmese text and browser-native Myanmar shaping using bundled Noto Sans Myanmar.
- Local video playback, portrait/landscape/square preview, and adjustable preview text color.
- Add, edit, delete, jump to, sort, and shift all captions.
- UTF-8 SRT import and export; timing and overlap checks.
- Local draft persistence and JSON project backup.
- No server, analytics, account, network calls, or paid dependencies.

## Limitations

This is a first-version manual subtitle editor, not automatic transcription or translation software. SRT export does not burn captions into a video or save preview colors, and caption position depends on the external video editor/player. Use a Unicode-aware video editor to render or upload the SRT. Autosave support depends on the browser's local-file storage settings: export a JSON backup. Video playback requires a codec your browser supports. The editor accepts plain SRT caption text; advanced SRT positioning and styling are not preserved. Non-Unicode (Zawgyi) text is not automatically converted; use a tested conversion utility first.

## Development

No build prerequisites are needed to edit the source. The automated Node tests verify SRT parsing, project validation, and the UI event contract; a real browser and different video codecs should also be checked before release. The main files are:

- `index.html` – UI structure.
- `styles.css` – responsive layout and bundled fonts.
- `core.js` – timestamp parsing, SRT serialization, validation and project data.
- `app.js` – local video, editing, backup and preview.
- `tests/core.test.js` – Node built-in test runner; run `node --test tests/*.test.js`.
- `build.py` – create the standalone HTML, using only Python's standard library.
- `sample/demo.srt` – original Burmese sample captions.

To regenerate the single-file build, run `python3 build.py`. Contributions for Myanmar text rendering, accessibility, timestamp validation and workflows are welcome; please include a small reproducible example and tests where appropriate.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for ways to help, including Unicode rendering reports and Burmese localization.

## License

Application code and sample captions: MIT (see LICENSE). Noto Sans Myanmar is redistributed under the SIL Open Font License 1.1 (see assets/OFL.txt). 

This is an initial project; no usage metrics or adoption are claimed.
