# Discrete Mathematics Theory, Worked Examples & Viva Guide

This document is prepared specifically for a second-year engineering student preparing for a Discrete Mathematics course viva and project defense.

---

## 1. Set Theory Foundations

### 1.1 Universe and Subsets
- **Universe ($D$):** The set of all registered blood donors in the system:
  $$D = \{ d_1, d_2, \dots, d_n \}$$
- **Predicate Subsets:** Subsets are formed by selecting elements that satisfy a predicate $P(d)$:
  $$S = \{ d \in D \mid P(d) \}$$
  - Blood Group Subset: $S_{\text{blood}} = \{ d \in D \mid \text{bloodGroup}(d) = g \}$
  - Availability Subset: $S_{\text{avail}} = \{ d \in D \mid \text{available}(d) = \text{true} \}$
  - City Subset: $S_{\text{city}} = \{ d \in D \mid \text{city}(d) = c \}$

### 1.2 Mathematical Set Operations
1. **Intersection ($\cap$):** Logical AND ($\land$)
   $$A \cap B = \{ x \mid x \in A \land x \in B \}$$
2. **Union ($\cup$):** Logical OR ($\lor$)
   $$A \cup B = \{ x \mid x \in A \lor x \in B \}$$
3. **Relative Complement / Difference ($\setminus$):** Logical NOT ($\land \neg$)
   $$A \setminus B = \{ x \mid x \in A \land x \notin B \}$$

### 1.3 Implementation via Java `HashSet`
- In Java, `java.util.HashSet` stores elements backed by a hash table (`HashMap`).
- Average time complexity for insertion, lookup, and deletion is $O(1)$.
- In our implementation, all operations use **defensive copying** so original sets are never mutated:
  ```java
  // Intersection without mutating setA or setB:
  Set<T> copyA = new HashSet<>(setA);
  copyA.retainAll(setB); // O(|A|) average

  // Union:
  Set<T> unionSet = new HashSet<>(setA);
  unionSet.addAll(setB); // O(|B|) average

  // Difference:
  Set<T> diffSet = new HashSet<>(setA);
  diffSet.removeAll(setB); // O(|A|) average
  ```

---

## 2. Graph Theory Foundations

### 2.1 Bipartite Graphs
A graph $G = (V, E)$ is **bipartite** if its vertex set $V$ can be partitioned into two disjoint and independent sets $V_1$ and $V_2$ such that every edge in $E$ connects a vertex in $V_1$ to a vertex in $V_2$:
$$V = D \cup R, \quad D \cap R = \emptyset$$
$$E \subseteq \{ (d, r) \mid d \in D, r \in R \}$$
No edge exists between two donors ($D \times D$) or between two recipients ($R \times R$). A bipartite graph contains no odd-length cycles.

### 2.2 Graph Representations
| Representation | Space Complexity | Edge Lookup $(u, v)$ | Iterating Neighbors | Best Used For |
| :--- | :--- | :--- | :--- | :--- |
| **Adjacency List** | $O(V + E)$ | $O(\text{deg}(u))$ | $O(\text{deg}(u))$ | Sparse graphs (e.g., our matching system) |
| **Adjacency Matrix** | $O(V^2)$ | $O(1)$ | $O(V)$ | Dense graphs or algebraic graph analysis |

In our system, both representations are generated from live database relations.

### 2.3 Graph Traversal: BFS vs DFS
- **Breadth-First Search (BFS):**
  - Explores vertices level-by-level using a FIFO Queue.
  - Computes shortest path (in terms of edge count) from source.
  - In our bipartite graph, BFS levels alternate strictly: Level 0 (Recipient) $\to$ Level 1 (Donors) $\to$ Level 2 (Recipients) $\to \dots$
  - Time Complexity: $O(V + E)$.
- **Depth-First Search (DFS):**
  - Explores deep branches recursively using a LIFO Stack or recursion.
  - Time Complexity: $O(V + E)$.
