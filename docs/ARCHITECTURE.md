# System Architecture & Technical Design

## 1. High-Level Architecture

The Blood Donation Matching System follows a clean, layered architectural design adhering to Separation of Concerns (SoC) and textbook Discrete Mathematics principles:

```
[ Web Browser Client (HTML5 / Vanilla CSS3 / ES6 JS / vis-network) ]
                                |
                   RESTful JSON over HTTP (Port 8080)
                                |
           +--------------------+--------------------+
           |             Spring Boot Backend         |
           |                                         |
           |  [Controllers: REST API Layer]          |
           |     - StatsController                   |
           |     - DonorController                   |
           |     - RecipientController               |
           |     - SetTheoryController               |
           |     - GraphController                   |
           |     - MatchingController                |
           |     - GlobalExceptionHandler            |
           |                                         |
           |  [Discrete Mathematics & Domain Layer]  |
           |     - BloodCompatibilityService         |
           |     - CityDistanceService (Decay)       |
           |     - SetTheoryService (HashSet)        |
           |     - GraphService (Bipartite, BFS/DFS) |
           |     - MatchingService (Kuhn default)    |
           |     - HopcroftKarpMatcher (O(E·√V))     |
           |     - HungarianMatcher (O(n^3) Weighted)|
           |     - HallTheoremExplainer & Konig MVC  |
           |     - DonorService & RecipientService   |
           |                                         |
           |  [Persistence Layer (Spring Data JPA)]  |
           |     - DonorRepository                   |
           |     - RecipientRepository               |
           +--------------------+--------------------+
                                |
             +------------------+------------------+
             |                                     |
   [ MySQL 8.0 (Production) ]             [ H2 / Fallback ]
   schema.sql & data.sql                  schema.sql & data.sql
```

---

## 2. Package & Class Structure

- `com.discrete.blooddonation`
  - **`model/`**:
    - `BloodGroup`: Enum of all 8 human RBC blood groups (`O-`, `O+`, `A-`, `A+`, `B-`, `B+`, `AB-`, `AB+`) with custom serialization.
    - `UrgencyLevel`: Enum (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).
    - `LocationMode`: Enum (`STRICT`, `PREFERRED`).
    - `MatchingAlgorithm`: Enum (`KUHN`, `HOPCROFT_KARP`, `HUNGARIAN`).
    - `Donor`: JPA Entity for table `donors`.
    - `Recipient`: JPA Entity for table `recipients`.
  - **`repository/`**:
    - `DonorRepository`: Spring Data JPA repository with derived and JPQL search queries.
    - `RecipientRepository`: Spring Data JPA repository for recipient entities.
  - **`service/`**:
    - `BloodCompatibilityService`: 8x8 RBC biological relation rules $R_{\text{comp}} \subseteq \text{BloodGroup} \times \text{BloodGroup}$.
    - `CityDistanceService`: Loads `city-distances.json`, enforces optional `maxKm` filtering (default 250 km in `PREFERRED` mode), and computes exponential distance decay $P(d,r) = \exp(-\text{km}/\tau)$.
    - `SetTheoryService`: Mathematical set intersection, union, and difference operations using Java `HashSet` on defensive copies. Per-donor filter truth table generation.
    - `GraphService`: Bipartite graph construction $G = (V, E)$, adjacency list, adjacency matrix, BFS level-order traversal, and DFS path traversal.
    - `MatchingService`: Maximum Bipartite Matching orchestrator supporting `KUHN` (default), `HOPCROFT_KARP`, and `HUNGARIAN`, plus deterministic benchmarking.
    - `HopcroftKarpMatcher`: $O(E\sqrt{V})$ phased BFS layering + layer-constrained DFS matcher with per-phase traces and operation counting.
    - `HungarianMatcher`: $O(n^3)$ Kuhn-Munkres weighted matcher with cardinality-first guarantee, LP dual potentials $(u, v)$, and $(U, S, P)$ weight breakdown.
    - `HallTheoremExplainer`: Constructs Hall deficiency sets $S$ ($|N(S)| < |S|$) for unmatched patients and König minimum vertex covers ($|C| = |M|$).
    - `DonorService` & `RecipientService`: Service interfaces with implementations handling CRUD, validation, and status checks.
  - **`controller/`**:
    - `StatsController`: System metrics (`/api/stats`).
    - `DonorController`: CRUD and availability patch for donors (`/api/donors`).
    - `RecipientController`: CRUD and compatibility resolution (`/api/recipients`).
    - `SetTheoryController`: Set operations and textbook demo endpoints (`/api/sets`).
    - `GraphController`: Graph structure and traversal (`/api/graph`).
    - `MatchingController`: Maximum matching engine (`/api/matching`).
  - **`exception/`**:
    - `GlobalExceptionHandler`: Centralized `@RestControllerAdvice` mapping exceptions to standard RFC-7807 error responses (HTTP 400, 404, 409, 500).
    - `ResourceNotFoundException`: HTTP 404.
    - `DuplicateResourceException`: HTTP 409.
    - `BadRequestException`: HTTP 400.

