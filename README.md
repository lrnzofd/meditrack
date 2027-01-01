# Meditrack

> **Demo only. This is a front-end design sample, not a working health system.**
> There is no server, database or login. Every patient, medicine and figure is made up, and anything you change is stored only in your own browser. Don't enter real health data.

**Try it live:** https://lrnzofd.github.io/meditrack/

![The Overview screen, with a dengue alert, a to-do list and daily cases](docs/overview.jpg)

## About

Many barangay health centers in the Philippines still keep medicine stock, illness reports and service records on paper or in separate files. Meditrack is a sample of a web dashboard that puts them in one place, shows what needs action first, and flags sudden rises in illness and medicines that are running low.

It recreates the Meditrack Figma draft as a clickable site, built with React and Vite.

## Screens

| Screen | What it shows |
|---|---|
| Overview | The most urgent news, a to-do list, daily cases, stock and services |
| Inventory | Stock, days left, expiry dates and suggested orders |
| Illness reports | Flagged clusters, cases by purok, and reports to review |
| Services | Progress against monthly targets and the session schedule |
| Analytics | Monthly trend, age groups and what the system noticed |

## What was improved from the draft

- **The figures agree.** They are counted from the sample records instead of typed in. The draft said four services were behind but listed five, and its daily cases added up to more than its weekly total.
- **The buttons work.** You can log a case, update stock, log or plan a service, review reports and search.
- **Alerts react.** Receive more paracetamol and its warning goes away.
- **Expiry warnings.** Stock that will expire before it can be used is marked "Use first".
- **Ready-to-copy messages.** The municipal notice and medicine order are written for you. Nothing is sent.
- **Files to keep.** Download this week's cases or the reorder list as CSV, or print Analytics as a PDF.
- **Subtle motion.** Bars grow in date order, gauges fill, and forms and messages ease in. It all switches off for anyone who has asked their device for less motion.
- **Phones and keyboards.** Every screen fits a phone and can be used without a mouse.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev
```

Other commands: `npm test` checks the rules, and `npm run build` makes a static site in `dist/`.

## Try it

1. **Log a case** and watch "Patients today" go up.
2. **Update stock:** receive 600 tabs of paracetamol, then look at the Overview to-do list.
3. **Services:** record today's immunization session.
4. Search `dengue purok 3`.

**Reset demo**, at the bottom of every page, brings back the sample data.

## Limits of the demo

- The demo always takes place on October 26, 2026, so the sample never goes out of date.
- Alerts are simple rules, explained at the bottom of Analytics. They are not medical advice.
- Follow-up visits and the May to September totals are fixed sample numbers.
- Each medicine has one expiry date. Separate batches are not tracked.
- Data does not sync between devices. Real use would need a server, accounts and privacy safeguards.

## Update the live site

Pushing to `main` does not change the live site. After pushing, run `npm run deploy` (on Mac or Linux, or in Git Bash on Windows).

## Where things are

- `src/store.js`: every rule and calculation
- `src/seed.js`: the sample data
- `src/Overview.jsx`, `Inventory.jsx`, `Illness.jsx`, `Services.jsx`, `Analytics.jsx`: the screens
- `src/Dialogs.jsx`: the forms
- `src/styles.css`: colors, type and layout from the Figma draft
