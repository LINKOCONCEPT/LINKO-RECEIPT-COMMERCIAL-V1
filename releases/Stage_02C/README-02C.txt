LINKOCONCEPT CORPORATE MANAGEMENT SYSTEM (LINKO CMS)
STAGE 02C — EXECUTIVE FRONTEND FOUNDATION
Pack version: 1.0

CONTENTS
- src/app/page.tsx
- src/app/layout.tsx
- src/app/globals.css

PURPOSE
These are the three Stage 02C frontend replacement files. The page is a responsive executive dashboard presentation using illustrative demonstration figures. It is not connected to a backend, database, authentication service, payment provider, or live business records.

INSTALLATION
1. Back up the existing project before making changes.
2. Confirm the project uses the Next.js App Router and has src/app/.
3. Copy page.tsx, layout.tsx, and globals.css into the project's src/app/ directory, replacing only those three files after reviewing the backup.
4. The stylesheet uses Tailwind CSS v4's @import "tailwindcss" entry. If the existing project is configured for Tailwind v3, do not overwrite its Tailwind setup blindly; adapt the import to the existing project configuration before running.
5. Run: npm run dev
6. Review the dashboard at the local URL shown by the terminal. Check mobile and desktop widths, browser console, and terminal output.
7. Run the project's lint/build checks before committing.

DEPENDENCIES
- Next.js App Router
- React
- Tailwind CSS v4 stylesheet entry (or adjust for the project's installed Tailwind version)
- No icon package required; icons are inline SVG.
- Google Fonts are requested by CSS when internet access is available; system sans-serif fallback is provided.

IMPORTANT
- No backend actions are represented as completed. Buttons that are not yet connected display preview notices.
- Revenue, order, customer, stock, and transaction values are sample presentation data only. Replace with verified API data when the corresponding backend modules are implemented.
- This package does not include database schema, authentication, payment processing, production secrets, or deployment configuration.
- Preserve all other repository files and inspect any existing implementation before merging.
