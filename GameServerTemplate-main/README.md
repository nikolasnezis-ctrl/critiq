# Static Game Server Website

A responsive, client-side game server page. It uses plain HTML, CSS, and JavaScript, so it needs no PHP, database, build step, or server-side code.

## Configure the site

Edit `config.js` and replace the example values:

- `siteName`, `gameName`, `tagline`, `description`, and `about` customize the page text.
- `serverAddress` is shown on the page with a copy button.
- `connectUrl` is an optional game connection link. `http:`, `https:`, and `steam:` links are supported.
- `location`, `version`, `maxPlayers`, `recordPlayers`, and `votes` provide static server details.
- `communityUrl` adds a link to your community.
- `serverId` is optional. Set it to your numeric Play-Servers listing ID to enable browser-side live status refresh, the listing's vote form, and its statistics page. Leave it empty to keep the page entirely static.

The site works without live stats. If enabled, it requests JSON directly from Play-Servers in the visitor's browser; live data therefore requires an internet connection and the provider to permit cross-origin browser requests. The site does not send data to a server you operate. Voting submits directly to the configured Play-Servers listing.

## Publish with GitHub Pages

1. Create or open a GitHub repository.
2. Upload the **contents** of this folder to the repository root. Confirm `index.html` is at the root, alongside `config.js`, `script.js`, `site.css`, and `styles.css`.
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select your branch and the `/ (root)` folder, then save.
5. GitHub Pages will publish the site. No build command or server configuration is required.

You can also publish these files with any static host. `index.html` can be opened directly for local preview; clipboard access and optional live data work best when served over HTTPS.
