# Blood Donation Matching System (Discrete Mathematics Demonstration)

> **Academic Model Only**: This software is an academic demonstration developed for a Discrete Mathematics course to illustrate the practical applications of **Set Theory** and **Bipartite Graph Theory**. It is **NOT** a medical system. No AI/ML is used.

---

## 1. Discrete Mathematics Foundations

The system bridges pure Discrete Mathematics theory and production software engineering via two core mathematical pillars:

### A. Set Theory & Predicate Logic
- **Universe of Donors ($D$)**: The comprehensive set of all registered blood donors.
- **Characteristic Subsets**: Subsets formed by specific predicates:
  - $S_{\text{blood}} = \{ d \in D \mid \text{compatible}(d.\text{bloodGroup}, r.\text{bloodGroup}) \}$
  - $S_{\text{avail}} = \{ d \in D \mid d.\text{available} = \text{true} \}$
  - $S_{\text{city}} = \{ d \in D \mid d.\text{city} = r.\text{city} \}$
- **Set Operations**:
  - **Intersection ($\cap$)**: $A \cap B = \{ x \mid x \in A \land x \in B \}$. Implemented via Java `HashSet.retainAll()` on defensive copies.
  - **Union ($\cup$):** $A \cup B = \{ x \mid x \in A \lor x \in B \}$. Implemented via Java `HashSet.addAll()` on defensive copies.
  - **Difference ($\setminus$):** $A \setminus B = \{ x \mid x \in A \land x \notin B \}$. Implemented via Java `HashSet.removeAll()` on defensive copies.
- **Academic Demo Universe ($D_1$ to $D_5$)**:
  A deterministic textbook scope where:
  - $O^+ = \{D1, D4\}$
  - $\text{Available} = \{D1, D2, D4, D5\}$
  - $\text{Pune} = \{D1, D3, D4\}$
  - Result: $O^+ \cap \text{Available} \cap \text{Pune} = \{D1, D4\}$.

### B. Graph Theory & Bipartite Matching
- **Bipartite Graph $G = (V, E)$**:
  - $V = D \cup R$ where $D \cap R = \emptyset$ (Disjoint partitions: Donors $D$ and Recipients $R$).
  - Directed/Undirected Edges $E \subseteq D \times R$: An edge exists if and only if donor $d$ is biologically compatible with recipient $r$, is available, and satisfies location mode constraints.
- **Adjacency Representation**:
  - Adjacency List: `Map<String, List<String>>` for $O(V + E)$ traversal.
  - Adjacency Matrix: 2D array representation.
- **Graph Traversal (BFS & DFS)**:
  - Explores graph connectivity and bipartite level alternation.
  - *Academic Note*: Traversal explores reachability and does **NOT** solve the maximum matching problem.
- **Maximum Bipartite Matching via Kuhn's Algorithm**:
  - Based on **Berge's Lemma**: A matching $M$ is maximum if and only if there is no augmenting path with respect to $M$.
  - Iteratively finds augmenting paths via DFS in $O(V \cdot E)$ time.
  - Generates full step-by-step augmenting path trace logs in the UI.

---

## 2. Red Blood Cell (RBC) Compatibility Matrix

| Donor Group | Compatible Recipient Groups | Role |
| :--- | :--- | :--- |
| **O-** | O-, O+, A-, A+, B-, B+, AB-, AB+ | **Universal RBC Donor** |
| **O+** | O+, A+, B+, AB+ | Compatible with all Rh+ recipients |
| **A-** | A-, A+, AB-, AB+ | Compatible with A and AB |
| **A+** | A+, AB+ | Compatible with A+ and AB+ |
| **B-** | B-, B+, AB-, AB+ | Compatible with B and AB |
| **B+** | B+, AB+ | Compatible with B+ and AB+ |
| **AB-** | AB-, AB+ | Compatible with AB- and AB+ |
| **AB+** | AB+ only | **Universal RBC Recipient** |

*Note: In this model, biological compatibility is strictly separated from availability, location, and clinical urgency.*

---

## 3. Technology Stack

- **Backend**: Java 17+, Spring Boot 3.3.4, Maven, Spring Data JPA, Hibernate, Bean Validation (`jakarta.validation`).
- **Database**:
  - Production persistent profile: MySQL 8.0 (configured via environment variables or `docker-compose.yml`).
  - Standalone / Test profile: H2 in MySQL compatibility mode (`jdbc:h2:file:./data/blood_matching_db;MODE=MySQL`).
- **Frontend**: Plain HTML5, CSS3, Vanilla ES6 JavaScript (No bloated front-end frameworks).
- **Visualization**: `vis-network` (vendored locally for 100% offline support).
- **Packaging**: Single fat-jar / Spring Boot app serving frontend static assets from `classpath:/static/`.

