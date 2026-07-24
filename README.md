# H03 Carbon

Mobile-first H03 team app rebuilt with Svelte 5 and Carbon Components Svelte.

## Views

- **Termine:** week/month calendar and training attendance. No external widget is rendered here.
- **FUSSBALL.DE:** next-match widget with game RSVP controls.
- **Profil:** player identity, theme control, and sign out.

The app connects to Appwrite when configured and falls back to local demo data when the backend is unavailable.

## Run

```bash
npm install
npm run dev
```

## Validate and build

```bash
npm run check
npm run build
```

The Vite build produces a self-contained `dist/index.html`.
