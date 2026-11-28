# 2–3 Minute Presentation Script (Project Defense & Viva)

**Project Title:** Blood Donation Matching System — Using Set Theory and Graph Theory  
**Course:** Discrete Mathematics  
**Target Duration:** ~2 minutes 45 seconds  

---

### [0:00 - 0:30] Introduction & Problem Statement
> "Respected examiners and professors, good morning.
> 
> In acute medical emergencies, finding a compatible blood donor is a critical challenge. However, matching a donor to a patient is not merely a database lookup—it involves complex constraints including biological red blood cell compatibility, real-time donor availability, geographic proximity, and competing patient requests.
> 
> Rather than relying on black-box heuristics or machine learning, our project, **HemoMatch**, demonstrates that this real-world challenge is fundamentally an applied **Discrete Mathematics** problem that can be rigorously solved using **Set Theory** and **Bipartite Graph Matching**."

---

### [0:30 - 1:15] Mathematical Approach (Set Theory & Graph Theory)
> "Our solution is built on two core mathematical pillars:
> 
> First, in **Set Theory**, we model the universe of donors $D$. When a patient requires blood, we define characteristic subsets based on predicates: $S_{\text{blood}}$, $S_{\text{avail}}$, and $S_{\text{city}}$. The eligible donor set is computed using set intersection:
> $$E(R) = S_{\text{blood}} \cap S_{\text{avail}} \cap S_{\text{city}}$$
> In our code, these are evaluated using Java `HashSet` structures on defensive copies, guaranteeing mathematical immutability.
> 
> Second, in **Graph Theory**, we formulate the problem as a **Bipartite Graph** $G = (V, E)$, where $V = D \cup R$ and $D \cap R = \emptyset$. Edges exist only between eligible donors and recipients.
> 
> To assign donors to patients optimally when donors are scarce, we implement **Kuhn's Augmenting Path Algorithm**. Based on **Berge's Lemma**, a matching is maximum if and only if there is no augmenting path. Kuhn's algorithm iteratively discovers alternating paths in $O(V \cdot E)$ time and reassigns previous matches to maximize total lives saved."

---

### [1:15 - 2:00] Implementation & Academic Demo
> "We implemented this system using **Java 17**, **Spring Boot**, and a clean, responsive frontend using vanilla HTML5, CSS3, and `vis-network` for interactive graph visualization.
> 
> To verify our theory, we designed **Academic Demo Scenario A** on a fixed universe $D_1$ to $D_5$. Under predicates $O^+$, Available, and Pune, the system computes $O^+ \cap \text{Available} \cap \text{Pune} = \{D_1, D_4\}$—and our UI displays the exact mathematical truth table.
> 
> When multiple recipients compete for limited donors—such as in Scenario F—our Kuhn matching console shows the live augmenting path:
> $$R_{105} \to D_{104} \to R_{106} \to D_{105}$$
> It reassigns earlier assignments so that both critical patients are covered."

---

### [2:00 - 2:45] Results & Conclusion
> "To ensure rigorous quality:
> - We wrote **91 automated JUnit 5 tests**, covering all 64 blood compatibility pairs, set immutability, graph structures, Kuhn augmenting paths, and REST API validation. Every single test passes.
> - We verified the full application live in the browser, testing all 10 views from the interactive bipartite network to strict location relaxation.
> 
> In conclusion, this project proves how foundational Discrete Mathematics concepts learned in the classroom—sets, binary relations, bipartite graphs, and augmenting paths—directly solve high-impact, real-world allocation problems with mathematical precision and provable optimality.
> 
> Thank you, and I am now ready for your questions."

---

### Quick Examiner Q&A Cheat-Sheet

| Likely Question | 10-Second Anchor Answer |
| :--- | :--- |
| *Why Kuhn's instead of BFS traversal?* | "BFS only explores connectivity; it does not maintain disjoint edges or discover augmenting paths to maximize matching cardinality." |
| *Why use defensive copies for sets?* | "`retainAll()` in Java mutates the collection in place. Defensive copies preserve the original sets for further queries." |
| *What is the time complexity?* | "$O(V \cdot E)$ for Kuhn's algorithm, with $O(E \sqrt{V})$ achievable via Hopcroft–Karp as future scope." |
| *Does urgency affect max matching size?* | "No. Urgency ordering is a heuristic that prioritizes who gets matched, but the total number of matched pairs $|M|$ remains invariant." |
