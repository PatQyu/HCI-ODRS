# PUP ODRS Redesign (HCI course prototype)

A working prototype of a redesigned PUP Online Document Request System (ODRS). It fixes the 8 usability problems in our HCI document and applies Nielsen's 10 usability heuristics.

## How to run
Open `index.html` in any modern browser (Chrome, Edge, Firefox, Safari). No installation or server is needed.

- Demo account: `juan.delacruz@example.com` / `Demo1234`
- All data is simulated and stays in your browser. Use **Reset demo data** in the footer to start over.
- For the presentation, open **Heuristic evaluation notes** (footer) and turn on **Show heuristic tags**. Every improved element is then outlined and labelled H1–H10 / P1–P8.

## Pages
Select registrar → Log in / announcements → Create account → Forgot password →
Home dashboard → New request (3-step wizard) → Request submitted → My requests
(track, pay, voucher, details, cancel with undo) → Profile → Settings → Help → HCI notes.

## Problems fixed
| # | Problem | Fix |
|---|---------|-----|
| P1 | Advisories overshadow log-in | Log-in form is the main element with one Create-account button; advisories moved to the Home side panel |
| P2 | Split, zig-zag registration form | One vertical column in 4 numbered sections with a progress bar |
| P3 | Inconsistent alignment | One centered container and one alignment throughout |
| P4 | Floating footer | Footer sits in normal page flow and never covers content |
| P5 | Custom refresh button | Removed; status updates and notifications replace it |
| P6 | Lands on Profile after log-in | Lands on a Home dashboard focused on requests |
| P7 | Long numeric drop-downs cover content | Steppers, segmented buttons and filter chips |
| P8 | Redundant hamburger menu | Removed; one visible nav bar plus a Log out button |

## Files
- `index.html` – page shell
- `css/styles.css` – the visual system
- `js/data.js` – registrars, documents, fees (sample values), statuses, demo data
- `js/app.js` – router, views, validation and interactions
- `assets/pup-logo.svg` – PUP seal
