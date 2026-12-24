---
name: review-pass
description: Run a requested Loktore Doctor foundation, feature, crosscutting, consolidation or remediation review.
---

# Loktore Doctor review pass

Read AGENTS.md, the engineering handbook, REVIEW_STATUS.md and the relevant feature tests. Follow the requested scope. Use the map below for a chunk ID or resolve a feature by its name. Refresh the map with repo-map-prompt.md when paths change.

| ID | Pass | Scope |
| --- | --- | --- |
| C-01 | foundation | Expo config, native projects, startup, route guards |
| C-02 | foundation | Core API, query cache, retry, connectivity |
| C-03 | foundation | Redux, session lifecycle, storage, privacy and logging |
| C-04 | foundation | Theme, shared controls, localization, accessibility |
| C-05 | feature | Intro, authentication, password reset, external links |
| C-06 | feature | Dashboard, provider, centers, invitations and settings |
| C-07 | feature | Appointments and schedule |
| C-08 | feature | Patients and prescriptions |
| C-09 | feature | Notifications, background tasks, tap routing |
| C-10 | feature | Earnings and other signed-in routes |
| C-11 | crosscutting | Session changes, cache isolation, data retention and permissions |
| C-12 | crosscutting | Layout, performance, offline recovery, CI and release readiness |

- Foundation reviews trace dependencies and affected callers. Feature reviews trace interactions through hooks, service, errors and recovery. Crosscutting reviews follow the same invariant across multiple flows.
- Consolidation deduplicates existing findings by root cause and lists unresolved risks with source IDs. Remediation addresses only requested clusters, adds regression tests and records before and after verification.
- Each finding needs a stable ID, severity, confidence, status, file and line, evidence, impact, proposed fix, regression risk and validation. Label missing evidence explicitly. Do not count untested areas as passing.
- For a requested report, write a self-contained accessible dark HTML file under reviews/ using review-ID-mode.html. Include scope, findings ordered by severity, checks performed, limitations and an escaped JSON summary with stable IDs. Escape source excerpts. Omit secrets and patient data. Review an existing report before replacing it.
- Update REVIEW_STATUS.md for changed dispositions. Keep findings from sibling apps separate. Never publish reports automatically.
