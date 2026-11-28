package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.BenchmarkResponse;
import com.discrete.blooddonation.dto.MatchingResponse;
import com.discrete.blooddonation.dto.MatchingWeights;
import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.model.MatchingAlgorithm;
import com.discrete.blooddonation.model.Recipient;
import com.discrete.blooddonation.model.UrgencyLevel;
import com.discrete.blooddonation.repository.DonorRepository;
import com.discrete.blooddonation.repository.RecipientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Service implementing Maximum Bipartite Matching using Kuhn's Augmenting Path Algorithm
 * (default) and Hopcroft-Karp O(E * sqrt(V)) algorithm.
 *
 * Mathematical Context:
 * Given a bipartite graph G = (R ∪ D, E) where R is Recipients and D is Donors:
 * A matching M ⊆ E is a set of edges without common vertices.
 * Berge's Lemma proves that a matching M is maximum if and only if there is no augmenting path relative to M.
 */
@Service
public class MatchingService {

    private final DonorRepository donorRepository;
    private final RecipientRepository recipientRepository;
    private final BloodCompatibilityService bloodCompatibilityService;
    private final CityDistanceService cityDistanceService;
    private final HopcroftKarpMatcher hopcroftKarpMatcher;
    private final HungarianMatcher hungarianMatcher;
    private final HallTheoremExplainer hallTheoremExplainer;

    public MatchingService(DonorRepository donorRepository,
                           RecipientRepository recipientRepository,
                           BloodCompatibilityService bloodCompatibilityService) {
        this(donorRepository, recipientRepository, bloodCompatibilityService,
                new CityDistanceService(), new HopcroftKarpMatcher(), new HungarianMatcher(), new HallTheoremExplainer());
    }

    public MatchingService(DonorRepository donorRepository,
                           RecipientRepository recipientRepository,
                           BloodCompatibilityService bloodCompatibilityService,
                           CityDistanceService cityDistanceService) {
        this(donorRepository, recipientRepository, bloodCompatibilityService,
                cityDistanceService, new HopcroftKarpMatcher(), new HungarianMatcher(), new HallTheoremExplainer());
    }

    public MatchingService(DonorRepository donorRepository,
                           RecipientRepository recipientRepository,
                           BloodCompatibilityService bloodCompatibilityService,
                           CityDistanceService cityDistanceService,
                           HopcroftKarpMatcher hopcroftKarpMatcher,
                           HungarianMatcher hungarianMatcher) {
        this(donorRepository, recipientRepository, bloodCompatibilityService,
                cityDistanceService, hopcroftKarpMatcher, hungarianMatcher, new HallTheoremExplainer());
    }

    @Autowired
    public MatchingService(DonorRepository donorRepository,
                           RecipientRepository recipientRepository,
                           BloodCompatibilityService bloodCompatibilityService,
                           CityDistanceService cityDistanceService,
                           HopcroftKarpMatcher hopcroftKarpMatcher,
                           HungarianMatcher hungarianMatcher,
                           HallTheoremExplainer hallTheoremExplainer) {
        this.donorRepository = donorRepository;
        this.recipientRepository = recipientRepository;
        this.bloodCompatibilityService = bloodCompatibilityService;
        this.cityDistanceService = cityDistanceService;
        this.hopcroftKarpMatcher = hopcroftKarpMatcher;
        this.hungarianMatcher = hungarianMatcher;
        this.hallTheoremExplainer = hallTheoremExplainer;
    }

    /**
     * Executes Kuhn's Maximum Bipartite Matching algorithm (default maxKm = 250 in PREFERRED mode).
     */
    public MatchingResponse computeMaximumMatching(LocationMode locationMode, boolean orderByUrgency, List<String> recipientIds) {
        return computeMaximumMatching(locationMode, orderByUrgency, recipientIds, CityDistanceService.DEFAULT_MAX_KM, MatchingAlgorithm.KUHN, null);
    }

    /**
     * Executes Kuhn's Maximum Bipartite Matching algorithm with optional maxKm filter.
     */
    public MatchingResponse computeMaximumMatching(LocationMode locationMode, boolean orderByUrgency, List<String> recipientIds, Double maxKm) {
        return computeMaximumMatching(locationMode, orderByUrgency, recipientIds, maxKm, MatchingAlgorithm.KUHN, null);
    }

