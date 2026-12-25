# Contributing

## Set up

Use Node 24.

```sh
npm install
npx playwright install chromium
```

## Check a change

| Command | What it checks |
| --- | --- |
| `npm test` | The unit tests. |
| `npm run check` | The types, including every code sample in the README and docs. |
| `npm run test:pack` | The packed package, installed in a temporary project and run in a browser. |

To test another Three.js version, run `npm run test:pack -- 0.172.0`.

## Publish a release

Only the owner of the `@westinperry` scope on npm can do this. npm copies the files from your computer, not from GitHub.

First time only:

1. Create an account at [npmjs.com](https://www.npmjs.com/signup) with the username `westinperry`. The name before the slash in `@westinperry/companion` must be your username or a free organization you own.
2. Turn on two-factor authentication in the account settings.
3. Run `npm login`.

For each release:

1. Run all three checks above.
2. Set the new version with `npm version patch`. This also makes a commit and a tag. Skip this step for the first release, which is 0.1.0.
3. Push with `git push --follow-tags`. The npm page loads the README picture and links from GitHub.
4. Look at the list of files that npm will upload with `npm publish --dry-run`.
5. Run `npm publish`.

You can use a version number only once, even if you unpublish it. To fix a mistake, publish a new version.
