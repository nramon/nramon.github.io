# novoasuner.com

Personal home page: a static site that looks like a terminal, with a tiny shell written in plain JavaScript. No frameworks, no build step, no dependencies. GitHub Pages publishes `master` as is, behind Cloudflare.

## Files

- `index.html`, `js/script.js`: the home page and its shell. `script.js` also handles the keys of the CV page.
- `cv.html`, `cv.md`: the CV. Both are generated outside this repo, so don't edit them by hand: the changes would be lost.
- `privacy.html`: privacy policy for personal applications. It has the same shell, which gets its files from `index.html`.
- `bbs.html`, `js/bbs.js`: a telnet client that connects to a BBS.
- `llms.txt`, `robots.txt`, `sitemap.xml`: for search engines and AI agents.
- `test/shell.js`: types commands in `index.html` and `privacy.html` and checks the answers.

## Commands

- `make test`: run it before every commit. It needs `tidy`, Node and Google Chrome, and it also runs on GitHub.
- `make fmt`: format the code with Biome.

## Rules

- Pages must be valid XHTML 1.0 Transitional. Attributes it doesn't have, such as `role`, are set from JavaScript.
- This repo is public. Never add phone numbers, birth dates or other private data. The name is always "Ramon Novoa".
- The shell must never open an address typed by the user: only the links in the page and the hosts in `HOSTS`. Print what they type with `textContent`, never `innerHTML`.
- New shell commands and fixes need a test in `test/shell.js`.
- The shell must work with a keyboard, on phones and for agents (the WebMCP tool `run_command`).
- No hover effects on links.
- Easter eggs are meant to be found: don't document them on the page or in `help`.

## Commits and publishing

- Commit or push only when asked.
- Commit messages are one short sentence in English, ending with a period and with no attribution lines.
- Pushing to `master` publishes the site, even if the tests fail.
- Cloudflare caches the JS and CSS for hours. After changing them, wait for the deploy to finish and then purge its cache.
