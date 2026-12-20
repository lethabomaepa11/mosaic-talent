# Career progression roadmap and mentor eligibility

The Profile Learning Path shows a career roadmap using the existing gamification summary API. Reward points, badges and numeric levels are preserved. Career stages describe increasing responsibility and have cumulative requirements based on persisted evidence.

| Stage | Points | Completed projects | Teammate reviews | Projects with positive feedback | Completed as lead |
| --- | ---: | ---: | ---: | ---: | ---: |
| Trainee | 0 | 0 | 0 | 0 | 0 |
| Junior | 100 | 1 | 0 | 0 | 0 |
| Intermediate | 250 | 2 | 2 | 1 | 0 |
| Senior | 500 | 3 | 4 | 2 | 0 |
| Lead | 750 | 4 | 6 | 3 | 1 |
| Mentor | 1000 | 5 | 8 | 4 | 2 |

These are initial product thresholds. The career progression summary is computed from existing tenant-scoped reward events and peer review records. Completed projects count once per project, provided there is a persisted completion reward. Completed reviews count unique project/teammate pairs and exclude early reviews and self-reviews. Positive feedback counts distinct projects with a completed received peer review rated at least 8 out of 10 using the existing peer rating scale. These values are recalculated from current evidence, so a change to a review can affect eligibility.

The roadmap identifies the current and next stage, lists requirements and suggests a next practice action. The numeric point level remains independent from the evidence-based stage. The future role-based 0–5 rubric and industry readiness report remain tracked in #158 and #160. This feature supplies foundational progression evidence for #159 and the mentoring portion of #166.

Project owners and leads can assign mentor status only to a member who has earned the Mentor milestone. An existing mentor retains their assignment and can still be removed by a project lead. The existing project feedback interface labels mentor feedback. No new schema or migration is required.

The tests cover points alone being insufficient, distinct completed projects and review evidence, the mentor threshold, ineligible mentor assignment, the profile roadmap and responsive layouts.
