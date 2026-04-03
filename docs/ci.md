# CI Pipeline Documentation

## What is CI?

CI (Continuous Integration) runs tests automatically whenever code is pushed to GitHub.

## What Kiray's CI Does

| Step | What happens                      |
| ---- | --------------------------------- |
| 1    | Code is checked out               |
| 2    | Node.js 20 is installed           |
| 3    | Dependencies are installed (pnpm) |
| 4    | Linting runs (ESLint)             |
| 5    | Tests run (Jest)                  |

## When Does CI Run?

- On every push to `main` branch
- On every push to `feature/*` branches
- On every pull request to `main`

## How to See Results

1. Go to GitHub repository
2. Click **Actions** tab
3. Click on the workflow run
4. View each step's output

## Future: CD (Continuous Deployment)

CD will be added later to automatically deploy to AWS after tests pass.
