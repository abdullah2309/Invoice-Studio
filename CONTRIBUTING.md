# Contributing to Invoice Studio

First off — thank you for taking the time to contribute! 

Invoice Studio is a free, open-source project. Every bug report, feature idea, documentation improvement, and pull request makes it better for everyone.

This document describes how to contribute effectively.

---

## Code of Conduct

Be kind, respectful, and constructive. We are all here because we want to make invoicing easier for freelancers and small businesses. Personal attacks, harassment, or discriminatory behavior will not be tolerated.

---

## Ways to Contribute

You don't have to write code to help. Here are some great ways to contribute:

- **Star the repository** — helps others discover it on GitHub.
- **Report bugs** — open an issue with the bug report template.
- **Suggest features** — open an issue with the feature request template.
- **Improve documentation** — fix typos, clarify instructions, add examples.
- **Add a template** — design a new invoice template variant.
- **Translate the UI** — add support for your language.
- **Write tests** — the project currently has no automated tests; help us add some.
- **Submit a pull request** — fix a bug or implement a feature.

---

## Getting Started

1. **Fork** the repository on GitHub.
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/invoice-studio.git
   cd invoice-studio
   ```
3. **Add the upstream remote** to keep your fork in sync:
   ```bash
   git remote add upstream https://github.com/ORIGINAL_OWNER/invoice-studio.git
   ```
4. **Create a branch** for your contribution:
   ```bash
   git checkout -b feat/my-new-feature
   # or
   git checkout -b fix/issue-123
   ```
5. **Make your changes.** Open `index.html` in a browser to test.
6. **Commit** with a clear message:
   ```bash
   git commit -m "feat: add dark mode toggle"
   ```
7. **Push** to your fork:
   ```bash
   git push origin feat/my-new-feature
   ```
8. **Open a Pull Request** on GitHub against the `main` branch of the upstream repo.

---

## Commit Message Convention

We follow a lightweight version of [Conventional Commits](https://www.conventionalcommits.org/):

| Prefix | Use for |
|---|---|
| `feat:` | A new feature |
| `fix:` | A bug fix |
| `docs:` | Documentation only changes |
| `style:` | Code style/formatting (no logic change) |
| `refactor:` | Code change that neither fixes a bug nor adds a feature |
| `perf:` | Performance improvement |
| `chore:` | Build, tooling, or maintenance tasks |

Examples:
- `feat: add 7th template "Receipt"`
- `fix: correct currency symbol for JPY`
- `docs: add screenshot for mobile preview`
- `refactor: simplify PDF page-slicing loop`

---

## Code Style

This project uses vanilla JavaScript, HTML, and CSS. Please:

- **Use ES6+ syntax** — `const`/`let`, arrow functions, template literals, destructuring.
- **Indent with 2 spaces** — no tabs.
- **Use clear, descriptive names** — `calcItemTotal()` not `cit()`.
- **Add comments for non-obvious logic** — especially for the PDF pagination, decimal-safe math, and SVG sanitization.
- **Keep functions small and focused** — one responsibility per function.
- **No external dependencies** — only CDN libraries already listed in `index.html`. Do not add jQuery, Bootstrap, React, or similar.
- **Never use `alert()`, `prompt()`, or `confirm()`** — use the existing `toast()` and `confirmDialog()` helpers.
- **Sanitize user input** — never insert user text via `innerHTML`. Use `textContent` or the `escapeAttr()` helper for attribute values.

---

## Project Structure

```
index.html              Main page — structure only, no logic
css/style.css           All styles — theme, components, invoice layout, responsive
js/script.js            All logic — state, render, PDF, storage, onboarding, modals
assets/                 Images, icons, sample logo
```

The application is intentionally kept as three files for simplicity. If you add a significant new subsystem (e.g. a new template engine), discuss it in an issue first.

---

## Testing Your Changes

There is no automated test suite yet. Before submitting a PR, please manually verify:

1. Open `index.html` in Chrome, Firefox, and Safari (or at least Chrome).
2. Test the feature you added or the bug you fixed.
3. Verify these still work:
   - Creating a new invoice
   - Adding / editing / removing / reordering items
   - Logo upload (PNG, JPG, SVG)
   - Switching templates
   - Changing colors, fonts, layout
   - Drag-and-drop section reordering
   - PDF download (single page and multi-page)
   - Save / Load / Export / Import JSON
   - Undo / Redo
   - Mobile responsive layout
4. Check the browser console — there should be no errors or warnings (other than the Tailwind CDN production warning).

---

## Reporting Bugs

Use the [Bug Report template](.github/ISSUE_TEMPLATE/bug_report.md). Include:

- A clear title and description.
- Steps to reproduce.
- Expected vs actual behavior.
- Browser and OS.
- Screenshots if applicable.
- Console errors if any.

---

## Suggesting Features

Use the [Feature Request template](.github/ISSUE_TEMPLATE/feature_request.md). Explain:

- The problem you are trying to solve.
- The proposed solution.
- Alternative solutions you considered.
- Why it would benefit most users.

---

## Pull Request Process

1. **One PR per feature/fix** — keep PRs focused and reviewable.
2. **Update documentation** if your change affects usage.
3. **Update CHANGELOG.md** under the `[Unreleased]` section.
4. **Test thoroughly** (see above).
5. **Write a clear PR description** — what changed, why, and how to test.
6. **Be responsive to feedback** — reviewers may request changes.

A maintainer will review your PR as soon as possible. Please be patient — this is a volunteer-run project.

---

## Areas That Need Help

- **Automated testing** — Cypress or Playwright end-to-end tests would be hugely valuable.
- **Accessibility audit** — keyboard navigation, screen reader support, ARIA labels.
- **More templates** — each new template should have a genuinely different visual layout.
- **Internationalization** — extracting strings and adding language packs.
- **Mobile UX polish** — better touch targets, gestures.

---

## Questions?

Open a [GitHub Discussion](../../discussions) or an issue labeled `question`. We are happy to help.

Thank you for contributing to Invoice Studio!