- **CRITICAL DISTINCTION (Traversal vs Matching):**
  - Graph traversal simply checks **reachability and connectivity**.
  - A traversal does **NOT** find an optimal or maximum matching. Two recipients may both be reachable from a single donor, but in a valid matching, each donor can donate to at most one recipient.

---

## 3. Maximum Bipartite Matching & Kuhn's Algorithm

### 3.1 Terminology & Definitions
- **Matching ($M \subseteq E$):** A subset of edges such that no two edges share a common vertex ($\forall e_1, e_2 \in M, e_1 \cap e_2 = \emptyset$).
- **Free / Unmatched Vertex:** A vertex not incident to any edge in $M$.
- **Alternating Path:** A path whose edges alternate between edges not in $M$ ($E \setminus M$) and edges in $M$.
- **Augmenting Path:** An alternating path that starts and ends at **free (unmatched)** vertices.
- **Berge's Lemma:** A matching $M$ is maximum if and only if the graph contains **no augmenting path** with respect to $M$.

### 3.2 Kuhn's Algorithm Mechanics
Kuhn's algorithm is a DFS-based method that finds a maximum matching:
1. Initialize matching $M = \emptyset$.
2. For each recipient $r \in R$:
   - Run DFS to find an augmenting path starting at $r$.
   - If an augmenting path $P = r \to d_1 \to r_1 \to d_2$ is found:
     - "Flip" the edges along $P$: match $(r, d_1)$, reassign $r_1$ to $d_2$.
     - The matching size $|M|$ increases by 1.
3. If no augmenting path can be found for $r$, $r$ remains unmatched.
4. When all recipients have been processed, the resulting matching $M$ is guaranteed to be maximum.

### 3.3 Complexity Analysis
- **Kuhn's Algorithm:**
  - In the worst case, DFS runs for each of the $|R|$ recipients, traversing up to $O(E)$ edges.
  - Time Complexity: $O(V \cdot E)$.
  - Space Complexity: $O(V + E)$.
- **Hopcroft–Karp Algorithm (Implemented Extension):**
  - Runs BFS from free donors to build shortest-augmenting-path layers, then DFS along layer-increasing edges only to augment a maximal set of vertex-disjoint shortest paths simultaneously.
  - Time Complexity: $O(E \sqrt{V})$, Space Complexity: $O(V + E)$.
  - Benchmarked deterministically via `GET /api/matching/benchmark` against Kuhn's algorithm.

### 3.4 Weighted Bipartite Matching, Distance Decay & Hall/König Theorems (Implemented Extensions)
- **Distance Decay (`CityDistanceService`):**
  - Uses a symmetric offline road-distance lookup table (`src/main/resources/city-distances.json`) with optional `maxKm` filtering (default `250 km` in `PREFERRED` mode) and exponential decay $P(d, r) = \exp(-\text{km} / \tau)$ ($\tau = 150\text{ km}$ default).
- **Hungarian (Kuhn–Munkres) Weighted Matching ($O(n^3)$):**
  - Edge weight $W(d,r) = \alpha \cdot U(r) + \beta \cdot S(d) + \gamma \cdot P(d,r)$, where $U(r) \in \{100, 60, 30, 10\}$ is urgency, $S(d) = 1 - (|\text{compatible recipient groups}| - 1)/7$ preserves universal donors (`O-` $= 0$, `AB+` $= 1$), and $P(d,r)$ is proximity decay (defaults $\alpha=1.0, \beta=30, \gamma=40$).
  - Enforces a two-level **cardinality-first** objective by adding a dominant constant $M_{\text{card}}$ to every feasible edge on a padded $n \times n$ matrix, guaranteeing $|M_{\text{Hungarian}}| = |M_{\text{Kuhn}}| = |M_{\text{HK}}|$ while maximizing total weight via LP dual potentials $(u, v)$.
- **Hall's Marriage Theorem & König's Theorem (`HallTheoremExplainer`):**
  - For every unmatched patient $r_0$, alternating-path reachability constructs a witness subset $S \subseteq R$ and neighborhood $N(S) \subseteq D$ satisfying $|N(S)| = |S| - 1 < |S|$.
  - König's minimum vertex cover $C = (R \setminus Z_R) \cup (D \cap Z_D)$ satisfies $|C| = |M|$.