---

## 4. Prerequisites & Installation

### Prerequisites
- Java Development Kit (JDK) 17 or higher (`java -version`)
- Maven 3.8+ (or use the included `./mvnw` script)
- Optional: Docker & Docker Compose (for running containerized MySQL)

### Database Setup

#### Option A: Running with MySQL via Docker Compose (Recommended for MySQL)
```bash
# Start MySQL container
docker compose up -d

# Check status
docker compose ps
```

#### Option B: Standalone Persistent Demo Mode (Zero External Setup)
The application includes a built-in `demo` profile that requires no external database installation. It creates a local persistent database in `./data/blood_matching_db`:
```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=demo
```

### Environment Variables
Configure your database connection using standard environment variables:
```bash
export DB_URL="jdbc:mysql://localhost:3306/blood_matching_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
export DB_USER="root"
export DB_PASSWORD="your_mysql_password"
```
Or create a `.env` file from `.env.example`.

---

## 5. Running the Application & Tests

### Execute Automated Test Suite (91 Tests)
```bash
./mvnw clean test
```
All 91 unit and integration tests will execute, covering:
- All 64 blood compatibility combinations (8x8 matrix)
- Set theory union, intersection, difference, and immutability
- Scenario A textbook demo verification
- Bipartite graph construction, BFS/DFS order, and adjacency structures
- Kuhn's algorithm augmenting path reassignment and competing recipients
- REST validation, 400 Bad Request, 404 Not Found, 409 Conflict

### Start the Application
```bash
# Start with default MySQL profile:
./mvnw spring-boot:run

# OR start with standalone demo profile:
./mvnw spring-boot:run -Dspring-boot.run.profiles=demo
```

### Accessing the Web Application
Open your browser and navigate to:
```
http://localhost:8080
```

---

## 6. Product Philosophy: Two Distinct Layers

HemoMatch employs a dual-layer information architecture that balances genuine clinical healthcare software aesthetics with rigorous mathematical exploration for academic evaluation and faculty vivas:

```
+-----------------------------------------------------------------------------------+
|                                  TOP APP BAR                                      |
|  [🩸 HemoMatch]       Segmented Toggle: (• HemoMatch | 🔬 Math Lab [M])    [⌘K] [☀️/🌙] |
+-----------------------------------------------------------------------------------+
|  LAYER A: User-Facing Healthcare Platform   |  LAYER B: Academic Math Lab (Workbench) |
|  - Zero discrete math jargon                |  - Deep mathematical formulas & LaTeX    |
|  - Real blood donation workflow language    |  - Set Theory & Characteristic Subsets   |
|  - Clinical urgency badges & triage         |  - Bipartite Graph Adjacency Structures  |
|  - Ranked donor cards with transit badges   |  - Kuhn's Augmenting Path Terminal Trace |
|  - Smart Allocation with traveling droplets |  - Berge's Lemma & O(V·E) Complexity     |
|  - Slide-Over Drawer (+ Add Donor/Patient)  |  - 8x8 Compatibility Matrix & 20 Viva Qs |
+-----------------------------------------------------------------------------------+
|      Bridge: "See the math behind this" deep-links connect Layer A to Layer B     |
+-----------------------------------------------------------------------------------+
```

### Layer A — "HemoMatch" (Default, User-Facing Platform)
Designed with healthcare-grade UX standards:
- **Dashboard (`#dashboard`)**: Live counts for *Donors registered*, *Ready to donate*, *Patients waiting*, and *Possible matches* using smooth count-up animations, an interactive multi-segment blood distribution chart, and critical urgent transfusion triage cards.
- **Find Donors (`#find-donors`)**: Card-based donor discovery ranked with same-city priority. Displays a helpful empty state when local donors are exhausted (*"No compatible donors found in [City]"*) with a one-click *"Broaden Search to All Cities"* action and an expandable *"Why wasn't this donor shown?"* exclusion diagnostic panel.
- **Smart Allocation (`#smart-allocation`)**: Central motion-graphics piece that computes optimal donor-to-patient allocation without double-booking. Features an animated canvas showing glowing traveling droplets along assignments, a dynamic re-routing indicator (*"Re-arranging earlier matches to help one more patient..."*), and replay/skip controls.
- **Network Map (`#network-map`)**: Physics-free bipartite network map rendering donors on the left and patients on the right with interactive click-to-highlight.
- **Donors Directory (`#donors`)**: Searchable data table with instant availability toggles and edit/delete actions.
- **Patients Directory (`#patients`)**: Urgent patient directory with clinical severity badges (**CRITICAL**, **HIGH**, **MEDIUM**, **LOW**).
- **Slide-Over Drawer**: Primary `+ Add` button opens an accessible slide-over drawer for registering donors and patients without disruptive page changes.