    /**
     * Executes Maximum Bipartite Matching using the specified algorithm (KUHN default, HOPCROFT_KARP, or HUNGARIAN).
     */
    public MatchingResponse computeMaximumMatching(LocationMode locationMode,
                                                   boolean orderByUrgency,
                                                   List<String> recipientIds,
                                                   Double maxKm,
                                                   MatchingAlgorithm algorithm) {
        return computeMaximumMatching(locationMode, orderByUrgency, recipientIds, maxKm, algorithm, null);
    }

    /**
     * Executes Maximum Bipartite Matching with full configuration (algorithm, maxKm, and objective weights).
     */
    public MatchingResponse computeMaximumMatching(LocationMode locationMode,
                                                   boolean orderByUrgency,
                                                   List<String> recipientIds,
                                                   Double maxKm,
                                                   MatchingAlgorithm algorithm,
                                                   MatchingWeights weights) {
        MatchingAlgorithm algo = algorithm != null ? algorithm : MatchingAlgorithm.KUHN;
        MatchingWeights effectiveWeights = weights != null ? weights : MatchingWeights.defaults();
        LocationMode mode = locationMode != null ? locationMode : LocationMode.PREFERRED;
        double effectiveMaxKm = (maxKm != null && maxKm >= 0) ? maxKm : CityDistanceService.DEFAULT_MAX_KM;

        List<Donor> allDonors = donorRepository.findAll();
        List<Recipient> allRecipients = recipientRepository.findAll();

        Map<String, Donor> donorMap = allDonors.stream().collect(Collectors.toMap(Donor::getDonorId, d -> d));
        Map<String, Recipient> recipientMap = allRecipients.stream().collect(Collectors.toMap(Recipient::getRecipientId, r -> r));

        // Filter recipients if subset specified
        List<Recipient> targetRecipients = allRecipients;
        if (recipientIds != null && !recipientIds.isEmpty()) {
            Set<String> filterSet = new HashSet<>(recipientIds);
            targetRecipients = allRecipients.stream()
                    .filter(r -> filterSet.contains(r.getRecipientId()))
                    .collect(Collectors.toList());
        }

        // Available donors only
        List<Donor> availableDonors = allDonors.stream()
                .filter(Donor::isAvailable)
                .collect(Collectors.toList());

        // Order recipients by urgency if requested (heuristic ordering; maximum matching cardinality remains invariant)
        if (orderByUrgency) {
            targetRecipients = new ArrayList<>(targetRecipients);
            targetRecipients.sort((r1, r2) -> {
                int u1 = getUrgencyWeight(r1.getUrgency());
                int u2 = getUrgencyWeight(r2.getUrgency());
                return Integer.compare(u2, u1); // descending priority
            });
        }

        // Build adjacency list for bipartite matching: Recipient -> List of compatible, available Donors
        // In PREFERRED mode, sort candidate donors so that same-city donors are prioritized first in DFS branch exploration
        Map<String, List<String>> adj = new LinkedHashMap<>();
        for (Recipient r : targetRecipients) {
            List<Donor> candidates = new ArrayList<>();
            for (Donor d : availableDonors) {
                if (bloodCompatibilityService.isCompatible(d.getBloodGroup(), r.getRequiredBloodGroup())) {
                    boolean sameCity = d.getCity().equalsIgnoreCase(r.getCity());
                    if (mode == LocationMode.STRICT) {
                        if (sameCity) {
                            candidates.add(d);
                        }
                    } else {
                        if (sameCity || cityDistanceService.isWithinMaxKm(d.getCity(), r.getCity(), effectiveMaxKm)) {
                            candidates.add(d);
                        }
                    }
                }
            }

            // In PREFERRED mode, rank same-city donors first, then shorter road distance
            if (mode == LocationMode.PREFERRED) {
                candidates.sort((d1, d2) -> {
                    boolean c1 = d1.getCity().equalsIgnoreCase(r.getCity());
                    boolean c2 = d2.getCity().equalsIgnoreCase(r.getCity());
                    if (c1 && !c2) return -1;
                    if (!c1 && c2) return 1;
                    int distCmp = Double.compare(
                            cityDistanceService.getDistanceKm(d1.getCity(), r.getCity()),
                            cityDistanceService.getDistanceKm(d2.getCity(), r.getCity()));
                    if (distCmp != 0) return distCmp;
                    return d1.getDonorId().compareTo(d2.getDonorId());
                });
            }

            adj.put(r.getRecipientId(), candidates.stream().map(Donor::getDonorId).collect(Collectors.toList()));
        }

        // Execute selected matching algorithm
        Map<String, String> donorMatch = new HashMap<>();
        List<String> traceLog = new ArrayList<>();
        List<MatchingResponse.PhaseTraceEntry> phaseTrace = null;
        MatchingResponse.DualVariables dualVariables = null;
        MatchingResponse.CostMatrixData costMatrix = null;
        int matchesFound = 0;
        long[] operationCount = new long[]{0L};
        double elapsedMs;
        String complexityAnalysis;

        if (algo == MatchingAlgorithm.HUNGARIAN) {
            // Sort availableDonors deterministically by ID for stable matrix column ordering
            List<Donor> sortedDonors = new ArrayList<>(availableDonors);
            sortedDonors.sort(Comparator.comparing(Donor::getDonorId));

            HungarianMatcher.Result hResult = hungarianMatcher.match(
                    targetRecipients, sortedDonors, mode, effectiveMaxKm, effectiveWeights,
                    bloodCompatibilityService, cityDistanceService);
            donorMatch.putAll(hResult.getDonorToRecipient());
            matchesFound = hResult.getMatchingSize();
            traceLog = hResult.getTraceLogs();
            dualVariables = hResult.getDualVariables();
            costMatrix = hResult.getCostMatrix();
            operationCount[0] = hResult.getOperationCount();
            elapsedMs = hResult.getElapsedMs();

            complexityAnalysis = "Algorithm: Hungarian (Kuhn-Munkres) Maximum-Weight Bipartite Matching with Cardinality-First Objective.\n" +
                    "Time Complexity: O(n^3), where n = max(|R|, |D|) after rectangular padding.\n" +
                    "Space Complexity: O(n^2) for the cost/weight matrix and dual potentials (u, v).\n" +
                    "Operations Executed: " + operationCount[0] + ".";
        } else if (algo == MatchingAlgorithm.HOPCROFT_KARP) {
            List<String> donorIds = availableDonors.stream().map(Donor::getDonorId).collect(Collectors.toList());
            List<String> targetRecipientIds = targetRecipients.stream().map(Recipient::getRecipientId).collect(Collectors.toList());
            Map<String, List<String>> donorAdj = buildDonorAdjacency(donorIds, targetRecipients, adj);

            HopcroftKarpMatcher.Result hkResult = hopcroftKarpMatcher.match(donorIds, targetRecipientIds, donorAdj);
            donorMatch.putAll(hkResult.getDonorToRecipient());
            matchesFound = hkResult.getMatchingSize();
            traceLog = hkResult.getTraceLogs();
            phaseTrace = hkResult.getPhaseTrace();
            operationCount[0] = hkResult.getOperationCount();
            elapsedMs = hkResult.getElapsedMs();

            complexityAnalysis = "Algorithm: Hopcroft-Karp Maximum Bipartite Matching (Phased BFS Layering + Layer-Constrained DFS).\n" +
                    "Time Complexity: O(E · √V), where V = |R| + |D| and E is the number of eligible edges.\n" +
                    "Space Complexity: O(V + E) for level arrays, pairings, and adjacency lists.\n" +
                    "Operations Executed: " + operationCount[0] + " across " + (phaseTrace != null ? phaseTrace.size() : 0) + " BFS/DFS phases.";
        } else {
            long startNs = System.nanoTime();
            traceLog.add("Initialized Kuhn's Maximum Bipartite Matching algorithm.");
            traceLog.add("Partition R (Recipients): " + targetRecipients.size() + ", Partition D (Available Donors): " + availableDonors.size() + ".");
            traceLog.add("Mode: " + mode.name() + (orderByUrgency ? " (Recipients ordered by clinical urgency)" : "") + ".");

            for (Recipient recipient : targetRecipients) {
                String rId = recipient.getRecipientId();
                List<String> donorCandidates = adj.getOrDefault(rId, Collections.emptyList());

                if (donorCandidates.isEmpty()) {
                    traceLog.add("Recipient " + rId + " has NO eligible donors. Left unmatched.");
                    continue;
                }

                Set<String> visitedDonorsInDfs = new HashSet<>();
                List<String> pathSnapshot = new ArrayList<>();

                boolean matched = kuhnDfs(rId, adj, donorMatch, visitedDonorsInDfs, pathSnapshot, operationCount);
                if (matched) {
                    matchesFound++;
                    if (pathSnapshot.size() <= 2) {
                        traceLog.add("Matched " + rId + " directly to free donor " + pathSnapshot.get(pathSnapshot.size() - 1) + ".");
                    } else {
                        traceLog.add("Discovered Augmenting Path for " + rId + ": " + String.join(" -> ", pathSnapshot) +
                                ". Reassigned previous matches to maximize total cardinality.");
                    }
                } else {
                    traceLog.add("Could not find an augmenting path for " + rId + ". Left unmatched.");
                }
            }

            elapsedMs = (System.nanoTime() - startNs) / 1_000_000.0;
            complexityAnalysis = "Algorithm: Kuhn's Algorithm (Augmenting Path method for Bipartite Matching).\n" +
                    "Time Complexity: O(V · E), where V = |R| + |D| and E is the number of eligible edges.\n" +
                    "Space Complexity: O(V + E) for the adjacency structure and recursion stack.\n" +
                    "Operations Executed: " + operationCount[0] + ".";
        }

        // Construct matched pairs response with full weight breakdown
        List<MatchingResponse.MatchedPair> matchedPairs = new ArrayList<>();
        Set<String> matchedRecipientIds = new HashSet<>();
        Set<String> matchedDonorIds = new HashSet<>();
        double totalWeight = 0.0;

        for (Map.Entry<String, String> entry : donorMatch.entrySet()) {
            String dId = entry.getKey();
            String rId = entry.getValue();

            Donor d = donorMap.get(dId);
            Recipient r = recipientMap.get(rId);
            boolean sameCity = d.getCity().equalsIgnoreCase(r.getCity());
            HungarianMatcher.EdgeEvaluation ev = hungarianMatcher.evaluateEdge(
                    d, r, mode, effectiveMaxKm, effectiveWeights, bloodCompatibilityService, cityDistanceService);

            MatchingResponse.MatchedPair pair = new MatchingResponse.MatchedPair(
                    r.getRecipientId(),
                    r.getName(),
                    r.getRequiredBloodGroup().getLabel(),
                    r.getUrgency().name(),
                    r.getCity(),
                    d.getDonorId(),
                    d.getName(),
                    d.getBloodGroup().getLabel(),
                    d.getCity(),
                    sameCity,
                    ev.distanceKm
            );
            pair.setUrgencyScore(ev.urgencyScore);
            pair.setScarcityScore(ev.scarcityScore);
            pair.setProximityScore(ev.proximityScore);
            pair.setUrgencyComponent(ev.urgencyComponent);
            pair.setScarcityComponent(ev.scarcityComponent);
            pair.setProximityComponent(ev.proximityComponent);
            pair.setEdgeWeight(ev.totalWeight);
            totalWeight += ev.totalWeight;

            matchedPairs.add(pair);
            matchedRecipientIds.add(rId);
            matchedDonorIds.add(dId);
        }

        // Sort matched pairs by recipient ID
        matchedPairs.sort(Comparator.comparing(MatchingResponse.MatchedPair::getRecipientId));

        // Unmatched recipients
        List<Recipient> unmatchedRecipients = targetRecipients.stream()
                .filter(r -> !matchedRecipientIds.contains(r.getRecipientId()))
                .sorted(Comparator.comparing(Recipient::getRecipientId))
                .collect(Collectors.toList());

        // Unmatched donors (among available donors)
        List<Donor> unmatchedDonors = availableDonors.stream()
                .filter(d -> !matchedDonorIds.contains(d.getDonorId()))
                .sorted(Comparator.comparing(Donor::getDonorId))
                .collect(Collectors.toList());

        MatchingResponse response = new MatchingResponse();
        response.setMatchedPairs(matchedPairs);
        response.setUnmatchedRecipients(unmatchedRecipients);
        response.setUnmatchedDonors(unmatchedDonors);
        response.setMatchingSize(matchesFound);
        response.setTotalRecipientsConsidered(targetRecipients.size());
        response.setTotalDonorsAvailable(availableDonors.size());
        response.setAugmentingPathTrace(traceLog);
        response.setComplexityAnalysis(complexityAnalysis);
        response.setUrgencyOrderingApplied(orderByUrgency);
        response.setMode(mode.name());
        response.setMaxKm(mode == LocationMode.STRICT ? 0.0 : effectiveMaxKm);
        response.setAlgorithm(algo.name());
        response.setPhaseTrace(phaseTrace);
        response.setOperationCount(operationCount[0]);
        response.setElapsedMs(elapsedMs);
        response.setTotalWeight(totalWeight);
        response.setWeightsUsed(effectiveWeights);
        response.setDualVariables(dualVariables);
        response.setCostMatrix(costMatrix);
        response.setHallExplanations(hallTheoremExplainer.explainUnmatched(
                targetRecipients, recipientMap, adj, donorMatch, matchedRecipientIds));
        response.setMinimumVertexCover(hallTheoremExplainer.computeMinimumVertexCover(
                targetRecipients, adj, donorMatch, matchedRecipientIds));

        return response;
    }

