# Product brief

## Product

**BuildProof** is an evidence-backed feasibility research agent for student AI project teams.

## Target user

A student or small hackathon team building an AI prototype with a fixed deadline, limited hardware, a small budget, and incomplete certainty about which architecture to use.

## Problem

Teams search blogs, papers, docs, and tutorials and get conflicting recommendations. Much of that guidance assumes different data, hardware, budgets, or timelines. Teams can spend valuable build time on an approach that is too costly, too slow, or too complex for their actual project.

## Job to be done

“When I have a technical decision for a student AI project, help me compare a few viable approaches against my constraints, show evidence on both sides, and tell me the smallest useful experiment to run next.”

## Product promise

Give the user a short decision brief grounded in retrieved evidence and their stated constraints. Make uncertainty visible. Do not present the brief as a guarantee that an architecture will succeed.

## Example

> We have 3,000 PDFs, a 16 GB laptop, no paid API budget, and 36 hours. Should we use RAG, fine-tuning, or basic search?

Expected output: one best-fit option, up to two alternatives, supporting and challenging evidence, unknowns, and one practical first experiment.

## In scope for MVP

- Technical approach decisions for student AI prototypes.
- Constraint-aware comparisons of up to three options.
- Research using provider APIs discovered through Produck.
- Evidence cards with source links and available metadata.
- A small validation experiment tied to the user's constraints.
- Required account sign-up/sign-in, demo use and browser-local demo saves after authentication, and explicit user-owned cloud saves for completed live briefs.

## Out of scope for MVP

- General purpose research across all domains.
- Medical, legal, financial, or other high-stakes recommendations.
- Automatically crawling arbitrary websites or bypassing access controls.
- Full-text access guarantees for academic papers.
- Team workspaces, collaborative sharing, and public profiles.
- Automatic deployment, code edits, or service purchases.

## Product success signals

- A user can submit a decision with a few constraints and understand the returned brief on first read.
- Each important claim links to an evidence item or is marked uncertain.
- The agent can explain which routes/providers it used and why.
- A user leaves with one concrete experiment they can run, not only a summary.
