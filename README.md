# RUET Cover Page Generator

A web application for quickly generating formatted PDF cover pages for RUET lab reports, assignments, reports, and theses — forked and enhanced from [ruet-cover-page/ruet-cover-page.github.io](https://github.com/ruet-cover-page/ruet-cover-page.github.io).

**Live App (GitHub Pages):** [https://likhonmain.github.io/ruet-cover-page/](https://likhonmain.github.io/ruet-cover-page/)

## What's Extra in This Fork

Compared to the original project, this fork adds semester-focused workflow improvements and bug fixes:

- **Browser-Saved Course Presets**:
  - Save reusable presets directly in your browser's `localStorage` so you don't have to re-enter recurring course, teacher, and student info for every report during a 6-month semester.
  - Each preset saves the fixed fields: **Course No./Code**, **Course Title**, **Cover Type**, the **entire Teacher section** (first and second teacher name, designation, and department), and the **entire Student section** (name, roll/ID, section, department, group, and manual submitted-by input).
  - Per-submission fields (**Experiment/Assignment No.**, **Title**, **Dates**, and **Assessment Table CO/PO**) are intentionally excluded so you only type what changes for each experiment.
  - Includes one-click switching with search, smart default preset naming, active preset update (`Overwrite` / `Update`), inline rename, delete confirmation, preset preservation during "Reset all inputs and settings", and full preset support inside **Import/Export** JSON backups.
- **Fixed Lab Report / Assignment Number Input Bug**:
  - Decoupled the show/hide switch from empty input values. Clearing a number (e.g., deleting `2` to type `3`) now keeps the switch on and the field active and empty instead of disabling the input.
  - Toggling the switch off remembers the last entered number and omits blank/disabled numbers from the PDF filename instead of appending `-00`.
- **Second Teacher Department Rendering Fix**:
  - Uses the selected **Second Teacher Department** on the generated PDF cover page (falling back to the first teacher's department if not specified).
- **Clean Fork & Subpath GitHub Pages Setup**:
  - Configured asset prefixes, relative PWA manifest paths, and subpath-aware Service Worker registration for hosting on GitHub Pages (`/ruet-cover-page/`).
  - Removed upstream third-party ad tags and guarded optional analytics/API variables so the fork runs cleanly out of the box with zero configuration.

## Core Features

- **Live PDF Preview**: Instantly preview A4 cover pages as you edit.
- **Multiple Cover Types**: Supports Lab Report, Assignment, Report, and Thesis layouts.
- **Customizable Styling**: Optional table borders, RUET logo watermark, `Course Code` vs `Course No.` label, student series/session display, assessment (CO/PO) table, and date/course placement options.
- **Offline Ready (PWA)**: Works offline with Service Worker caching and dark/light/auto themes.
- **Mobile-Friendly**: Responsive layout with quick switch between editor and PDF preview.

## Local Development

Install dependencies:

```bash
bun install
```

Start the development server:

```bash
bun dev
```

Build for production (defaults to `/ruet-cover-page/` base path; override with `PUBLIC_BASE_PATH=/` if hosting at a domain root):

```bash
bun run build
```

Preview the production build locally:

```bash
bun preview
```

## Deployment (GitHub Pages)

This repository includes a GitHub Actions workflow at `.github/workflows/gh-pages.yaml` that automatically builds and deploys the site to GitHub Pages whenever changes are pushed to the `main` branch:

- Live URL: [https://likhonmain.github.io/ruet-cover-page/](https://likhonmain.github.io/ruet-cover-page/)
- Source: GitHub Actions (Settings -> Pages -> Build and deployment -> **GitHub Actions**)

## Credits & Maintainers

- **Fork Maintainer**: [Tanvir Ahamed Likhon](https://github.com/likhonmain), Dept. of EEE, RUET
- **Original Maintainer**: [S. Mahmud Nabil](https://www.nabilsnigdho.dev), 20 Series, Dept. of MSE, RUET
- **Original Top Contributor**: [Md. Asadur Rahman](https://github.com/mdasadur5027), 21 Series, Dept. of CE, RUET

## License

MIT License — see [LICENSE](./LICENSE).