---

## 3. Database Schema Design

### `donors` Table
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(50) | PRIMARY KEY | Unique Donor Identifier (e.g., `D1`, `D101`) |
| `name` | VARCHAR(100) | NOT NULL | Full donor name |
| `blood_group` | VARCHAR(15) | NOT NULL | RBC Blood group enum string |
| `city` | VARCHAR(100) | NOT NULL | Geographic location |
| `available` | BOOLEAN | NOT NULL DEFAULT TRUE | Current donation readiness flag |
| `contact_number` | VARCHAR(30) | NOT NULL | Contact information |
| `last_donation_date` | DATE | NULL | Date of previous donation |

### `recipients` Table
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(50) | PRIMARY KEY | Unique Recipient Identifier (e.g., `R101`) |
| `name` | VARCHAR(100) | NOT NULL | Patient or hospital record name |
| `required_blood_group` | VARCHAR(15) | NOT NULL | RBC Blood group needed |
| `city` | VARCHAR(100) | NOT NULL | Hospital location |
| `urgency` | VARCHAR(20) | NOT NULL | Clinical urgency (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) |
| `contact` | VARCHAR(50) | NULL | Hospital contact or case reference |

---

## 4. REST API Route Registry

| Method | Endpoint | Query / Body Params | Response Code | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/stats` | None | `200 OK` | Total donors, available donors, recipients, eligible edges |
| `GET` | `/api/donors` | `query`, `bloodGroup`, `city`, `available` | `200 OK` | List donors with multi-parameter filter |
| `POST` | `/api/donors` | `DonorDTO` (JSON body) | `201 Created` / `409 Conflict` | Register new donor |
| `GET` | `/api/donors/{id}` | Path variable `id` | `200 OK` / `404 Not Found` | Retrieve donor by ID |
| `PUT` | `/api/donors/{id}` | `DonorDTO` (JSON body) | `200 OK` / `404 Not Found` | Update donor profile |
| `PATCH` | `/api/donors/{id}/availability` | `{"available": boolean}` | `200 OK` | Toggle availability |
| `DELETE` | `/api/donors/{id}` | Path variable `id` | `204 No Content` | Delete donor |
| `GET` | `/api/recipients` | `query`, `bloodGroup`, `city`, `urgency` | `200 OK` | List recipients |
| `POST` | `/api/recipients` | `RecipientDTO` (JSON body) | `201 Created` / `409 Conflict` | Register new recipient |
| `GET` | `/api/recipients/{id}` | Path variable `id` | `200 OK` / `404 Not Found` | Retrieve recipient by ID |
| `GET` | `/api/recipients/{id}/compatible-donors` | `mode=STRICT\|PREFERRED` | `200 OK` | Compatible donor subset & breakdown |
| `POST` | `/api/sets/operate` | `SetOperationRequest` | `200 OK` | Compute $\cap, \cup, \setminus$ with truth table |
| `GET` | `/api/sets/academic-demo` | None | `200 OK` | Scenario A textbook demo output |
| `GET` | `/api/graph` | `mode=STRICT\|PREFERRED`, `maxKm` | `200 OK` | Bipartite nodes, edges (with km), adjacency list/matrix |
| `GET` | `/api/graph/traverse` | `start`, `type=BFS\|DFS`, `mode`, `maxKm` | `200 OK` | Traversal sequence & BFS level rings |
| `GET` | `/api/matching` | `mode=STRICT\|PREFERRED`, `orderByUrgency`, `maxKm`, `algorithm` | `200 OK` | Maximum bipartite matching results + Hall/König diagnostics |
| `POST` | `/api/matching` | `{mode, orderByUrgency, recipientIds, maxKm, algorithm, weights}` | `200 OK` | Maximum/Weighted matching (`KUHN` default, `HOPCROFT_KARP`, `HUNGARIAN`) |
| `GET` | `/api/matching/benchmark` | `sizes=10,25,50,100,200`, `seed=42` | `200 OK` | Deterministic operation-count & timing benchmark (Kuhn vs. Hopcroft-Karp) |
