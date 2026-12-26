# Changelog

## 1.0 - Repository edition

- Combined the four Connected Suite applications and Campaign Tracker Autosave into one static repository.
- Added a central launcher, relative navigation and GitHub Pages setup instructions.
- Removed private campaign starter records from deployable JSON, embedded seeds and documentation; supplied the original datasets separately for private restoration.
- Added empty-roster support in Character Command and empty-party support in Resource Command. Original storage keys and backup formats retained.
- Retained existing Lifepath character interchange and separate app storage.
- Added `.nojekyll` and backup-oriented `.gitignore` rules.

Validation: all JavaScript passed syntax checks; the existing transfer and Lifepath rule tests passed. All five app interfaces were exercised in Chromium using inlined source and simulated browser storage, including private starter restoration and individual character imports into all three receiving apps. Relative asset paths were checked on disk. Native local HTTP navigation was blocked by the test environment, so live GitHub Pages deployment and actual browser storage persistence were not verified.