    /**
     * Benchmarks Kuhn vs Hopcroft-Karp across requested bipartite partition sizes using a deterministic seed.
     */
    public BenchmarkResponse benchmarkAlgorithms(List<Integer> sizes, long seed) {
        List<Integer> targetSizes = (sizes == null || sizes.isEmpty())
                ? List.of(10, 25, 50, 100, 200)
                : sizes;
        List<BenchmarkResponse.BenchmarkPoint> points = new ArrayList<>();
        Random rng = new Random(seed);
        BloodGroup[] groups = BloodGroup.values();
        String[] cities = new String[]{"Pune", "Mumbai", "Nashik"};

        for (int size : targetSizes) {
            if (size <= 0) continue;

            List<Donor> donors = new ArrayList<>(size);
            List<Recipient> recipients = new ArrayList<>(size);
            for (int i = 0; i < size; i++) {
                BloodGroup dbg = groups[rng.nextInt(groups.length)];
                String dCity = cities[rng.nextInt(cities.length)];
                donors.add(new Donor("BD_" + size + "_" + i, "Donor " + i, dbg, dCity, true, "000", LocalDate.now()));

                BloodGroup rbg = groups[rng.nextInt(groups.length)];
                String rCity = cities[rng.nextInt(cities.length)];
                UrgencyLevel urg = UrgencyLevel.values()[rng.nextInt(UrgencyLevel.values().length)];
                recipients.add(new Recipient("BR_" + size + "_" + i, "Recipient " + i, rbg, rCity, urg, "bench@sample.edu"));
            }

            Map<String, List<String>> recAdj = new LinkedHashMap<>();
            Map<String, List<String>> donorAdj = new LinkedHashMap<>();
            for (Donor d : donors) {
                donorAdj.put(d.getDonorId(), new ArrayList<>());
            }

            int totalEdges = 0;
            for (Recipient r : recipients) {
                List<String> candidates = new ArrayList<>();
                for (Donor d : donors) {
                    if (bloodCompatibilityService.isCompatible(d.getBloodGroup(), r.getRequiredBloodGroup())
                            && cityDistanceService.isWithinMaxKm(d.getCity(), r.getCity(), CityDistanceService.DEFAULT_MAX_KM)) {
                        candidates.add(d.getDonorId());
                        donorAdj.get(d.getDonorId()).add(r.getRecipientId());
                        totalEdges++;
                    }
                }
                recAdj.put(r.getRecipientId(), candidates);
            }

            // Run Kuhn with deterministic op counting
            long kuhnStart = System.nanoTime();
            Map<String, String> kuhnMatch = new HashMap<>();
            long[] kuhnOps = new long[]{0L};
            int kuhnSize = 0;
            List<String> dummyPath = new ArrayList<>();
            for (Recipient r : recipients) {
                Set<String> visited = new HashSet<>();
                dummyPath.clear();
                if (kuhnDfs(r.getRecipientId(), recAdj, kuhnMatch, visited, dummyPath, kuhnOps)) {
                    kuhnSize++;
                }
            }
            double kuhnMs = (System.nanoTime() - kuhnStart) / 1_000_000.0;

            // Run Hopcroft-Karp on identical graph
            List<String> donorIds = donors.stream().map(Donor::getDonorId).collect(Collectors.toList());
            List<String> recipientIds = recipients.stream().map(Recipient::getRecipientId).collect(Collectors.toList());
            HopcroftKarpMatcher.Result hk = hopcroftKarpMatcher.match(donorIds, recipientIds, donorAdj);

            if (hk.getMatchingSize() != kuhnSize) {
                throw new IllegalStateException("Invariant violated at size " + size + ": HK=" + hk.getMatchingSize() + " != Kuhn=" + kuhnSize);
            }

            points.add(new BenchmarkResponse.BenchmarkPoint(
                    size,
                    size * 2,
                    totalEdges,
                    hk.getMatchingSize(),
                    kuhnOps[0],
                    hk.getOperationCount(),
                    kuhnMs,
                    hk.getElapsedMs()
            ));
        }

        return new BenchmarkResponse(
                seed,
                "Deterministic seeded bipartite graphs using RBC compatibility rules and city-distances.json (maxKm=250). Operations count edge/vertex inspections.",
                points
        );
    }

