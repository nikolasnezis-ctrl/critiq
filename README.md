# Critiq Gaming Community

Responsive gaming community website built with Vite. GitHub Actions builds and publishes it to GitHub Pages whenever you push to `main` or `master`.

## Publish on GitHub Pages

1. Create a GitHub repository and push the contents of this project folder to its `main` or `master` branch.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, set the source to **GitHub Actions**.
4. Open the **Actions** tab and wait for **Deploy website to GitHub Pages** to finish.
5. Open the published URL shown in the workflow run or in **Settings → Pages**.

The Vite build uses relative asset paths, so it works both at a repository project URL and at a custom domain. No application server is needed; GitHub Pages serves the generated static files.

## Run locally

Install Node.js 20 or newer, then run:

```sh
npm ci
npm run dev
```

To verify the production build locally:

```sh
npm run build
npm run preview
```

The community sign-up form in this template is only a front-end demonstration. It does not create accounts or transmit/store submissions; connect it to a form provider or backend if you need to collect sign-ups.

## Reviewer reward storage

Reviewer XP, reward points, achievements, purchased items, and review history persist in IndexedDB in the user's browser. The app falls back to local storage when IndexedDB is unavailable. For a shared leaderboard and server-authoritative points across devices, connect the reward module to Firebase or another backend and move XP writes behind server-side validation.
