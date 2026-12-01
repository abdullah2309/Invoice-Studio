# Security Policy

## Supported Versions

Invoice Studio is a client-side only application. We do not maintain separate security-patch versions — please always use the latest release.

| Version | Supported |
|---|---|
| Latest `main` | Yes |
| Older releases | No |

## Reporting a Vulnerability

If you discover a security vulnerability in Invoice Studio, please report it responsibly.

**Do not open a public GitHub issue for security vulnerabilities.**

Instead, please email the maintainer at: **security@your-domain.example** (replace with your actual contact email in your fork).

Include the following in your report:
- A description of the vulnerability.
- Steps to reproduce.
- The potential impact.
- Suggested fix (if any).

You will receive a response within 72 hours. We will work with you to understand and address the issue, and we will credit you in the release notes (unless you prefer to remain anonymous).

## Security Considerations

Invoice Studio is designed to run entirely in your browser. Here is how we handle security:

### Data Handling

- **No backend.** All data lives in your browser's `localStorage`. Nothing is uploaded to any server.
- **No analytics or tracking.** The page loads CDN libraries (Tailwind, Lucide, html2canvas, jsPDF, SortableJS, Google Fonts) on first visit. After that, it works offline.
- **No third-party API calls.** Your business and customer data never leaves your device.

### Logo Upload Safety

- File types are validated client-side (PNG, JPG, SVG only).
- File size is capped at 2 MB.
- SVG uploads are parsed and sanitized:
  - `<script>` tags are stripped.
  - All `on*` event handler attributes are removed.
  - `javascript:` URLs in `href` and `xlink:href` are removed.
  - If sanitization fails, the upload is rejected.

### User Content Rendering

- All user-entered text (business name, customer name, item names, etc.) is rendered with `textContent`, never `innerHTML`, to prevent XSS.
- Attribute values (e.g. for `value=""` in inputs) are escaped with a helper function.

### PDF Generation

- PDF generation uses `html2canvas` to capture the rendered invoice and `jsPDF` to assemble the PDF. Both run locally.
- The generated PDF contains only the invoice content. No editor controls or sidebar elements are included.

### Importing JSON

- When you import a JSON backup file, the structure is validated before being merged into the application state.
- Invalid or malformed JSON is rejected with an error toast.

### Browser Storage

- Drafts are stored in `localStorage` under the key `invoiceStudio.draft.v2`.
- Preferences are stored under `invoiceStudio.prefs.v2`.
- Both can be cleared at any time via your browser's site data settings.
- Storage quota errors are caught and reported gracefully.

### What We Do Not Do

- We do not execute uploaded files.
- We do not embed external scripts from untrusted URLs.
- We do not expose personal data through external requests.
- We do not silently report a PDF as downloaded if generation failed.

## Best Practices for Users

- **Use a modern browser** — Chrome, Firefox, Edge, or Safari (latest versions).
- **Export JSON backups regularly** — browser storage can be cleared by browser updates, privacy tools, or storage limits.
- **Do not store sensitive payment credentials** in invoice drafts. The payment details block is intended for bank account info you would normally print on an invoice, not for credit card numbers.
- **Clear browser data** before selling or donating your computer.

## Disclosure Timeline

1. You report the vulnerability privately.
2. We acknowledge within 72 hours.
3. We investigate and confirm the issue.
4. We develop and test a fix.
5. We release the fix and publish a security advisory.
6. We credit you in the release notes (optional).

Thank you for helping keep Invoice Studio and its users safe.
