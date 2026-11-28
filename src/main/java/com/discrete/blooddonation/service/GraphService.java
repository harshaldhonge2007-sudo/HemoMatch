package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.GraphResponse;
import com.discrete.blooddonation.dto.TraversalResponse;
import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.model.Recipient;
import com.discrete.blooddonation.repository.DonorRepository;
import com.discrete.blooddonation.repository.RecipientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * Service modeling the blood donation ecosystem as a Bipartite Graph G = (V, E).
 * Vertex set V = D ∪ R, where D ∩ R = ∅.
 * Edge set E ⊆ D × R represents biological compatibility + availability + geographic feasibility.
 */
@Service
public class GraphService {

    private final DonorRepository donorRepository;
    private final RecipientRepository recipientRepository;
    private final BloodCompatibilityService bloodCompatibilityService;
    private final CityDistanceService cityDistanceService;

    public GraphService(DonorRepository donorRepository,
                        RecipientRepository recipientRepository,
                        BloodCompatibilityService bloodCompatibilityService) {
        this(donorRepository, recipientRepository, bloodCompatibilityService, new CityDistanceService());
    }

    @Autowired
    public GraphService(DonorRepository donorRepository,
                        RecipientRepository recipientRepository,
                        BloodCompatibilityService bloodCompatibilityService,
                        CityDistanceService cityDistanceService) {
        this.donorRepository = donorRepository;
        this.recipientRepository = recipientRepository;
        this.bloodCompatibilityService = bloodCompatibilityService;
        this.cityDistanceService = cityDistanceService;
    }

    /**
     * Builds the bipartite graph G = (V, E) based on current DB state and location mode.
     */
    public GraphResponse buildGraph(LocationMode locationMode) {
        return buildGraph(locationMode, CityDistanceService.DEFAULT_MAX_KM);
    }

    /**
     * Builds the bipartite graph G = (V, E) with optional maxKm distance threshold in PREFERRED mode.
     */
    public GraphResponse buildGraph(LocationMode locationMode, Double maxKm) {
        LocationMode mode = locationMode != null ? locationMode : LocationMode.PREFERRED;
        double effectiveMaxKm = (maxKm != null && maxKm >= 0) ? maxKm : CityDistanceService.DEFAULT_MAX_KM;
        List<Donor> donors = donorRepository.findAll();
        List<Recipient> recipients = recipientRepository.findAll();

        List<GraphResponse.Node> nodes = new ArrayList<>();
        List<GraphResponse.Edge> edges = new ArrayList<>();
        Map<String, List<String>> adjacencyList = new LinkedHashMap<>();

        // Add donor nodes (Partition D)
        for (Donor d : donors) {
            String label = d.getDonorId() + " (" + d.getBloodGroup().getLabel() + ")";
            String extra = (d.isAvailable() ? "Available" : "Unavailable") + " | " + d.getCity();
            nodes.add(new GraphResponse.Node(d.getDonorId(), label, "donor", d.getBloodGroup().getLabel(), d.getCity(), extra));
            adjacencyList.put(d.getDonorId(), new ArrayList<>());
        }

        // Add recipient nodes (Partition R)
        for (Recipient r : recipients) {
            String label = r.getRecipientId() + " (" + r.getRequiredBloodGroup().getLabel() + ")";
            String extra = "Urgency: " + r.getUrgency().name() + " | " + r.getCity();
            nodes.add(new GraphResponse.Node(r.getRecipientId(), label, "recipient", r.getRequiredBloodGroup().getLabel(), r.getCity(), extra));
            adjacencyList.put(r.getRecipientId(), new ArrayList<>());
        }

        // Construct eligible edges
        int edgeCount = 0;
        for (Donor d : donors) {
            for (Recipient r : recipients) {
                boolean bloodCompatible = bloodCompatibilityService.isCompatible(d.getBloodGroup(), r.getRequiredBloodGroup());
                boolean available = d.isAvailable();
                boolean sameCity = d.getCity().equalsIgnoreCase(r.getCity());
                double distanceKm = cityDistanceService.getDistanceKm(d.getCity(), r.getCity());

                boolean isEligibleEdge;
                if (mode == LocationMode.STRICT) {
                    isEligibleEdge = bloodCompatible && available && sameCity;
                } else {
                    isEligibleEdge = bloodCompatible && available && (sameCity || distanceKm <= effectiveMaxKm);
                }

                if (isEligibleEdge) {
                    edgeCount++;
                    String edgeId = "E_" + d.getDonorId() + "_" + r.getRecipientId();
                    String edgeLabel = sameCity
                            ? "Same City (" + d.getCity() + ", 0 km)"
                            : "Inter-City (" + d.getCity() + " -> " + r.getCity() + ", ~" + Math.round(distanceKm) + " km)";
                    edges.add(new GraphResponse.Edge(edgeId, d.getDonorId(), r.getRecipientId(), edgeLabel, bloodCompatible, available, sameCity, distanceKm));

                    // Undirected representation in bipartite adjacency list
                    adjacencyList.get(d.getDonorId()).add(r.getRecipientId());
                    adjacencyList.get(r.getRecipientId()).add(d.getDonorId());
                }
            }
        }

        // Build Adjacency Matrix
        List<String> nodeOrder = new ArrayList<>();
        for (GraphResponse.Node n : nodes) {
            nodeOrder.add(n.getId());
        }

        int size = nodeOrder.size();
        int[][] matrix = new int[size][size];
        Map<String, Integer> indexMap = new HashMap<>();
        for (int i = 0; i < size; i++) {
            indexMap.put(nodeOrder.get(i), i);
        }

        for (GraphResponse.Edge e : edges) {
            int u = indexMap.get(e.getFrom());
            int v = indexMap.get(e.getTo());
            matrix[u][v] = 1;
            matrix[v][u] = 1;
        }

        GraphResponse response = new GraphResponse();
        response.setNodes(nodes);
        response.setEdges(edges);
        response.setAdjacencyList(adjacencyList);
        response.setMatrixNodeOrder(nodeOrder);
        response.setAdjacencyMatrix(matrix);
        response.setTotalDonors(donors.size());
        response.setTotalRecipients(recipients.size());
        response.setTotalEdges(edges.size());
        response.setMode(mode.name());

        return response;
    }

