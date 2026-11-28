package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.GraphResponse;
import com.discrete.blooddonation.dto.TraversalResponse;
import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.model.Recipient;
import com.discrete.blooddonation.model.UrgencyLevel;
import com.discrete.blooddonation.repository.DonorRepository;
import com.discrete.blooddonation.repository.RecipientRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@DisplayName("Graph Service Tests - Bipartite Construction, Adjacency Structures, BFS and DFS Traversal")
class GraphServiceTest {

    private DonorRepository donorRepository;
    private RecipientRepository recipientRepository;
    private BloodCompatibilityService compatibilityService;
    private GraphService graphService;

    @BeforeEach
    void setUp() {
        donorRepository = Mockito.mock(DonorRepository.class);
        recipientRepository = Mockito.mock(RecipientRepository.class);
        compatibilityService = new BloodCompatibilityService();
        graphService = new GraphService(donorRepository, recipientRepository, compatibilityService);
    }

    @Test
    @DisplayName("Build bipartite graph: verify node partitions, eligible edges, and adjacency list")
    void testGraphConstruction() {
        Donor d1 = new Donor("D1", "Aarav", BloodGroup.O_PLUS, "Pune", true, "12345", LocalDate.now());
        Donor d2 = new Donor("D2", "Rohan", BloodGroup.A_PLUS, "Mumbai", true, "12346", LocalDate.now());
        Recipient r1 = new Recipient("R1", "Arjun", BloodGroup.AB_PLUS, "Pune", UrgencyLevel.HIGH, "hosp@test.edu");

        when(donorRepository.findAll()).thenReturn(List.of(d1, d2));
        when(recipientRepository.findAll()).thenReturn(List.of(r1));

        // Test in STRICT mode (D1 is Pune, D2 is Mumbai. R1 is Pune)
        // D1 is O+ -> compatible with AB+, Available=true, Same city=true -> Edge (D1, R1)
        // D2 is A+ -> compatible with AB+, Available=true, Same city=false (Mumbai vs Pune) -> No edge in STRICT mode
        GraphResponse graphStrict = graphService.buildGraph(LocationMode.STRICT);

        assertEquals(3, graphStrict.getNodes().size(), "Total nodes should be 3 (|D| + |R|)");
        assertEquals(1, graphStrict.getEdges().size(), "Only D1 should connect to R1 in STRICT mode");
        assertTrue(graphStrict.getAdjacencyList().get("D1").contains("R1"));
        assertTrue(graphStrict.getAdjacencyList().get("R1").contains("D1"));
        assertFalse(graphStrict.getAdjacencyList().get("D2").contains("R1"));

        // Test in PREFERRED mode
        // Both D1 and D2 should connect to R1 because both are biologically compatible and available
        GraphResponse graphPreferred = graphService.buildGraph(LocationMode.PREFERRED);
        assertEquals(2, graphPreferred.getEdges().size(), "Both D1 and D2 should connect in PREFERRED mode");
        assertTrue(graphPreferred.getAdjacencyList().get("D1").contains("R1"));
        assertTrue(graphPreferred.getAdjacencyList().get("D2").contains("R1"));
        assertEquals(2, graphPreferred.getAdjacencyList().get("R1").size());
    }

    @Test
    @DisplayName("Adjacency Matrix symmetry and correctness")
    void testAdjacencyMatrix() {
        Donor d1 = new Donor("D1", "Aarav", BloodGroup.O_MINUS, "Pune", true, "12345", LocalDate.now());
        Recipient r1 = new Recipient("R1", "Arjun", BloodGroup.AB_PLUS, "Pune", UrgencyLevel.HIGH, "hosp@test.edu");

        when(donorRepository.findAll()).thenReturn(List.of(d1));
        when(recipientRepository.findAll()).thenReturn(List.of(r1));

        GraphResponse graph = graphService.buildGraph(LocationMode.PREFERRED);
        int[][] matrix = graph.getAdjacencyMatrix();
        assertEquals(2, matrix.length);
        assertEquals(2, matrix[0].length);

        // Matrix is symmetric for undirected bipartite graph
        assertEquals(1, matrix[0][1]);
        assertEquals(1, matrix[1][0]);
        assertEquals(0, matrix[0][0]);
        assertEquals(0, matrix[1][1]);
    }

