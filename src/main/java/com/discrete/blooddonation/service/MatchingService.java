package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.MatchingResponse;
import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.model.Recipient;
import com.discrete.blooddonation.model.UrgencyLevel;
import com.discrete.blooddonation.repository.DonorRepository;
import com.discrete.blooddonation.repository.RecipientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Service implementing Maximum Bipartite Matching using Kuhn's Augmenting Path Algorithm.
 * 
 * Mathematical Context:
 * Given a bipartite graph G = (R ∪ D, E) where R is Recipients and D is Donors:
 * A matching M ⊆ E is a set of edges without common vertices.
 * Berge's Lemma proves that a matching M is maximum if and only if there is no augmenting path relative to M.
 * Kuhn's algorithm uses DFS to iteratively discover augmenting paths in O(V · E) time.
 */
@Service
public class MatchingService {

    private final DonorRepository donorRepository;
    private final RecipientRepository recipientRepository;
    private final BloodCompatibilityService bloodCompatibilityService;
    private final CityDistanceService cityDistanceService;

    public MatchingService(DonorRepository donorRepository,
                           RecipientRepository recipientRepository,
                           BloodCompatibilityService bloodCompatibilityService) {
        this(donorRepository, recipientRepository, bloodCompatibilityService, new CityDistanceService());
    }

    @Autowired
    public MatchingService(DonorRepository donorRepository,
                           RecipientRepository recipientRepository,
                           BloodCompatibilityService bloodCompatibilityService,
                           CityDistanceService cityDistanceService) {
        this.donorRepository = donorRepository;
        this.recipientRepository = recipientRepository;
        this.bloodCompatibilityService = bloodCompatibilityService;
        this.cityDistanceService = cityDistanceService;
    }

    /**
     * Executes Kuhn's Maximum Bipartite Matching algorithm (default maxKm = 250 in PREFERRED mode).
     */
    public MatchingResponse computeMaximumMatching(LocationMode locationMode, boolean orderByUrgency, List<String> recipientIds) {
        return computeMaximumMatching(locationMode, orderByUrgency, recipientIds, CityDistanceService.DEFAULT_MAX_KM);
    }

    /**
     * Executes Kuhn's Maximum Bipartite Matching algorithm with optional maxKm filter.
     *
     * @param locationMode STRICT (same city only) or PREFERRED (same city ranked first, bounded by maxKm)
     * @param orderByUrgency If true, orders recipients by CRITICAL > HIGH > MEDIUM > LOW before matching
     * @param recipientIds Optional subset of recipient IDs to match, or null for all
     * @param maxKm Optional maximum road distance in km for PREFERRED mode (default 250)
     */
    public MatchingResponse computeMaximumMatching(LocationMode locationMode, boolean orderByUrgency, List<String> recipientIds, Double maxKm) {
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

        // Kuhn's algorithm state
        // donorMatch: donorId -> recipientId (which recipient is currently assigned to this donor)
        Map<String, String> donorMatch = new HashMap<>();
        List<String> traceLog = new ArrayList<>();
        int matchesFound = 0;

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

            boolean matched = kuhnDfs(rId, adj, donorMatch, visitedDonorsInDfs, pathSnapshot);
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

        // Construct matched pairs response
        List<MatchingResponse.MatchedPair> matchedPairs = new ArrayList<>();
        Set<String> matchedRecipientIds = new HashSet<>();
        Set<String> matchedDonorIds = new HashSet<>();

        for (Map.Entry<String, String> entry : donorMatch.entrySet()) {
            String dId = entry.getKey();
            String rId = entry.getValue();

            Donor d = donorMap.get(dId);
            Recipient r = recipientMap.get(rId);
            boolean sameCity = d.getCity().equalsIgnoreCase(r.getCity());
            double distanceKm = cityDistanceService.getDistanceKm(d.getCity(), r.getCity());

            matchedPairs.add(new MatchingResponse.MatchedPair(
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
                    distanceKm
            ));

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

        String complexityAnalysis = "Algorithm: Kuhn's Algorithm (Hungarian / Augmenting Path method for Bipartite Matching).\n" +
                "Time Complexity: O(V · E), where V = |R| + |D| and E is the number of eligible edges.\n" +
                "Space Complexity: O(V + E) for the adjacency structure and recursion stack.\n" +
                "Theoretical Future Scope: Hopcroft–Karp Algorithm achieves O(E · √V) by searching for multiple shortest augmenting paths simultaneously via BFS/DFS phases.";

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

        return response;
    }

    /**
     * Recursive DFS subroutine for Kuhn's Algorithm.
     * Returns true if an augmenting path starting at `recipientId` is found.
     */
    private boolean kuhnDfs(String recipientId,
                            Map<String, List<String>> adj,
                            Map<String, String> donorMatch,
                            Set<String> visitedDonors,
                            List<String> pathSnapshot) {

        List<String> donorNeighbors = adj.getOrDefault(recipientId, Collections.emptyList());

        for (String donorId : donorNeighbors) {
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
                if (kuhnDfs(previouslyMatchedRecipient, adj, donorMatch, visitedDonors, pathSnapshot)) {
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
