# Theme and Navigation Guide

## 1. The light/dark toggle
* A sun/moon button sits in the **top-right of every screen**: the public header (home, about, login, register), the user app top bar and the admin top bar. On phones it stays visible next to the menu button.
* Its accessible name describes the action: "Switch to dark mode" or "Switch to light mode".
* The whole interface switches instantly, with no reload: backgrounds, cards, sidebar, forms, tables, dialogs, toasts, badges, charts (axes, grid lines and segment gaps) and the AI assistant.

## 2. How the preference is saved
* **First visit:** follows the device setting (`prefers-color-scheme`).
* **After you click the toggle:** your choice is saved in `localStorage` (key `autocare_theme`) and wins on every later visit, including after logout. Several open tabs stay in sync.
* **No flash of the wrong theme:** [frontend/public/theme-init.js](frontend/public/theme-init.js) runs in `<head>` before the page paints and adds the `dark` class to `<html>`. It is a separate file because the Content Security Policy blocks inline scripts.
* Only the theme word (`light`/`dark`) is stored. Nothing sensitive is.

Code: [frontend/src/context/ThemeContext.jsx](frontend/src/context/ThemeContext.jsx) and [frontend/src/components/theme/ThemeToggle.jsx](frontend/src/components/theme/ThemeToggle.jsx).

## 3. Writing components that support both themes
Colours are **design tokens** (CSS variables in [frontend/src/index.css](frontend/src/index.css)) exposed as Tailwind colours. The `.dark` class swaps every token at once, so a component written with token classes needs no `dark:` variants.

| Use | Class | Light | Dark |
|---|---|---|---|
| Page background | `bg-page` | #F8FAFC | deep navy |
| Cards, inputs, dialogs | `bg-surface` (or `.card`) | white | navy surface |
| Headings and strong text | `text-heading` | #101D32 | near-white |
| Body text | `text-ink` | slate-900 | slate-200 |
| Secondary text | `text-muted` | #64748B | slate-400 |
| Borders and dividers | `border-line`, `divide-line` | slate-200 | navy-600 |
| Subtle fills and hover | `bg-navy-50`, `bg-navy-100` | light grey-blue | lighter navy |
| Status tints | `bg-brand-50`, `bg-danger-50`, `bg-warning-50`, `bg-info-50` | pale tints | dark tints |
| Status text | `text-brand-700`, `text-danger-600`, `text-warning-700`, `text-info-700` | dark | light |

Rules:
* **Don't** use `bg-white`, `text-black` or `text-navy-900` for content. Use `bg-surface` and `text-heading`. (`bg-navy-900` is still fine for intentionally dark elements such as the sidebar and footer.)
* Primary buttons are brand green `#22C55E` with **dark navy text**. White on this green is only 2.3:1 contrast, which fails WCAG.
* For charts, use the `CHART` constants in [frontend/src/utils/constants.js](frontend/src/utils/constants.js) (`CHART.grid`, `CHART.axis`, `CHART.gap`, `CHART.cursor`). They read the same tokens.
* Opacity works with tokens, e.g. `bg-surface/85`.
* Respect reduced motion: animations and transitions are switched off when the OS asks for it (`prefers-reduced-motion`).

## 4. Back navigation
[frontend/src/components/navigation/BackButton.jsx](frontend/src/components/navigation/BackButton.jsx) shows **← Back** (accessible name "Go back") on detail and form pages: vehicle details, add/edit vehicle, add/edit maintenance record, provider details and admin user details. Main sections reached from the sidebar don't get one.

* If you reached the page **from inside the app**, Back returns to the previous page (`navigate(-1)`), so its filters, search and scroll position are kept.
* If the page was **opened directly** (typed URL, bookmark, link from outside, or the first page after a reload), there is no in-app page to go back to. Back then goes to a sensible parent page (e.g. vehicle details → My Vehicles), so it never leaves the website. This uses React Router's `history.state.idx`.
* **Unsaved changes:** the vehicle form, maintenance form and profile forms register their unsaved edits ([frontend/src/hooks/useUnsavedChanges.js](frontend/src/hooks/useUnsavedChanges.js)). Back and form Cancel buttons then ask **"Discard unsaved changes?"**, and closing or reloading the tab triggers the browser's own warning. Saving clears the guard.
* After saving a vehicle, the form page is *replaced* in history, so Back from the vehicle page doesn't reopen the form.
* *Limitation:* clicking a sidebar link while a form has unsaved edits leaves without asking. The app uses `<BrowserRouter>`, and React Router only supports blocking links with a data router. Tab close, reload, Back and Cancel are protected.

## 5. Testing browser Back and Forward
1. My Vehicles → open a vehicle → **← Back**: you return to My Vehicles. Press the **browser Forward** button: the vehicle opens again.
2. Copy a vehicle URL, open it in a new tab, click **← Back**: you go to My Vehicles (not a blank tab or another site).
3. Edit a vehicle, change a field, click **Cancel**: the "Discard unsaved changes?" dialog appears. **Cancel** keeps you on the form; **Discard changes** leaves.
4. Change a field and press F5: the browser asks before reloading.
5. Log out and press browser Back: protected pages redirect to the login page.
6. Toggle dark mode, navigate around and reload: the theme stays.

During development these steps were also run automatically in a headless Edge browser (Playwright). That run checked every major page in both themes for low-contrast text, leftover white panels in dark mode and horizontal overflow at 360–1366 px. The results are in FEATURES_AND_CHANGES.md.
