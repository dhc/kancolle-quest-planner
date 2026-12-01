# Development workflow

The user has authorized Codex to handle implementation, verification, commits, pushes, and deployment for requested changes in this repository. Proceed through publication without asking for routine confirmation. Respect platform approval requirements and report concrete blockers.

- Inspect and preserve unrelated user changes.
- Run `npm run build` and verify relevant browser behavior before publishing UI changes.
- The deployment workflow is `.github/workflows/deploy.yml`; pushes to `main` deploy to GitHub Pages.
- Commit only task-related source changes. Do not commit generated `dist` output.
- Check remote updates before pushing. Never force push.
- Follow the deployed workflow to completion and verify the live site before claiming deployment succeeded.
- Give the user the live site link and explain any remaining limitations in Japanese.
- The live site is https://dhc.github.io/kancolle-quest-planner/ .