---

## 4. Worked Example: From Set Predicates to Graph Edges

Suppose we have recipient **$R_{101}$** (Required Blood Group: **AB+**, City: **Pune**) and donors:
- $D_1$: O+, Pune, Available
- $D_2$: A+, Mumbai, Available
- $D_3$: B+, Pune, **Unavailable**
- $D_4$: O+, Pune, Available

**Step 1: Set Theory Filtering (STRICT Mode)**
- $S_{\text{blood}} = \{ d \in D \mid \text{isCompatible}(d.\text{blood}, \text{AB+}) \} = \{ D_1, D_2, D_3, D_4 \}$
- $S_{\text{avail}} = \{ d \in D \mid d.\text{available} = \text{true} \} = \{ D_1, D_2, D_4 \}$
- $S_{\text{city}} = \{ d \in D \mid d.\text{city} = \text{Pune} \} = \{ D_1, D_3, D_4 \}$
- Eligible Set $E(R_{101}) = S_{\text{blood}} \cap S_{\text{avail}} \cap S_{\text{city}} = \{ D_1, D_4 \}$.

**Step 2: Bipartite Graph Edges**
- The elements of $E(R_{101})$ directly become incident edges in bipartite graph $G$:
  $$\text{Edges incident to } R_{101} = \{ (D_1, R_{101}), (D_4, R_{101}) \}$$
- Notice that $D_3$ has no edge because $D_3 \notin S_{\text{avail}}$, and $D_2$ has no edge in STRICT mode because $D_2 \notin S_{\text{city}}$.

---

## 5. 20 Viva Questions and Concise Model Answers

**Q1: What makes a problem suitable for Discrete Mathematics?**  
*Answer:* Discrete Mathematics deals with distinct, countable, and separated structures (sets, graphs, relations, integers) rather than continuous real numbers or calculus. Modeling distinct donors, blood groups, and pairwise compatibility relations is a textbook discrete structure.

**Q2: What is the formal definition of a relation in set theory?**  
*Answer:* A binary relation $R$ from set $A$ to set $B$ is a subset of the Cartesian product $A \times B$ ($R \subseteq A \times B$). Here, blood compatibility is a relation $R_{\text{comp}} \subseteq \text{BloodGroup} \times \text{BloodGroup}$.

**Q3: Is the blood compatibility relation symmetric?**  
*Answer:* No. For example, $(O^+, A^+) \in R_{\text{comp}}$ (O+ can donate to A+), but $(A^+, O^+) \notin R_{\text{comp}}$ (A+ cannot donate to O+). Therefore, the relation is non-symmetric.

**Q4: Is the blood compatibility relation transitive?**  
*Answer:* Yes, RBC compatibility is transitive. If blood type $A$ can donate to $B$, and $B$ can donate to $C$, then $A$ can donate to $C$.

**Q5: Why did you use `HashSet` instead of `ArrayList` for set operations?**  
*Answer:* `HashSet` guarantees uniqueness of elements and provides $O(1)$ average time complexity for containment checks (`contains`), whereas `ArrayList` takes $O(n)$ time.

**Q6: What is a defensive copy and why is it essential in set operations?**  
*Answer:* A defensive copy duplicates an existing collection before applying mutative methods like `retainAll()` or `removeAll()`. This ensures original data sets are not corrupted or altered.

**Q7: What is the mathematical definition of a bipartite graph?**  
*Answer:* A graph $G = (V, E)$ where the vertex set $V$ can be partitioned into two disjoint sets $V_1$ and $V_2$ ($V_1 \cap V_2 = \emptyset$, $V_1 \cup V_2 = V$) such that every edge connects a vertex in $V_1$ to a vertex in $V_2$.

**Q8: Can a bipartite graph contain an odd cycle (e.g., triangle)?**  
*Answer:* No. By theorem, a graph is bipartite if and only if it contains no odd-length cycles.