    /**
     * Executes Breadth-First Search (BFS) from a starting vertex in the bipartite graph.
     * Computes level numbers (distance from source) and visit sequence.
     */
    public TraversalResponse traverseBFS(String startNodeId, LocationMode mode) {
        return traverseBFS(startNodeId, mode, CityDistanceService.DEFAULT_MAX_KM);
    }

    public TraversalResponse traverseBFS(String startNodeId, LocationMode mode, Double maxKm) {
        GraphResponse graph = buildGraph(mode, maxKm);
        Map<String, List<String>> adj = graph.getAdjacencyList();

        if (!adj.containsKey(startNodeId)) {
            throw new IllegalArgumentException("Start node '" + startNodeId + "' does not exist in graph.");
        }

        List<String> visitOrder = new ArrayList<>();
        Map<String, Integer> levels = new LinkedHashMap<>();
        List<Map<String, String>> traversedEdges = new ArrayList<>();
        Set<String> visited = new HashSet<>();
        Queue<String> queue = new LinkedList<>();

        visited.add(startNodeId);
        queue.add(startNodeId);
        levels.put(startNodeId, 0);

        while (!queue.isEmpty()) {
            String current = queue.poll();
            visitOrder.add(current);
            int currentLevel = levels.get(current);

            List<String> neighbors = adj.getOrDefault(current, Collections.emptyList());
            for (String neighbor : neighbors) {
                if (!visited.contains(neighbor)) {
                    visited.add(neighbor);
                    levels.put(neighbor, currentLevel + 1);
                    queue.add(neighbor);

                    Map<String, String> edge = new HashMap<>();
                    edge.put("from", current);
                    edge.put("to", neighbor);
                    traversedEdges.add(edge);
                }
            }
        }

        String explanation = "Breadth-First Search (BFS) systematically traverses vertices in concentric level rings (distance metric). " +
                "In a bipartite graph, each edge step alternates between donor and recipient partitions (Level 0: " + startNodeId +
                ", Level 1: adjacent partition, Level 2: alternate partition). " +
                "IMPORTANT: BFS explores graph connectivity and shortest unweighted paths; it does NOT calculate a maximum matching!";

        return new TraversalResponse("BFS", startNodeId, visitOrder, levels, traversedEdges, visitOrder.size(), explanation);
    }

    /**
     * Executes Depth-First Search (DFS) from a starting vertex in the bipartite graph.
     */
    public TraversalResponse traverseDFS(String startNodeId, LocationMode mode) {
        return traverseDFS(startNodeId, mode, CityDistanceService.DEFAULT_MAX_KM);
    }

    public TraversalResponse traverseDFS(String startNodeId, LocationMode mode, Double maxKm) {
        GraphResponse graph = buildGraph(mode, maxKm);
        Map<String, List<String>> adj = graph.getAdjacencyList();

        if (!adj.containsKey(startNodeId)) {
            throw new IllegalArgumentException("Start node '" + startNodeId + "' does not exist in graph.");
        }

        List<String> visitOrder = new ArrayList<>();
        List<Map<String, String>> traversedEdges = new ArrayList<>();
        Set<String> visited = new HashSet<>();

        dfsHelper(startNodeId, adj, visited, visitOrder, traversedEdges);

        String explanation = "Depth-First Search (DFS) aggressively explores along each branch as deep as possible before backtracking. " +
                "In this bipartite graph, DFS traces alternating donor-recipient paths. " +
                "IMPORTANT: Standard DFS explores reachability and connected components; it does NOT compute an optimal or maximum matching.";

        return new TraversalResponse("DFS", startNodeId, visitOrder, null, traversedEdges, visitOrder.size(), explanation);
    }

    private void dfsHelper(String current, Map<String, List<String>> adj, Set<String> visited,
                           List<String> visitOrder, List<Map<String, String>> traversedEdges) {
        visited.add(current);
        visitOrder.add(current);

        List<String> neighbors = adj.getOrDefault(current, Collections.emptyList());
        for (String neighbor : neighbors) {
            if (!visited.contains(neighbor)) {
                Map<String, String> edge = new HashMap<>();
                edge.put("from", current);
                edge.put("to", neighbor);
                traversedEdges.add(edge);
                dfsHelper(neighbor, adj, visited, visitOrder, traversedEdges);
            }
        }
    }
}