### Layer B — "Math Lab" (Academic Workbench)
Reached via the header segmented switcher, the `M` keyboard shortcut, or *"See the math behind this"* deep-links:
- **Set Lab (`#math-set-lab`)**: Interactive SVG Venn diagrams, intersection ($\cap$), union ($\cup$), and difference ($\setminus$) operations on defensive copies of `HashSet`, per-donor Boolean truth tables, and one-click execution of **Scenario A (D1–D5)** yielding $\{D1, D4\}$.
- **Graph Lab (`#math-graph-lab`)**: Bipartite graph partition analysis, live Adjacency List and Adjacency Matrix inspector, and animated step-by-step BFS and DFS traversals with play/pause and speed controls.
- **Matching Lab (`#math-matching-lab`)**: Real-time terminal trace console showing Kuhn's algorithm augmenting path discovery, edge state inversion, Berge's Lemma axioms, and formal $O(V \cdot E)$ time/space complexity badges.
- **Compatibility Matrix & Viva Guide (`#math-matrix`, `#math-viva`)**: Full 8x8 blood compatibility matrix table and 20 comprehensive viva defense question-and-answer cards.

---

## 7. Visual Design System & Frontend Architecture

The frontend is built with vanilla ES6 and modular CSS without external frontend build tools or frameworks:

```
src/main/resources/static/
├── css/
│   ├── tokens.css          # Design tokens (colors, 4px spacing scale, shadows, easing)
│   ├── base.css            # Typography, CSS reset, layout shells, accessible focus rings
│   ├── components.css      # Header, segmented switch, cards, badges, drawer, command palette
│   ├── motion.css          # 60fps animations, traveling droplets, pulse rings, prefers-reduced-motion
│   ├── pages.css           # Page-specific views, distribution bar, terminal console, Venn diagrams
│   └── theme-dark.css      # Dark mode color tokens and contrast overrides
├── js/
│   ├── icons.js            # Inline Lucide-style SVG icon set (no emojis in UI chrome)
│   ├── api.js              # REST client wrapping all Spring Boot backend endpoints
│   ├── state.js            # Central state management (theme, layer, active route, subscribers)
│   ├── router.js           # Deep-linkable hash router with crossfade transitions
│   ├── ui/
│   │   ├── toast.js        # Stacked ARIA-compliant notification toasts
│   │   ├── drawer.js       # Slide-over drawer component with form validation
│   │   ├── command-palette.js # Cmd/Ctrl + K keyboard modal search and shortcuts
│   │   └── demo-guide.js   # Interactive floating tour badge walking through Scenarios A–F
│   ├── pages/              # Layer A page controllers (dashboard, find-donors, donors, patients, etc.)
│   ├── mathlab/            # Layer B page controllers (set-lab, graph-lab, matching-lab, matrix-viva)
│   ├── vis-network.min.js  # Vendored locally for 100% offline graph rendering
│   └── app.js              # Main application entry point and DOM initialization
└── index.html              # Semantic HTML shell housing both Layer A and Layer B views
```

### Design Highlights:
- **Color System**: Deep crimson accent (`#c1121f`), warm off-white background (`#f8fafc`), slate neutrals, and clinical urgency semantics. Layer B adopts a dedicated indigo/slate workbench theme (`#4f46e5`).
- **Dark Mode**: Supports light mode by default, an instant dark theme toggle with `localStorage` persistence, and automatic `prefers-color-scheme` detection.
- **Accessibility**: Meets WCAG AA contrast guidelines, visible `:focus-visible` rings, ARIA live regions for toasts, keyboard shortcuts (`M`, `⌘K`, `Esc`), and full `@media (prefers-reduced-motion: reduce)` compliance.
- **Command Palette (`⌘K` / `Ctrl+K`)**: Instant keyboard-driven navigation to any page, entity search, and quick actions.
- **Faculty Demo Guide**: Floating action badge (`Demo Guide (A–F)`) at bottom-right providing a step-by-step walkthrough of Scenarios A through F for external examiners.

---

## 8. Mandatory Medical Disclaimer

> **Educational Model Only**: This software is an academic demonstration developed solely for a Discrete Mathematics course. A match in this system does not confirm medical safety. Real clinical blood transfusions require laboratory blood typing, antibody screening, blood-bank crossmatching, and authorization by certified medical professionals. This model never implies a donor has agreed or been contacted. All donor listings represent potential, unconfirmed candidates.