**Q9: What is an adjacency list and why is it preferred over an adjacency matrix here?**  
*Answer:* An adjacency list represents a graph as a map of vertices to lists of adjacent neighbors. It consumes $O(V + E)$ space compared to $O(V^2)$ for a matrix, which is much more memory efficient for sparse graphs.

**Q10: What is a matching in graph theory?**  
*Answer:* A matching $M \subseteq E$ is a set of pairwise non-adjacent edges; that is, no two edges share a common vertex.

**Q11: What is a maximum matching versus a maximal matching?**  
*Answer:* A **maximal matching** is a matching that cannot be enlarged by adding any single edge without violating the matching property. A **maximum matching** is a matching of the maximum possible cardinality among all possible matchings. Every maximum matching is maximal, but not every maximal matching is maximum.

**Q12: State Berge's Lemma.**  
*Answer:* A matching $M$ in a graph $G$ is a maximum matching if and only if there is no augmenting path in $G$ with respect to $M$.

**Q13: What is an augmenting path?**  
*Answer:* An alternating path with respect to matching $M$ that starts and ends at distinct unmatched (free) vertices.

**Q14: How does Kuhn's algorithm increase the size of a matching?**  
*Answer:* When Kuhn's algorithm finds an augmenting path, it reverses the status of all edges along that path (unmatched edges become matched, and matched edges become unmatched). Because an augmenting path begins and ends with unmatched edges, this operation increases the matching size by exactly 1.

**Q15: What is the time complexity of Kuhn's algorithm?**  
*Answer:* $O(V \cdot E)$, where $V$ is the number of vertices and $E$ is the number of eligible edges.

**Q16: Can BFS or DFS alone compute a maximum bipartite matching?**  
*Answer:* No. Standard BFS and DFS only explore reachability and connectivity. They do not maintain the independent edge constraint or reassign existing matches.

**Q17: Why did you implement both STRICT and PREFERRED location modes?**  
*Answer:* To separate medical compatibility from logistic feasibility. STRICT mode enforces same-city matching, while PREFERRED mode demonstrates inter-city edge relaxation to prevent recipient starvation.

**Q18: What is the theoretical advantage of the Hopcroft–Karp algorithm over Kuhn's algorithm?**  
*Answer:* Hopcroft–Karp searches for multiple shortest augmenting paths simultaneously in phases using BFS followed by DFS, reducing time complexity from $O(V \cdot E)$ to $O(E \sqrt{V})$.

**Q19: How did you verify the Academic Demo Scenario A?**  
*Answer:* We seeded donors D1–D5 so that $O^+ = \{D1, D4\}$, $\text{Available} = \{D1, D2, D4, D5\}$, and $\text{Pune} = \{D1, D3, D4\}$. Computing the set intersection $O^+ \cap \text{Available} \cap \text{Pune}$ yields strictly $\{D1, D4\}$.

**Q20: Why is urgency prioritization in this project called a heuristic?**  
*Answer:* Ordering recipients by urgency before running Kuhn's algorithm influences which recipients receive priority when donors are scarce, but it does not change the maximum cardinality $|M|$ of the matching.

**Q21: How do Hopcroft–Karp's BFS and DFS phases differ from Kuhn's algorithm?**  
*Answer:* Kuhn runs a full $O(E)$ DFS per recipient, whereas Hopcroft–Karp builds shortest augmenting-path layers once per phase via BFS from free donors and then uses DFS on layer-increasing edges only to augment vertex-disjoint shortest paths simultaneously.

**Q22: Why does Hopcroft–Karp achieve $O(E\sqrt{V})$ time?**  
*Answer:* Shortest augmenting path length strictly increases each phase. After $\sqrt{V}$ phases, any remaining augmenting paths have length $\ge \sqrt{V}$ and are vertex-disjoint, leaving at most $\sqrt{V}$ more paths—bounding total phases to $O(\sqrt{V})$ at $O(E)$ work per phase.

