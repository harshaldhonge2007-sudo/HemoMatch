# Test Plan & Verification Strategy

## 1. Testing Philosophy & Standards

This project follows an exhaustive testing strategy designed to validate both theoretical mathematical correctness and software reliability:
- **Zero Mocking of Core Algorithms:** `BloodCompatibilityService`, `SetTheoryService`, `GraphService`, and `MatchingService` are tested using real Java collections and mathematical inputs.
- **Defensive Immutability Verification:** Tests explicitly assert that original input sets are not mutated when running set operations.
- **Deterministic Edge Cases:** Tests verify boundary conditions including empty graphs, disjoint graphs, universal donors/recipients, competing requests, and augmenting path reassignments.

---

## 2. Test Suite Breakdown

### A. Blood Compatibility Matrix Tests (`BloodCompatibilityServiceTest`)
- **Total Tests:** 69
- **Coverage:**
  - Complete $8 \times 8 = 64$ pairwise Cartesian product combinations ($d \in \text{BloodGroup}, r \in \text{BloodGroup}$).
  - Universal donor properties of O-.
  - Universal recipient properties of AB+.
  - Restricted donor property of AB+ (can donate only to AB+).
  - Restricted recipient property of O- (can receive only from O-).
  - Immutability of compatibility relation rule sets.

### B. Set Theory & Academic Demo Tests (`SetTheoryServiceTest`)
- **Total Tests:** 4
- **Coverage:**
  - Set Intersection ($A \cap B$) correctness and original set immutability.
  - Set Union ($A \cup B$) correctness and original set immutability.
  - Set Difference ($A \setminus B$) correctness and original set immutability.
  - **Scenario A Academic Demo Verification:** Seeds $D_1$ to $D_5$ and asserts that $O^+ \cap \text{Available} \cap \text{Pune} = \{D1, D4\}$ with complete pass/fail filter truth tables.

### C. Graph Theory & Traversal Tests (`GraphServiceTest`)
- **Total Tests:** 4
- **Coverage:**
  - Bipartite node separation ($V = D \cup R$).
  - STRICT vs PREFERRED edge filtering based on location.
  - Adjacency list construction.
  - Adjacency matrix symmetry ($M[u][v] = M[v][u]$) and correctness.
  - Breadth-First Search (BFS) level rings and bipartite alternation.
  - Depth-First Search (DFS) reachability and connectivity exploration.

### D. Kuhn's Maximum Bipartite Matching Tests (`MatchingServiceTest`)
- **Total Tests:** 3
- **Coverage:**
  - **Augmenting Path Rearrangement:** Recipient $R_1$ is greedily matched to $D_1$. When $R_2$ (which can *only* take $D_1$) arrives, Kuhn triggers an augmenting path $R_2 \to D_1 \to R_1 \to D_2$, reassigning $R_1 \to D_2$ and matching $R_2 \to D_1$. Asserts maximum matching size $= 2$.
  - **Competing Recipients:** Two recipients competing for a single available donor. Asserts one is matched, one is reported unmatched, and clinical urgency ordering prioritizes the CRITICAL patient.
  - **Location Feasibility Modes:** Asserts that an inter-city donor is excluded in STRICT mode (size $= 0$) but matched in PREFERRED mode (size $= 1$).

### E. JPA Persistence Tests (`RepositoryPersistenceTest`)
- **Total Tests:** 2
- **Coverage:**
  - `Donor` entity lifecycle: save, find by ID, update fields, toggle availability, and delete.
  - `Recipient` entity lifecycle: save, search by urgency, and delete.
  - Uses Spring Boot `@DataJpaTest` with H2 MySQL compatibility mode.

### F. REST API & Exception Handling Tests (`DonorControllerTest` & `RecipientControllerTest`)
- **Total Tests:** 9
- **Coverage:**
  - `POST /api/donors` success (`201 Created`).
  - `POST /api/donors` duplicate ID rejection (`409 Conflict`).
  - `POST /api/donors` input validation failure (`400 Bad Request`).
  - `GET /api/donors/{id}` non-existent ID (`404 Not Found`).
  - `PATCH /api/donors/{id}/availability` status toggle (`200 OK`).
  - `POST /api/recipients` success (`201 Created`).
  - `POST /api/recipients` duplicate ID rejection (`409 Conflict`).
  - `GET /api/recipients/{id}` non-existent ID (`404 Not Found`).
  - `GET /api/recipients/{id}/compatible-donors` evaluation (`200 OK`).

---

## 3. Real Test Execution Output

```
[INFO] Scanning for projects...
[INFO] ----------------< com.discrete.blooddonation:blood-donation-matching >----------------
[INFO] Building blood-donation-matching 1.0.0
[INFO] 
[INFO] --- maven-surefire-plugin:3.2.5:test (default-test) @ blood-donation-matching ---
[INFO] Running com.discrete.blooddonation.repository.RepositoryPersistenceTest
[INFO] Tests run: 2, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 1.490 s
[INFO] Running com.discrete.blooddonation.controller.DonorControllerTest
[INFO] Tests run: 5, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.199 s
[INFO] Running com.discrete.blooddonation.controller.RecipientControllerTest
[INFO] Tests run: 4, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.051 s
[INFO] Running com.discrete.blooddonation.service.MatchingServiceTest
[INFO] Tests run: 3, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.067 s
[INFO] Running com.discrete.blooddonation.service.GraphServiceTest
[INFO] Tests run: 4, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.003 s
[INFO] Running com.discrete.blooddonation.service.BloodCompatibilityServiceTest
[INFO] Tests run: 69, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.040 s
[INFO] Running com.discrete.blooddonation.service.SetTheoryServiceTest
[INFO] Tests run: 4, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.004 s
[INFO] 
[INFO] Results:
[INFO] 
[INFO] Tests run: 91, Failures: 0, Errors: 0, Skipped: 0
[INFO] 
[INFO] ------------------------------------------------------------------------
[INFO] BUILD SUCCESS
[INFO] ------------------------------------------------------------------------
[INFO] Total time:  3.266 s
```

---

## 4. End-to-End Browser Subagent Verification Summary

Executed using automated browser subagent on live local server `http://localhost:8080`:
1. **Dashboard:** Verified 4 metric cards rendered live values ($|D|=15$, Available $=13$, $|R|=7$, $|E|=45$).
2. **Donors View:** Verified donor table, search bar, and live availability toggle switch.
3. **Recipients View:** Verified recipient table with clinical urgency badges.
4. **Find Donors View:** Tested recipient $R_{102}$ in STRICT mode: verified $0$ matches found, verified empty state warning, clicked "Broaden Search", verified $3$ inter-city compatible donors ($D103, D106, D109$) displayed.
5. **Set Theory View:** Executed Academic Demo (D1–D5): verified result $\{D1, D4\}$ with complete truth table.
6. **Graph Theory View:** Verified vis-network bipartite layout, Adjacency List and Matrix tabs, executed BFS traversal from $R_{101}$ and verified distance levels.
7. **Max Matching View:** Computed maximum matching: verified $7$ matched pairs, unmatched lists, and live Kuhn augmenting path trace logs.
8. **About & Viva View:** Verified $8 \times 8$ blood compatibility matrix and medical disclaimer.
