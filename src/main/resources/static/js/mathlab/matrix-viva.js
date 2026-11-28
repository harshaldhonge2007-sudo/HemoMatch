/**
 * Layer B: Compatibility Matrix & Viva Guide Controller
 */

window.MatrixVivaPage = {
  loadMatrix() {
    this.renderMatrixTable();
  },

  loadViva() {
    this.renderVivaQuestions();
  },

  renderMatrixTable() {
    const container = document.getElementById('mathMatrixContainer');
    if (!container) return;

    const groups = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
    
    // Direct biological compatibility rules
    const compMap = {
      'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
      'O+': ['O+', 'A+', 'B+', 'AB+'],
      'A-': ['A-', 'A+', 'AB-', 'AB+'],
      'A+': ['A+', 'AB+'],
      'B-': ['B-', 'B+', 'AB-', 'AB+'],
      'B+': ['B+', 'AB+'],
      'AB-': ['AB-', 'AB+'],
      'AB+': ['AB+']
    };

    let html = `
      <div class="table-container">
        <table class="matrix-table" style="font-size: 0.9rem;">
          <thead>
            <tr>
              <th style="background: var(--bg-subtle);">Donor \\ Recipient</th>
              ${groups.map(g => `<th style="background: var(--bg-subtle);">${g}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${groups.map(d => `
              <tr>
                <th style="background: var(--bg-subtle); text-align: left; padding-left: 12px;"><strong>${d}</strong></th>
                ${groups.map(r => {
                  const isComp = compMap[d] && compMap[d].includes(r);
                  return `<td class="${isComp ? 'compatible' : 'incompatible'}">${isComp ? '✓ Comp' : '—'}</td>`;
                }).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    container.innerHTML = html;
  },

  renderVivaQuestions() {
    const container = document.getElementById('mathVivaContainer');
    if (!container) return;

    const questions = [
      { q: "1. What makes this problem an applied Discrete Mathematics project?", a: "Discrete Mathematics deals with countable, separated structures like sets, graphs, and relations rather than continuous numbers. Modeling donors, blood groups, and pairwise compatibility relations is a textbook discrete structure." },
      { q: "2. What is the formal definition of a binary relation in set theory?", a: "A binary relation R from set A to set B is a subset of the Cartesian product A × B (R ⊆ A × B). Here, blood compatibility is a relation R_comp ⊆ BloodGroup × BloodGroup." },
      { q: "3. Is the blood compatibility relation symmetric?", a: "No. For example, O+ can donate to A+, but A+ cannot donate to O+. Therefore, (O+, A+) ∈ R_comp but (A+, O+) ∉ R_comp." },
      { q: "4. Is the blood compatibility relation transitive?", a: "Yes. If blood type A can donate to B, and B can donate to C, then A can donate to C." },
      { q: "5. Why did you use HashSet instead of ArrayList for set operations?", a: "HashSet provides O(1) average time complexity for containment checks (contains) and guarantees uniqueness, whereas ArrayList requires O(n) search time." },
      { q: "6. What is a defensive copy and why is it essential?", a: "A defensive copy duplicates an existing collection before applying mutative operations like retainAll() or removeAll(). This prevents the underlying database entities from being corrupted." },
      { q: "7. What is the mathematical definition of a bipartite graph?", a: "A graph G = (V, E) where the vertex set V can be partitioned into two disjoint sets V1 and V2 (V1 ∩ V2 = ∅) such that every edge connects a vertex in V1 to a vertex in V2. No edge connects two vertices within the same partition." },
      { q: "8. Can a bipartite graph contain an odd cycle (e.g. triangle)?", a: "No. By theorem, a graph is bipartite if and only if it contains no odd-length cycles." },
      { q: "9. What is an adjacency list and why is it preferred over an adjacency matrix here?", a: "An adjacency list stores a list of neighbors for each vertex in O(V + E) space. For sparse graphs like blood matching networks, this is far more memory efficient than an O(V^2) matrix." },
      { q: "10. What is a matching in graph theory?", a: "A matching M ⊆ E is a set of pairwise independent edges; that is, no two edges in M share a common vertex." },
      { q: "11. What is the difference between a maximal and maximum matching?", a: "A maximal matching cannot be enlarged by adding any single edge without violating the matching property. A maximum matching is a matching of maximum possible cardinality among all possible matchings. Every maximum matching is maximal, but not every maximal matching is maximum." },
      { q: "12. State Berge's Lemma.", a: "A matching M in graph G is a maximum matching if and only if there is no augmenting path in G with respect to M." },
      { q: "13. What is an augmenting path?", a: "An alternating path with respect to matching M that starts and ends at distinct unmatched (free) vertices." },
      { q: "14. How does Kuhn's algorithm increase matching size?", a: "When an augmenting path is found, Kuhn's algorithm reverses the matching status of all edges along that path. Because an augmenting path begins and ends with unmatched edges, inverting it increases the matching cardinality |M| by exactly 1." },
      { q: "15. What is the time complexity of Kuhn's algorithm?", a: "O(V · E), where V is the total number of vertices and E is the number of eligible edges." },
      { q: "16. Can BFS or DFS alone compute a maximum bipartite matching?", a: "No. Standard BFS and DFS only explore reachability and connectivity. They cannot maintain independent edge constraints or reassign existing matches to maximize total pairs." },
      { q: "17. Why did you implement STRICT vs PREFERRED location modes?", a: "To separate biological medical compatibility from logistical feasibility. STRICT enforces same-city matching, while PREFERRED relaxes location to avoid patient starvation." },
      { q: "18. What is the theoretical advantage of Hopcroft–Karp over Kuhn?", a: "Hopcroft–Karp finds multiple shortest augmenting paths in phases using combined BFS and DFS, reducing time complexity from O(V · E) to O(E√V)." },
      { q: "19. How did you verify Academic Demo Scenario A?", a: "We seeded donors D1–D5 so that O+ = {D1, D4}, Available = {D1, D2, D4, D5}, and Pune = {D1, D3, D4}. Set intersection O+ ∩ Available ∩ Pune strictly yields {D1, D4}." },
      { q: "20. Why is urgency prioritization called a heuristic?", a: "Ordering recipients by clinical urgency influences which patients get priority when donors are scarce, but it does not change the maximum cardinality |M| of the matching." },
      { q: "21. How do Hopcroft-Karp's BFS and DFS phases differ from Kuhn's algorithm?", a: "Kuhn searches for one augmenting path per vertex in O(E) time each, giving O(V · E). Hopcroft-Karp runs one BFS from all free donors to build shortest-path layers, then runs DFS along layer-increasing edges only to augment a maximal set of vertex-disjoint shortest paths simultaneously." },
      { q: "22. Why is Hopcroft-Karp O(E * sqrt(V))?", a: "In each phase, the shortest augmenting path length strictly increases. After sqrt(V) phases, any remaining augmenting path has length >= sqrt(V), and since remaining paths are vertex-disjoint, at most sqrt(V) augmenting paths remain, bounding total phases to O(sqrt(V)) at O(E) work per phase." },
      { q: "23. How does the Hungarian (Kuhn-Munkres) algorithm use LP duality?", a: "It maintains dual potentials u_i for rows and v_j for columns satisfying u_i + v_j <= c_ij. When a perfect matching uses only tight edges (c_ij - u_i - v_j = 0), complementary slackness proves the matching is globally optimal." },
      { q: "24. What are reduced costs in the Hungarian method?", a: "The reduced cost of edge (i, j) is c_ij - u_i - v_j >= 0. Edges with zero reduced cost form the equality subgraph; when no augmenting path exists in it, dual potentials shift by delta = min slack to create new tight edges." },
      { q: "25. Why use cardinality-first weighting instead of pure weight-first matching?", a: "Pure weight-first matching could match one very high-weight pair and leave two patients unmatched if an edge weight exceeds two smaller edges. Adding M_card to every feasible edge ensures we maximize lives served |M| first, and maximize total clinical/scarcity/proximity weight among all maximum matchings." },
      { q: "26. Why does the donor scarcity score S(d) assign 0 to O- and 1 to AB+?", a: "S(d) = 1 - (|compatible recipient groups| - 1)/7 penalizes using universal O- donors (8 compatible groups -> 0) for patients who could safely take narrower types like AB+ (1 group -> 1), preserving O- supply for O- or emergency recipients." },
      { q: "27. State Hall's Marriage Theorem and how your explainer constructs a deficiency set.", a: "Hall's Theorem states a bipartite graph has a matching covering R iff |N(S)| >= |S| for all subsets S ⊆ R. When patient r_0 remains unmatched in a maximum matching M, exploring alternating paths from r_0 collects a subset S and its neighborhood N(S) where every donor in N(S) matches back into S \\ {r_0}, proving |N(S)| = |S| - 1 < |S|." },
      { q: "28. State Konig's Theorem and how it relates to maximum matching.", a: "In any bipartite graph, the size of a maximum matching |M| equals the size of a minimum vertex cover |C|. Using the alternating-path reachable set Z from unmatched recipients, C = (R \\ Z_R) ∪ (D ∩ Z_D) covers every edge with |C| = |M|." },
      { q: "29. How does exponential distance decay P(d,r) = exp(-km / tau) behave?", a: "Same-city pairs (0 km) yield P = 1.0, while inter-city pairs decay smoothly toward 0 as road km grows relative to scale parameter tau (default 150 km), favoring shorter transit without hard-excluding viable nearby cities inside maxKm." },
      { q: "30. Why does HemoMatch use a static city-distances.json table instead of a live routing API?", a: "A deterministic, symmetric offline table ensures 100% reproducibility in exams and tests, zero external network dependencies, zero API latency or rate limits, and clean verification of symmetry and zero-diagonal invariants." }
    ];

    container.innerHTML = questions.map((item, idx) => `
      <div class="card" style="margin-bottom: var(--space-4); padding: var(--space-4) var(--space-5);">
        <h4 style="color: var(--color-math-600); margin-bottom: 6px;">${escapeHtml(item.q)}</h4>
        <p style="font-size: 0.92rem; color: var(--text-main); line-height: 1.5;">${escapeHtml(item.a)}</p>
      </div>
    `).join('');
  }
};
