# Publishing @fanoutrelay/mcp

This repository is the public source for the npm package `@fanoutrelay/mcp`.

Do not store an `NPM_TOKEN` for later releases. After the first npm publish, use GitHub Actions with Trusted Publishing (OIDC) and provenance.

Nothing in this document publishes a package by itself. The account owner must complete the first npm publish with a passkey.

## First npm publish (passkey)

The first publish of a new npm package cannot use Trusted Publishing. The npm account that owns the `@fanoutrelay` scope must publish once from a trusted machine and confirm with a passkey.

1. Sign in to npm as the owner of the `@fanoutrelay` organization.
2. From the repository root, after tests pass:

```bash
npm ci
npm test
npm publish --access public
```

3. Confirm the package exists at https://www.npmjs.com/package/@fanoutrelay/mcp

The first local publish does not generate provenance. Later releases from GitHub Actions generate provenance because the workflow passes `--provenance`.

## Configure npm Trusted Publishing

After the first publish, open the package on npmjs.com:

1. Open **Settings → Trusted publishing**.
2. Add a GitHub Actions publisher:
   - Organization or user: `fanoutrelay`
   - Repository: `fanoutrelay-mcp`
   - Workflow filename: `publish.yml`
   - Environment: leave empty
3. Do not add an `NPM_TOKEN` secret to the GitHub repository.

Later releases:

```bash
git tag v0.1.1
git push origin v0.1.1
```

The `.github/workflows/publish.yml` workflow requests an OIDC token (`id-token: write`) and runs `npm publish --provenance --access public`. The workflow uses Node 24, which includes npm 11.5.1 or later as required for Trusted Publishing (OIDC).

## Checklist

- [ ] Push this repository to `fanoutrelay/fanoutrelay-mcp`
- [ ] First npm publish of `@fanoutrelay/mcp` with the owner passkey
- [ ] Add the npm Trusted Publisher for `publish.yml`
- [ ] Tag later versions only after Trusted Publishing is configured
