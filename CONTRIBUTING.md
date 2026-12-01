# Contributing

1. Work on `main`, the only branch. There is no staging site.
2. Use Conventional Commits (`feat(games): add dusk`). Keep commits small and focused.
3. Run `pnpm check` before pushing. Database changes need a migration in `supabase/migrations` and pgTAP coverage in `supabase/tests`.
4. Push to `main`. CI tests on a local copy; Vercel builds and releases `main`.

Commit messages must not contain AI attribution (Co-Authored-By, "Generated with" and similar). A Husky hook and CI reject them.

New games follow `docs/GAME_BRIEF.md`.
