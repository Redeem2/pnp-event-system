# PNP ITMS Event Judging System

A browser-based event judging and score management system for PNP ITMS events. The application gives event administrators, judges, and stage operators focused interfaces for configuring competitions, collecting scores, and presenting live results.

## Features

- Event dashboard with event status, table activity, judge activity, and locked scorecard metrics
- Event and table management for titles, teams, judging criteria, and point limits
- Configurable judge count with support for 3, 5, 7, or 9 judges
- QR-code judge access links for quick table and judge-session access
- Judge POV interface for entering scores by team and criterion
- Score validation, scorecard locking, and active judge-session tracking
- Live leaderboard and stage display views for event presentation
- Team ordering tools for controlling the scoring sequence
- Firebase Realtime Database synchronization for multi-user event operations
- Responsive interface with PNP ITMS branding and event-focused visual styling
- Persistent light/dark mode toggle with PNP-ITMS navy, gold, and cyan visual tokens

## How the system works

1. An administrator configures the event, tables, teams, criteria, and active judge count.
2. The system generates judge access links and QR codes for each table.
3. Judges open their assigned links, score teams, and lock completed scorecards.
4. Scores are synchronized through Firebase Realtime Database.
5. Administrators monitor submissions while the stage display presents the live leaderboard.

## Project structure

```text
pnp-event-system/
├── index.html          # Application shell and navigation layout
├── script.js           # Application state, Firebase integration, views, scoring, and interactions
├── styles.css          # Responsive layout, components, and event branding
├── ux-enhancements.css  # Accessibility and visual-system refinements
├── ux-enhancements.js   # Navigation state and control labeling enhancements
├── pnp-itms-logo.png   # PNP ITMS application logo
├── drumroll.wav        # Event audio asset
├── heartbeat.wav       # Event audio asset
├── firebase.json       # Firebase Hosting configuration
├── .firebaserc         # Firebase project association
├── README.md           # Project documentation
└── README-DEPLOY.txt   # Quick deployment notes
```

## Technology

- HTML5, CSS3, and vanilla JavaScript
- Firebase Realtime Database
- Firebase Hosting
- QRCode.js for judge access QR codes
- Google Fonts for interface typography

## Local setup

1. Clone the repository and open the project folder in VS Code.
2. Serve the folder through a local web server. For example:

   ```bash
   npx serve .
   ```

3. Open the local URL in a browser.

The Firebase project configuration is defined in `script.js`. Realtime Database rules must allow the application to read and write the configured event path for the system to operate.

## Mission Control design system

The application uses a modernized **Mission Control** visual system across every route: administration, event management, activity setup, judge POV, score auditing, leaderboard, and stage display. Each surface has its own task-focused layout while preserving the same routes, data model, scoring behavior, QR access, and Firebase integration.

Preview it on GitHub Pages:

```text
https://redeem2.github.io/pnp-event-system/
```

## Deployment

### GitHub Pages

The repository includes a GitHub Actions workflow at `.github/workflows/deploy-pages.yml`.

To enable the first deployment, open the repository's **Settings → Pages**, set the source to **GitHub Actions**, and save. Every push to `main` will then publish the static application at:

```text
https://redeem2.github.io/pnp-event-system/
```

### Firebase Hosting

Deploy from this project folder:

```bash
firebase use pnp-itms-judging-system
firebase deploy --only hosting
```

After deployment, perform a hard refresh with `Ctrl + Shift + R` to load the latest assets.

## Operational notes

- Configure and verify Firebase Realtime Database rules before a live event.
- Use a separate browser tab or device for the administrator dashboard, judge interfaces, and stage display.
- Keep the judge access links private to prevent unauthorized score entry.
- Test table configuration, QR links, score locking, and leaderboard updates before the event begins.