    private Map<String, List<String>> buildDonorAdjacency(List<String> donorIds,
                                                          List<Recipient> targetRecipients,
                                                          Map<String, List<String>> recipientAdj) {
        Map<String, List<String>> donorAdj = new LinkedHashMap<>();
        for (String dId : donorIds) {
            donorAdj.put(dId, new ArrayList<>());
        }
        for (Recipient r : targetRecipients) {
            List<String> candidates = recipientAdj.getOrDefault(r.getRecipientId(), Collections.emptyList());
            for (String dId : candidates) {
                donorAdj.computeIfAbsent(dId, k -> new ArrayList<>()).add(r.getRecipientId());
            }
        }
        return donorAdj;
    }

    /**
     * Recursive DFS subroutine for Kuhn's Algorithm.
     * Returns true if an augmenting path starting at `recipientId` is found.
     */
    private boolean kuhnDfs(String recipientId,
                            Map<String, List<String>> adj,
                            Map<String, String> donorMatch,
                            Set<String> visitedDonors,
                            List<String> pathSnapshot,
                            long[] ops) {

        List<String> donorNeighbors = adj.getOrDefault(recipientId, Collections.emptyList());

        for (String donorId : donorNeighbors) {
            ops[0]++;
            if (!visitedDonors.contains(donorId)) {
                visitedDonors.add(donorId);

                // Case 1: Donor is free (not matched to any recipient)
                if (!donorMatch.containsKey(donorId)) {
                    donorMatch.put(donorId, recipientId);
                    pathSnapshot.add(recipientId);
                    pathSnapshot.add(donorId);
                    return true;
                }

                // Case 2: Donor is currently matched to another recipient.
                // Attempt to recursively find an alternating/augmenting path for that matched recipient.
                String previouslyMatchedRecipient = donorMatch.get(donorId);
                if (kuhnDfs(previouslyMatchedRecipient, adj, donorMatch, visitedDonors, pathSnapshot, ops)) {
                    donorMatch.put(donorId, recipientId);
                    pathSnapshot.add(0, donorId);
                    pathSnapshot.add(0, recipientId);
                    return true;
                }
            }
        }
        return false;
    }

    private int getUrgencyWeight(UrgencyLevel level) {
        if (level == null) return 1;
        switch (level) {
            case CRITICAL: return 4;
            case HIGH: return 3;
            case MEDIUM: return 2;
            case LOW: return 1;
            default: return 1;
        }
    }
}