**Q23: How does the Hungarian algorithm use LP duality?**  
*Answer:* It maintains dual potentials $u_i$ and $v_j$ satisfying $u_i + v_j \le c_{ij}$. By complementary slackness, when a full assignment uses only tight edges ($c_{ij} - u_i - v_j = 0$), it is provably optimal.

**Q24: What are reduced costs in the Hungarian method?**  
*Answer:* Reduced cost is $c_{ij} - u_i - v_j \ge 0$. Edges with zero reduced cost form the equality subgraph; dual shifts by $\delta = \min \text{slack}$ introduce new zero-cost edges until a complete assignment is found.

**Q25: Why is cardinality-first weighting used instead of pure weight-first matching?**  
*Answer:* Pure weight-first could match one high-weight pair and leave two patients unmatched. Adding a dominant constant $M_{\text{card}}$ to real edges guarantees maximum cardinality $|M|$ first, and maximizes $W(d,r)$ only among maximum-cardinality matchings.

**Q26: Why does donor scarcity $S(d)$ score O- as 0 and AB+ as 1?**  
*Answer:* $S(d) = 1 - (|\text{compatible groups}| - 1)/7$ rewards preserving universal donors (`O-`, compatible with all 8 groups $\to 0$) by preferring narrower donors (`AB+` $\to 1$) whenever a recipient can safely use them.

**Q27: State Hall's Marriage Theorem and how the deficiency witness $S$ is found.**  
*Answer:* A matching covering $R$ exists iff $|N(S)| \ge |S|$ for all $S \subseteq R$. Starting alternating-path BFS from an unmatched patient $r_0$ collects $S$ and $N(S)$ where every donor in $N(S)$ matches into $S \setminus \{r_0\}$, yielding $|N(S)| = |S| - 1 < |S|$.

**Q28: State König's Theorem.**  
*Answer:* In any bipartite graph, the size of a maximum matching $|M|$ equals the size of a minimum vertex cover $|C|$, constructed here as $C = (R \setminus Z_R) \cup (D \cap Z_D)$ where $Z$ is reachable via alternating paths from unmatched recipients.

**Q29: How does exponential distance decay $P(d,r) = \exp(-\text{km}/\tau)$ work?**  
*Answer:* Same-city pairs (`0 km`) score `1.0`, while inter-city pairs decay smoothly toward `0` as road distance grows relative to $\tau$ (`150 km` default), favoring shorter transit inside `maxKm`.

**Q30: Why use a static `city-distances.json` lookup table instead of an external routing API?**  
*Answer:* An offline symmetric table guarantees deterministic unit tests, zero external network dependencies, zero API latency, and strict reproducibility during academic evaluation.

---

## 6. Implemented Advanced Extensions & Remaining System Limitations

1. **Implemented Academic Extensions:** Hopcroft–Karp $O(E\sqrt{V})$ matching & deterministic benchmark, offline road-distance decay (`city-distances.json`, `maxKm`), cardinality-first Hungarian $O(n^3)$ weighted matching, and Hall/König diagnostics.
2. **Academic Antigen Scope:** The system models red blood cell ABO/Rh surface antigens only and does not verify minor antigens (Kell, Duffy) or laboratory crossmatching.
3. **Table-Based Inter-City Distances:** Road distances are approximate city-to-city table entries rather than turn-by-turn GPS routing.

---

## 7. Future Scope (Not Implemented in this Academic Demo)

1. **Real-time Live Donor Availability:** Webhooks or mobile push pings to confirm active donor readiness.
2. **Live Geospatial Routing:** Integration with OpenStreetMap / real-time traffic APIs for hospital-to-donor transit minutes.
3. **Emergency Broadcast System:** Automatic SMS/Email notification dispatch upon high-urgency recipient registration.
4. **Blood Bank Inventory Integration:** Direct API sync with regional blood bank cold storage units.
5. **Role-Based Access Control (RBAC) & Patient Privacy:** HIPAA/GDPR compliant authentication and encryption for patient data.
