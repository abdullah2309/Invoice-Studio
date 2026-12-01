# Changelog

All notable changes to **Invoice Studio** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Planned
- More templates (Receipt, Quote, Proforma, Credit Note)
- Multi-currency conversion
- Recurring invoice templates
- CSV import for bulk items
- Email-ready HTML export
- Dark mode
- Additional languages (i18n)
- Tax presets by country (GST, VAT, Sales Tax)
- Signature pad
- Automated end-to-end tests (Playwright)

---

## [2.0.0] — 2026-11-30

### Added
- **Guided onboarding wizard** — 5-step tour for first-time users with progress indicator.
- **6th invoice template** — "Professional Business" with bordered page, navy header bar, and zebra-striped table rows.
- **Progressive disclosure** — sidebar split into Basic / Design / Advanced tabs so non-technical users are not overwhelmed.
- **Tooltips** on optional and confusing fields (Tax ID, P.O. Number, Shipping Address, etc.).
- **Fit-to-screen zoom** button in the preview toolbar.
- **Help button** in the top nav to restart the guided tour.
- **Helpful placeholder examples** in every input (e.g. "Your Company Name", "John Smith", "Website Development").
- **Empty-state hint text** in every panel explaining what to do.
- **Social preview image** for GitHub / Twitter / LinkedIn link cards.
- **Favicon** (SVG).
- **Sample logo** in `assets/logo/`.
- Complete GitHub project package: README, LICENSE (MIT), CONTRIBUTING, CHANGELOG, SECURITY, issue templates, FUNDING.

### Changed
- Redesigned top navigation with friendlier labels.
- Renamed "Notes & Terms" panel to "Notes, Terms & Payment Info" for clarity.
- Color inputs now use a lighter background (`#F8FAFC`) for better contrast.
- Save pill text changed from "All changes saved" to "Saved automatically".
- Sidebar tab group replaces the single long list of panels.

### Fixed
- Mobile layout now defaults to the "Edit" view on first load.
- Section visibility toggle for signature now correctly hides/shows the signature block.
- Orientation dropdown now updates preview on `input` event (not just `change`).

---

## [1.0.0] — 2026-11-29

### Added
- Initial release of Invoice Studio.
- Single-page invoice PDF generator with live A4 preview.
- 5 templates: Minimal, Corporate, Modern, Elegant, Creative.
- Business / Customer / Invoice details forms.
- Logo upload with PNG, JPG, SVG support and SVG sanitization.
- Unlimited invoice items with drag-and-drop reordering (SortableJS).
- Decimal-safe calculations using integer minor currency units.
- Per-item discount and tax percentages.
- Extra charges: shipping, additional, amount paid.
- Totals: subtotal, total discount, tax amount, grand total, balance due.
- Full customization: 7 colors, 7 typography controls, 7 layout controls, 6 element-positioning controls.
- 14 section visibility toggles.
- SortableJS section reordering.
- Custom content blocks: notes, terms, payment details, custom text.
- Page-aware multi-page PDF generation (html2canvas + jsPDF).
- A4 portrait and landscape support.
- localStorage auto-save with quota error handling.
- Export / Import JSON.
- New / Duplicate / Reset invoice actions.
- Undo / Redo (60-step history).
- Custom modal dialogs and toast notifications (no native alert/prompt/confirm).
- Keyboard shortcuts (Ctrl+Z/Y/S/D/P, Esc).
- Responsive design with mobile Preview/Customize switcher.
- 12 supported currencies.

---

[Unreleased]: https://github.com/YOUR_USERNAME/invoice-studio/compare/v2.0.0...HEAD
[2.0.0]: https://github.com/YOUR_USERNAME/invoice-studio/releases/tag/v2.0.0
[1.0.0]: https://github.com/YOUR_USERNAME/invoice-studio/releases/tag/v1.0.0