    @Test
    @DisplayName("BFS Traversal: verify concentric levels and alternation between partitions")
    void testBFSTraversal() {
        Donor d1 = new Donor("D1", "Aarav", BloodGroup.O_PLUS, "Pune", true, "12345", LocalDate.now());
        Donor d2 = new Donor("D2", "Rohan", BloodGroup.A_PLUS, "Pune", true, "12346", LocalDate.now());
        Recipient r1 = new Recipient("R1", "Arjun", BloodGroup.AB_PLUS, "Pune", UrgencyLevel.HIGH, "hosp@test.edu");
        Recipient r2 = new Recipient("R2", "Sunita", BloodGroup.AB_PLUS, "Pune", UrgencyLevel.LOW, "hosp2@test.edu");

        // D1 connects to R1 and R2; D2 connects to R1 and R2
        when(donorRepository.findAll()).thenReturn(List.of(d1, d2));
        when(recipientRepository.findAll()).thenReturn(List.of(r1, r2));

        TraversalResponse bfs = graphService.traverseBFS("R1", LocationMode.PREFERRED);

        assertEquals("BFS", bfs.getType());
        assertEquals("R1", bfs.getStartNode());
        // Level 0: R1
        assertEquals(0, bfs.getLevels().get("R1"));
        // Level 1: D1 and D2 (neighbors of R1)
        assertEquals(1, bfs.getLevels().get("D1"));
        assertEquals(1, bfs.getLevels().get("D2"));
        // Level 2: R2 (connected via D1/D2)
        assertEquals(2, bfs.getLevels().get("R2"));

        assertTrue(bfs.getMathematicalExplanation().contains("does NOT calculate a maximum matching"));
    }

    @Test
    @DisplayName("DFS Traversal: verify reachable vertices and path exploration")
    void testDFSTraversal() {
        Donor d1 = new Donor("D1", "Aarav", BloodGroup.O_PLUS, "Pune", true, "12345", LocalDate.now());
        Recipient r1 = new Recipient("R1", "Arjun", BloodGroup.AB_PLUS, "Pune", UrgencyLevel.HIGH, "hosp@test.edu");

        when(donorRepository.findAll()).thenReturn(List.of(d1));
        when(recipientRepository.findAll()).thenReturn(List.of(r1));

        TraversalResponse dfs = graphService.traverseDFS("D1", LocationMode.PREFERRED);

        assertEquals("DFS", dfs.getType());
        assertEquals("D1", dfs.getStartNode());
        assertEquals(List.of("D1", "R1"), dfs.getVisitOrder());
        assertTrue(dfs.getMathematicalExplanation().contains("does NOT compute an optimal or maximum matching"));
    }

    @Test
    @DisplayName("PREFERRED mode maxKm filters inter-city edges exceeding distance threshold")
    void testGraphMaxKmFiltering() {
        Donor dPune = new Donor("D_PUNE", "Pune O-", BloodGroup.O_MINUS, "Pune", true, "12345", LocalDate.now());
        Donor dMumbai = new Donor("D_MUM", "Mumbai O-", BloodGroup.O_MINUS, "Mumbai", true, "12346", LocalDate.now());
        Recipient rNashik = new Recipient("R_NAS", "Nashik B-", BloodGroup.B_MINUS, "Nashik", UrgencyLevel.CRITICAL, "hosp@test.edu");

        when(donorRepository.findAll()).thenReturn(List.of(dPune, dMumbai));
        when(recipientRepository.findAll()).thenReturn(List.of(rNashik));

        GraphResponse graph180 = graphService.buildGraph(LocationMode.PREFERRED, 180.0);
        assertEquals(1, graph180.getEdges().size());
        assertEquals("D_MUM", graph180.getEdges().get(0).getFrom());
        assertEquals(170.0, graph180.getEdges().get(0).getDistanceKm(), 1e-9);

        GraphResponse graph250 = graphService.buildGraph(LocationMode.PREFERRED, 250.0);
        assertEquals(2, graph250.getEdges().size());
    }
}
