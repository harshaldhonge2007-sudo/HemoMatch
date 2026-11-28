# Reproducible Demonstration Scenarios (Scenarios A through F)

All test scenarios described below are seeded directly into `src/main/resources/data.sql` and can be reproduced live in the web application.

---

## Scenario A: Academic Set Intersection (D1–D5 Scope)

- **Objective:** Demonstrate pure Set Theory intersection on a deterministic textbook universe.
- **Input Data:**
  - Universe $D_{\text{demo}} = \{ D1, D2, D3, D4, D5 \}$
  - $D1$: O+, Pune, Available = true
  - $D2$: A+, Mumbai, Available = true
  - $D3$: B+, Pune, Available = **false**
  - $D4$: O+, Pune, Available = true
  - $D5$: AB+, Pune, Available = true
- **Predicate Subsets:**
  - $S_{\text{blood}}(O^+) = \{ D1, D4 \}$
  - $S_{\text{avail}} = \{ D1, D2, D4, D5 \}$
  - $S_{\text{city}}(\text{Pune}) = \{ D1, D3, D4 \}$
- **Set Operation:**
  $$\text{Result} = S_{\text{blood}}(O^+) \cap S_{\text{avail}} \cap S_{\text{city}}(\text{Pune})$$
- **Algorithm Execution:**
  1. $S_1 = S_{\text{blood}} \cap S_{\text{avail}} = \{ D1, D4 \} \cap \{ D1, D2, D4, D5 \} = \{ D1, D4 \}$
  2. $\text{Final} = S_1 \cap S_{\text{city}} = \{ D1, D4 \} \cap \{ D1, D3, D4 \} = \{ D1, D4 \}$
- **Expected Output:**
  - Result IDs: `{D1, D4}`.
  - Per-donor diagnostics:
    - $D2$: Excluded (fails blood group and city predicates).
    - $D3$: Excluded (fails availability predicate).
    - $D5$: Excluded (fails blood group predicate).

---

## Scenario B: Recipient with Multiple Compatible Available Donors

- **Objective:** Demonstrate one-to-many bipartite edges and universal recipient compatibility.
- **Input Data:**
  - Recipient **$R_{101}$**: Arjun Kapoor, Required Blood: **AB+**, City: **Pune**, Urgency: **HIGH**.
- **Discrete Math Formulation:**
  - AB+ is the Universal RBC Recipient:
    $$\text{Compatible Blood Groups} = \{ O^-, O^+, A^-, A^+, B^-, B^+, AB^-, AB^+ \}$$
- **Graph Edges Created:**
  - Donors in Pune: $D1$ (O+), $D4$ (O+), $D5$ (AB+), $D101$ (O+), $D102$ (A+), $D103$ (O-), $D109$ (B-).
  - All available donors with any compatible blood group connect to $R_{101}$.
- **Expected Output in UI:**
  - Multiple eligible edges displayed in green on the graph canvas.
  - Find Donors table shows all eligible donors ranked with same-city priority.

---

## Scenario C: Recipient with No Eligible Donor (Empty State & 1-Click Broaden Search)

- **Objective:** Demonstrate strict constraint enforcement yielding an empty set ($\emptyset$), followed by edge relaxation.
- **Input Data:**
  - Recipient **$R_{102}$**: Meera Bansal, Required Blood: **B-**, City: **Nashik**, Urgency: **CRITICAL**.
  - Compatible blood groups for B- are only **B-** and **O-**.
- **Execution in STRICT Mode:**
  - System checks for available B- or O- donors in Nashik.
  - Donor $D110$ is in Nashik, but is **AB-** (incompatible).
  - Eligible set: $E(R_{102}) = \emptyset$ (Cardinality = 0).
  - UI displays dedicated warning state: *"No Eligible Donors Found in Nashik (STRICT Mode)"* with a prominent button: **Broaden Search (Switch to PREFERRED Mode)**.
- **Execution in PREFERRED Mode:**
  - Constraints relaxed to include inter-city compatible donors:
    - $D103$ (O- in Pune)
    - $D106$ (O- in Mumbai)
    - $D109$ (B- in Pune)
  - Result: 3 inter-city donors become eligible, averting patient starvation.

---

## Scenario D: Donor Compatible by Blood Group but Unavailable

- **Objective:** Demonstrate that availability is an independent filter that is never bypassed by blood compatibility.
- **Input Data:**
  - Recipient **$R_{103}$**: Devendra More, Required Blood: **A-**, City: **Pune**.
  - Donor **$D107$**: Rahul Chavan, Blood: **A-**, City: **Pune**, Available: **FALSE**.
- **Discrete Math Formulation:**
  - $D107 \in S_{\text{blood}}(A^-) \land D107 \in S_{\text{city}}(\text{Pune})$
  - However, $D107 \notin S_{\text{avail}}$.
- **Expected Output:**
  - In Find Donors diagnostics, $D107$ is listed under **Exclusion Diagnostics** with reason:
    *"Biologically compatible, but donor is currently flagged as UNAVAILABLE."*
  - No edge $(D107, R_{103})$ is added to the bipartite graph.

---

## Scenario E: Cross-Blood Group Compatibility

- **Objective:** Demonstrate that recipients are safely matched with compatible donors of different blood groups.
- **Input Data:**
  - Recipient **$R_{104}$**: Sunita Jadhav, Required Blood: **A+**, City: **Pune**.
- **Biological Compatibility Relation:**
  - A+ can receive from: $\{ O^-, O^+, A^-, A^+ \}$.
- **Expected Output:**
  - Matched with donor $D101$ (O+) or $D103$ (O-).
  - UI clearly marks that while blood types differ, they are biologically compatible for red blood cell transfusion.

---

## Scenario F: Competing Recipients & Kuhn's Augmenting Path Reassignment

- **Objective:** Demonstrate how Kuhn's algorithm discovers an augmenting path to reassign an existing match when multiple recipients compete for limited donors.
- **Input Data:**
  - Recipient **$R_{105}$**: Rajesh Kadam (B+, Mumbai, Urgency: HIGH)
  - Recipient **$R_{106}$**: Fatima Shaikh (B+, Mumbai, Urgency: CRITICAL)
  - Available B+ donors in Mumbai: $D104$ and $D105$.
- **Augmenting Path Step-by-Step:**
  1. $R_{106}$ is processed first (higher urgency). Kuhn greedily matches $R_{106} \to D104$.
  2. $R_{105}$ arrives and also requires $D104$.
  3. Rather than leaving $R_{105}$ unmatched, Kuhn executes DFS from $R_{105}$:
     - Visits $D104$ (currently matched to $R_{106}$).
     - Recursively checks if $R_{106}$ has another candidate donor.
     - Finds free donor $D105$.
     - Augmenting path discovered: $R_{105} \to D104 \to R_{106} \to D105$.
  4. Kuhn inverts the path:
     - $R_{106}$ is reassigned to $D105$.
     - $R_{105}$ is matched to $D104$.
  5. Both recipients are matched! Maximum matching size $|M| = 2$.
- **Expected Output:**
  - Kuhn trace console displays:
    `"Discovered Augmenting Path for R105: R105 -> D104 -> R106 -> D105. Reassigned previous matches to maximize total cardinality."`
