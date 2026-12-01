<div align="center">

<img src="assets/images/social-preview.png" alt="Invoice Studio — Free Invoice PDF Generator" width="100%" />

# Invoice Studio

### Create, Customize & Download Professional Invoices in Minutes.

Free, open-source, fully customizable invoice PDF generator that works entirely in your browser. No signup, no backend, no data leaves your device.

[![License: MIT](https://img.shields.io/badge/License-MIT-0D9488.svg?style=flat-square)](https://opensource.org/licenses/MIT)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Glossary/HTML5)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Open Source](https://img.shields.io/badge/Open_Source-♥-172B4D?style=flat-square)](https://opensource.org/)
[![Contributions Welcome](https://img.shields.io/badge/Contributions-Welcome-16A34A?style=flat-square)](CONTRIBUTING.md)
[![PRs Welcome](https://img.shields.io/badge/PRs-Welcome-0D9488?style=flat-square)](CONTRIBUTING.md)

**[Features](#-features) · [Screenshots](#-screenshots) · [Quick Start](#-quick-start) · [Usage Guide](#-usage-guide) · [Roadmap](#-roadmap) · [Contributing](#-contributing)**

</div>

---

## What is Invoice Studio?

**Invoice Studio** is a free **invoice PDF generator** that helps freelancers, small business owners, consultants, and agencies create professional invoices directly in their web browser. It is a complete **invoice design tool** with live preview, multiple templates, custom branding, and high-quality PDF export — all without any account, server, or internet dependency after the first load.

### Who is it for?

- **Freelancers** — send polished invoices in under 2 minutes.
- **Small business owners & shop owners** — no software to install or learn.
- **Consultants & agencies** — fully brand each invoice with your logo and colors.
- **Service providers & online sellers** — track items, discounts, taxes, and balances.
- **Accountants & students** — a clean, no-cost tool for invoice practice and templates.

### What problem does it solve?

Most online **invoice makers** require an account, a subscription, or upload your customer data to a server. Invoice Studio runs entirely client-side. Your data stays in your browser. You can create, customize, and download an unlimited number of professional invoices — for free, forever.

---

## Key Features

- **6 Professional Templates** — Minimal, Corporate, Modern, Elegant, Creative, and Professional Business. Each has a genuinely different visual layout, not just color swaps.
- **Live A4 Preview** — every edit reflects instantly on a real-sized A4 document.
- **Logo Upload** — PNG, JPG, or SVG. Resize, reposition (top-left / center / right), spacing controls, visibility toggle. SVGs are sanitized for safety.
- **Full Customization** — 7 colors, 7 typography controls, 7 layout controls, 6 element-positioning controls.
- **Unlimited Invoice Items** — add, edit, remove, and drag-reorder items. Per-column visibility and custom labels. Decimal-safe calculations.
- **Accurate Totals** — subtotal, discount, tax, shipping, additional charges, grand total, amount paid, balance due.
- **Section Visibility & Reordering** — show or hide any section, drag to rearrange.
- **Custom Content Blocks** — add notes, terms, payment details, or custom text.
- **Page-Aware Multi-Page PDF** — long invoices split across A4 pages with proper margins. Portrait and landscape supported.
- **Auto-Save** — drafts are saved automatically in your browser's localStorage.
- **Backup & Restore** — export/import invoice data as JSON for safekeeping.
- **Undo / Redo** — 60-step history with keyboard shortcuts (Ctrl+Z / Ctrl+Y).
- **Guided Onboarding** — a 5-step wizard helps first-time users create their first invoice.
- **Progressive Disclosure** — Basic / Design / Advanced tabs so non-technical users are not overwhelmed.
- **Responsive** — works on desktop, tablet, and mobile with a Preview/Customize switcher.
- **No Backend, No Tracking** — your data never leaves your browser.

---

## Screenshots

### Main Application — Live Editor & Preview
![Main Application](assets/images/screenshot-main.png)

### Guided Onboarding Wizard (first-time users)
![Onboarding Wizard](assets/images/screenshot-onboarding.png)

### Design Tab — Templates, Colors, Fonts, Layout
![Design Tab](assets/images/screenshot-design.png)

### Elegant Template
![Elegant Template](assets/images/screenshot-elegant.png)

### Professional Business Template
![Professional Business Template](assets/images/screenshot-business.png)

### Mobile Responsive — Edit View
![Mobile Edit View](assets/images/screenshot-mobile.png)

### Mobile Responsive — Preview View
![Mobile Preview View](assets/images/screenshot-mobile-preview.png)

> All screenshots are of the actual running application, captured from a Chromium browser at 1440x900 (desktop) and 390x844 (mobile).

---

## Quick Start

Invoice Studio is a static website — no build step, no install, no server required.

### Option 1: Download & Open (easiest)

1. Download or clone this repository.
2. Open the `index.html` file in any modern browser (Chrome, Firefox, Edge, Safari).
3. Start creating invoices.

### Option 2: Clone with Git

```bash
git clone https://github.com/YOUR_USERNAME/invoice-studio.git
cd invoice-studio
# Then open index.html in your browser
```

### Option 3: Local Development Server (optional)

A local server is useful if your browser restricts `file://` features (some browsers limit localStorage or file uploads on `file://`).

```bash
# Python 3
python3 -m http.server 8000

# Node.js (http-server)
npx http-server -p 8000

# Then visit http://localhost:8000
```

---

## Usage Guide

### 1. Create an Invoice

The app opens with a sample invoice so you can see how everything works. Click **New** in the top bar to start from a blank invoice (your business details and design settings are preserved).

### 2. Add Your Business Details

Open the **Basic** tab → **Your Business Details** panel. Enter your company name, email, phone, address, and optional tax ID. This appears at the top of the invoice as the sender.

### 3. Add Customer Details

In the **Customer Details** panel, fill in who you are billing. The Customer Name and Billing Address are the most important fields.

### 4. Add Products or Services

In the **Products & Services** panel, click **Add item**. For each item, enter:
- **Item name** — e.g. "Website Development"
- **Description** — optional details
- **Qty** — quantity
- **Unit Price** — price per unit
- **Disc. %** — optional discount percentage
- **Tax %** — optional tax percentage

Totals calculate automatically. Drag the handle on the left of any item to reorder.

### 5. Upload Your Logo

Open the **Design** tab → **Business Logo** panel. Click the upload area or drag a PNG/JPG/SVG file onto it. Your logo appears at the top-center by default. Use the Width, Height, Position, and Spacing controls to fine-tune it.

### 6. Pick a Template and Customize

Still in the **Design** tab:
- **Template** — pick from 6 professional designs.
- **Colors** — change primary, secondary, accent, text, background, table header, and border colors.
- **Fonts & Text** — choose body and heading fonts, sizes, weight, line height, and alignment.
- **Page Layout** — switch between A4 portrait and landscape, adjust margins, spacing, border radius.

### 7. Download Your PDF

Click the green **Download PDF** button in the top-right. The file is saved as `Invoice-INV-XXXX.pdf`. Long invoices automatically span multiple A4 pages.

### 8. Save & Backup

- Your work is **saved automatically** in this browser (look for the "Saved automatically" pill in the top bar).
- Use **Advanced** tab → **Save, Load & Backup** → **Export JSON** to download a backup file.
- Use **Import JSON** to restore from a backup file.
- Click **Duplicate** in the top bar to make a copy of the current invoice.

### Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Y` (or `Ctrl/Cmd + Shift + Z`) | Redo |
| `Ctrl/Cmd + S` | Save draft now |
| `Ctrl/Cmd + D` | Duplicate invoice |
| `Ctrl/Cmd + P` | Download PDF |
| `Esc` | Close dialogs |

---

## Technology Stack

Invoice Studio is built with vanilla web technologies and a handful of CDN libraries. There is no build step, no bundler, and no framework.

| Purpose | Technology |
|---|---|
| Markup | HTML5 |
| Styling | CSS3 + [Tailwind CSS](https://tailwindcss.com/) (CDN) |
| Logic | Vanilla JavaScript (ES6+) |
| Icons | [Lucide](https://lucide.dev/) |
| Drag-and-drop | [SortableJS](https://sortablejs.github.io/Sortable/) |
| PDF rendering | [html2canvas](https://html2canvas.hertzen.com/) + [jsPDF](https://raw.githack.com/MrRio/jsPDF/master/docs/index.html) |
| Fonts | Inter, DM Sans, Playfair Display, Poppins, Lora, Roboto Mono (Google Fonts) |
| Storage | Browser `localStorage` |

No backend. No database. No authentication. No analytics. No external API calls after the initial CDN load.

---

## Project Structure

```
Invoice-Studio/
├── index.html                  # Main application page
├── css/
│   └── style.css               # All styles (theme, layout, invoice, components)
├── js/
│   └── script.js               # All application logic (state, render, PDF, storage)
├── assets/
│   ├── images/                 # Screenshots and social preview
│   ├── icons/                  # Favicon
│   └── logo/                   # Sample logo
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── feature_request.md
│   └── FUNDING.yml
├── .gitignore
├── LICENSE                     # MIT License
├── README.md                   # This file
├── CONTRIBUTING.md             # How to contribute
├── CHANGELOG.md                # Version history
└── SECURITY.md                 # Security policy
```

---

## Browser Support

Tested in the latest versions of:

- Chrome / Edge (Chromium)
- Firefox
- Safari

Requires JavaScript enabled and localStorage available (default in all modern browsers).

---

## Roadmap

These are realistic future improvements. Contributions welcome!

- [ ] More templates (Receipt, Quote, Proforma, Credit Note)
- [ ] Multi-currency conversion with live exchange rates
- [ ] Recurring invoice templates
- [ ] CSV import for bulk items
- [ ] Email-ready HTML export
- [ ] Dark mode
- [ ] Additional languages (i18n)
- [ ] Tax presets by country (GST, VAT, Sales Tax)
- [ ] Signature pad (draw your signature)
- [ ] Print-optimized CSS for direct browser printing

See [open issues](../../issues) and [feature requests](../../labels/enhancement) for more.

---

## Contributing

Contributions are what make the open-source community great. We welcome bug reports, feature requests, documentation improvements, and pull requests.

Please read [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on how to contribute, the code of conduct, and the pull-request process.

### Quick contribution ideas

- Star the repository to help others discover it.
- Report bugs via [GitHub Issues](../../issues/new?template=bug_report.md).
- Suggest features via [Feature Requests](../../issues/new?template=feature_request.md).
- Improve documentation or fix typos.
- Add a new template or font option.
- Translate the UI to your language.

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for the full text.

In short: you are free to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of Invoice Studio, including for commercial purposes. Attribution is appreciated but not required.

---

## Support

- **Bug reports & feature requests:** [GitHub Issues](../../issues)
- **Discussions & questions:** [GitHub Discussions](../../discussions) (enable in your repo settings)
- **Security vulnerabilities:** see [SECURITY.md](SECURITY.md)

If Invoice Studio saved you time, consider giving it a star — it helps other people find it.

---

<div align="center">

**Built with care for the freelance and small-business community.**

Made with HTML, CSS, JavaScript, and a lot of coffee.

[Report Bug](../../issues/new?template=bug_report.md) · [Request Feature](../../issues/new?template=feature_request.md) · [Read Docs](#usage-guide)

</div>
