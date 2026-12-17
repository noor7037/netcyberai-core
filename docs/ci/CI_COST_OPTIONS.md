# CI cost options (GitHub Actions)

Checked on 17 Dec 2026. Rate used: 1 USD = 92.2 INR (open.er-api.com, 17 Dec 2026). The repository is public today, where Actions minutes are free; this page is the cost if it becomes private.

## 1. Minutes now and after the cut

Measured from `gh api repos/noor7037/netcyberai-core/actions/runs`, runs started 17 Nov to 17 Dec 2026 (800 runs). Minutes are `run_started_at` to `updated_at`, each run rounded up to a whole minute. All workflows are single-job, so this is close to the billed figure.

| Workflow | Runs / 30 days | Minutes / 30 days | Per run |
|---|---|---|---|
| checks, pull_request | 214 | 4,649 | 21.7 |
| checks, push to main | 86 | 1,966 | 22.9 |
| checks, push to other branches | 310 | 5,882 | 19.0 |
| indexnow (push to main) | 86 | 581 | 6.8 |
| android | 29 | 77 | 2.7 |
| uptime | 75 | 75 | 1.0 |
| **Total** | **800** | **13,230** | |

(Total of the table rows; the per-event split of `checks` is 12,497 minutes.)

What the PR changes:

- `checks` no longer runs on pushes to branches other than main. Those 310 runs (5,882 minutes) were the same code as the pull-request run. Saved: about 5,900 minutes.
- A new push cancels the older run of the same ref (concurrency). Saving not counted below, because it depends on how often pushes overlap.
- Changes that touch only `docs/**` or `*.md` skip `checks`. Not counted below.
- `indexnow` now works out first whether any sitemap date moved, and skips the wait (up to 15 minutes) and the submit when none did. Not counted below; the saving depends on how many merges move a page date.

**After the cut: about 7,300 minutes a month at most** (4,649 + 1,966 for checks, 581 indexnow, 77 android, 75 uptime). Docs-only skips, cancelled superseded runs and the indexnow skip lower it further; a realistic figure is 6,000 to 7,000. The table below uses 7,300 to stay on the safe side. A branch that has no pull request is no longer checked until it gets one.

## 2. The three options

Prices from GitHub's own pages (below). Included compute is, per GitHub, a dollar amount: Free $12, Pro and Team $18, which at $0.006 a Linux minute is 2,000 and 3,000 minutes. Overage is $0.006 per Linux 2-core minute.

| | Plan fee | Included | Overage on 13,230 min (before) | Overage on 7,300 min (after) | Monthly total, after the cut |
|---|---|---|---|---|---|
| (a) Private repo on GitHub Free | $0 | 2,000 min | 11,230 x $0.006 = $67.4 | 5,300 x $0.006 = $31.8 | **$31.8, about Rs 2,930** (before the cut: $67.4, Rs 6,210) |
| (b) GitHub Pro or Team, 1 user | $4 | 3,000 min | 10,230 x $0.006 = $61.4 | 4,300 x $0.006 = $25.8 | **$29.8, about Rs 2,750** (before: $65.4, Rs 6,030) |
| (c) Self-hosted runner on the founder's Mac | $0 | not used | $0 | $0 | **$0 GitHub charge; about Rs 100 to 300 of electricity** |

Notes:

- Team is $4 per user per month on the pricing page; each extra person adds $4 and the same 3,000 minutes are per account, not per person. Check the plan name on the page when buying.
- Overage needs a payment method on the account and a spending limit set by the founder. Without one, runs stop when the included minutes run out.
- macOS runners cost $0.062 a minute, ten times Linux. This workflow uses `ubuntu-latest`, so no macOS minutes are billed.

### (c) Self-hosted runner on the Mac

**GitHub fee.** GitHub announced a $0.002 per minute platform charge for self-hosted runners in private repositories, starting 1 Mar 2026. GitHub then postponed it, saying it is "to take time to re-evaluate our approach", with no new date. GitHub's billing page for Actions (checked 17 Dec 2026) lists self-hosted usage as free. So today there is no per-minute fee. It can come back. If it did, 7,300 minutes would be about $14.6 (Rs 1,350) a month, still less than (a) or (b).

**What it needs.**

- The Mac stays on, awake, online and logged in whenever someone pushes. When it sleeps, CI waits.
- Node 20, Python 3, git; for the android workflow also Java 21 and the Android SDK.
- One runner handles one job at a time. A 25-minute check means PRs queue behind each other. An Apple silicon Mac is probably faster than a 2-core GitHub runner, so each run may well be shorter.
- The workflows need `runs-on: [self-hosted, macOS, ARM64]` instead of `ubuntu-latest`, and the runner does not start from a clean machine each time, so a leftover file from one run can affect the next.

**Setup steps** (about an hour; not done in this PR).

1. Create a separate macOS user (or better, a macOS virtual machine, for example with Tart) used only for CI.
2. In GitHub: repository Settings, Actions, Runners, New self-hosted runner, macOS ARM64. Run the shown download and configure commands as that user.
3. Install it as a service (`./svc.sh install && ./svc.sh start`) so it starts at login, and stop the Mac from sleeping.
4. Change `runs-on` in the workflows to the runner labels, in a reviewed PR.

**Security risk.** A runner executes whatever code a pull request contains, on the founder's machine, with that user's access. A bad PR could read files, keys or the home network. Rules:

- Never use a self-hosted runner on a public repository: anyone can send a PR from a fork. Only do this after the repo is private.
- Only people the founder trusts may open PRs or push; set "Require approval for all outside collaborators".
- Run it in a throwaway VM or a separate macOS user with no access to the founder's files, keychain, SSH keys or cloud logins; give it no repository secrets beyond what the job needs.
- Keep the runner software updated (GitHub refuses jobs on old versions).

## 3. Recommendation, plainly

Do not decide anything about price until the repository is actually private; today it is public and costs nothing. The cut in this PR is worth merging either way: it removes about 5,900 minutes a month, the same code being checked twice.

If it goes private: take option (b), GitHub Team or Pro at $4 a month, and pay the small overage. It costs about Rs 2,750 a month after the cut, needs no setup, and nobody's Mac can be hurt by a bad pull request. Option (a) is nearly the same price (Rs 2,930) with no fee, so pick it if the founder prefers not to add a plan. Option (c) saves that money, but only while GitHub keeps self-hosted runners free, and it adds a security job and a machine that must stay on. It is worth doing only if the bill grows, and only inside a virtual machine.

Sources (all read on 17 Dec 2026):

- https://github.com/pricing (Free 2,000 min, Team $4 per user and 3,000 min)
- https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions (included compute in dollars, $0.006 Linux overage, self-hosted listed as free)
- https://docs.github.com/en/billing/reference/actions-runner-pricing (per-minute rates; Linux 2-core $0.006, macOS $0.062)
- https://github.com/resources/insights/2026-pricing-changes-for-github-actions (self-hosted $0.002 per minute charge postponed, no new date)
