# BuildProof demo script

**Run time:** about 2 minutes 30 seconds
**Path:** one live decision from the workbench to its recommendation, evidence, and trace.

## 0:00–0:25 — Frame the problem

**Show:** Open the local workbench. Point out the decision field and optional project constraints.

**Say:** “Student teams often get conflicting advice that assumes more time, hardware, or budget than they have. BuildProof takes one technical decision and makes the evidence and trade-offs easier to inspect. Unknown constraints can stay blank.”

## 0:25–0:45 — Submit the decision

**Do:** In **Decision question**, enter `Should a student FAQ prototype start with BM25 or vector search?` Leave the optional fields blank. Click **Run live research** once and wait for the result.

**Say:** “I’m asking whether this FAQ prototype should start with keyword search or vector search. This sends one request to the local BuildProof API.”

## 0:45–1:25 — Read the recommendation

**Show:** The **Live research** header label and the recommendation. Point out the alternatives, benefits, and trade-offs.

**Say:** “The brief recommends starting with BM25 keyword search. Vector search and a hybrid approach remain alternatives, with their costs and trade-offs shown here. The brief is conditional because the evidence disagrees and the team's own query patterns have not been measured.”

## 1:25–2:00 — Inspect evidence

**Do:** Expand one Exa card and one OpenAlex card. Point to the provider, source metadata, link, and passage type.

**Say:** “These are the source records returned by the providers. Search highlights and research abstracts are partial evidence, not full-text access. Claim links connect the recommendation's supporting and challenging points to returned records.”

## 2:00–2:30 — Show the trace and next experiment

**Do:** Show **First experiment**, then the **Research trace**.

**Say:** “The next step is to measure BM25 on a small set of student questions, then try vector search if paraphrase misses show up. The trace shows the direct Exa and OpenAlex requests and the single FreeModel synthesis call. BuildProof uses those APIs directly. Its hosted Produck router is not connected.”

**Fallback:** If the live request fails, describe the visible provider error and stop the live walkthrough. You may separately choose **Load demo brief**, which is explicitly labeled demo data. Do not describe demo content as a live result.
