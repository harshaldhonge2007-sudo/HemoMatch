package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.MatchingResponse;
import com.discrete.blooddonation.dto.MatchingWeights;
import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.model.Recipient;
import com.discrete.blooddonation.model.UrgencyLevel;
import org.springframework.stereotype.Component;

import java.util.*;

/**
 * Hungarian (Kuhn-Munkres) O(n^3) Weighted Bipartite Matching solver.
 *
 * Objective (two-level lexicographic):
 *  1. Guarantee MAXIMUM CARDINALITY |M| by adding a dominant constant M_card to every feasible edge.
 *  2. Among all maximum-cardinality matchings, maximize total edge weight:
 *       W(d, r) = alpha * U(r) + beta * S(d) + gamma * P(d, r)
 *
 * Uses fixed-point integer scaling (1e6) inside the O(n^3) dual-potential loop so
 * dual feasibility u[i] + v[j] <= cost[i][j] is exact and immune to floating-point drift.
 */
@Component
public class HungarianMatcher {

    private static final long SCALE = 1_000_000L;

    public static class EdgeEvaluation {
        public final boolean compatible;
        public final double distanceKm;
        public final double urgencyScore;
        public final double scarcityScore;
        public final double proximityScore;
        public final double urgencyComponent;
        public final double scarcityComponent;
        public final double proximityComponent;
        public final double totalWeight;

        public EdgeEvaluation(boolean compatible,
                              double distanceKm,
                              double urgencyScore,
                              double scarcityScore,
                              double proximityScore,
                              double urgencyComponent,
                              double scarcityComponent,
                              double proximityComponent,
                              double totalWeight) {
            this.compatible = compatible;
            this.distanceKm = distanceKm;
            this.urgencyScore = urgencyScore;
            this.scarcityScore = scarcityScore;
            this.proximityScore = proximityScore;
            this.urgencyComponent = urgencyComponent;
            this.scarcityComponent = scarcityComponent;
            this.proximityComponent = proximityComponent;
            this.totalWeight = totalWeight;
        }
    }

    public static class Result {
        private final Map<String, String> donorToRecipient;
        private final Map<String, String> recipientToDonor;
        private final int matchingSize;
        private final double totalWeight;
        private final Map<String, EdgeEvaluation> pairEvaluations;
        private final MatchingResponse.DualVariables dualVariables;
        private final MatchingResponse.CostMatrixData costMatrix;
        private final List<String> traceLogs;
        private final long operationCount;
        private final double elapsedMs;

        public Result(Map<String, String> donorToRecipient,
                      Map<String, String> recipientToDonor,
                      int matchingSize,
                      double totalWeight,
                      Map<String, EdgeEvaluation> pairEvaluations,
                      MatchingResponse.DualVariables dualVariables,
                      MatchingResponse.CostMatrixData costMatrix,
                      List<String> traceLogs,
                      long operationCount,
                      double elapsedMs) {
            this.donorToRecipient = donorToRecipient;
            this.recipientToDonor = recipientToDonor;
            this.matchingSize = matchingSize;
            this.totalWeight = totalWeight;
            this.pairEvaluations = pairEvaluations;
            this.dualVariables = dualVariables;
            this.costMatrix = costMatrix;
            this.traceLogs = traceLogs;
            this.operationCount = operationCount;
            this.elapsedMs = elapsedMs;
        }

        public Map<String, String> getDonorToRecipient() {
            return donorToRecipient;
        }

        public Map<String, String> getRecipientToDonor() {
            return recipientToDonor;
        }

        public int getMatchingSize() {
            return matchingSize;
        }

        public double getTotalWeight() {
            return totalWeight;
        }

        public Map<String, EdgeEvaluation> getPairEvaluations() {
            return pairEvaluations;
        }

        public MatchingResponse.DualVariables getDualVariables() {
            return dualVariables;
        }

        public MatchingResponse.CostMatrixData getCostMatrix() {
            return costMatrix;
        }

        public List<String> getTraceLogs() {
            return traceLogs;
        }

        public long getOperationCount() {
            return operationCount;
        }

        public double getElapsedMs() {
            return elapsedMs;
        }
    }

    public double getUrgencyScore(UrgencyLevel urgency) {
        if (urgency == null) return 10.0;
        switch (urgency) {
            case CRITICAL: return 100.0;
            case HIGH: return 60.0;
            case MEDIUM: return 30.0;
            case LOW: return 10.0;
            default: return 10.0;
        }
    }

    /**
     * Scarcity preservation score S(d) = 1 - (|compatible recipient groups| - 1) / 7.
     * O- (8 compatible groups) -> 0.0; AB+ (1 compatible group) -> 1.0.
     */
    public double getScarcityScore(Donor donor, BloodCompatibilityService compatibilityService) {
        int compatCount = compatibilityService.getCompatibleRecipients(donor.getBloodGroup()).size();
        return 1.0 - (Math.max(1, compatCount) - 1) / 7.0;
    }

    public EdgeEvaluation evaluateEdge(Donor d,
                                       Recipient r,
                                       LocationMode mode,
                                       double maxKm,
                                       MatchingWeights weights,
                                       BloodCompatibilityService compatibilityService,
                                       CityDistanceService distanceService) {
        boolean bloodCompat = compatibilityService.isCompatible(d.getBloodGroup(), r.getRequiredBloodGroup());
        boolean available = d.isAvailable();
        boolean sameCity = d.getCity().equalsIgnoreCase(r.getCity());
        double km = distanceService.getDistanceKm(d.getCity(), r.getCity());

        boolean feasible = bloodCompat && available && (mode == LocationMode.STRICT ? sameCity : (sameCity || km <= maxKm));

        double uScore = getUrgencyScore(r.getUrgency());
        double sScore = getScarcityScore(d, compatibilityService);
        double pScore = distanceService.computeProximityScore(km, weights.getTau());

        double uComp = weights.getAlpha() * uScore;
        double sComp = weights.getBeta() * sScore;
        double pComp = weights.getGamma() * pScore;
        double totalW = uComp + sComp + pComp;

        return new EdgeEvaluation(feasible, km, uScore, sScore, pScore, uComp, sComp, pComp, totalW);
    }

    public Result match(List<Recipient> recipients,
                        List<Donor> availableDonors,
                        LocationMode mode,
                        double maxKm,
                        MatchingWeights weights,
                        BloodCompatibilityService compatibilityService,
                        CityDistanceService distanceService) {
        long startNs = System.nanoTime();
        MatchingWeights w = weights != null ? weights : MatchingWeights.defaults();
        int rCount = recipients.size();
        int dCount = availableDonors.size();
        int n = Math.max(rCount, dCount);

        List<String> recipientIds = new ArrayList<>(rCount);
        for (Recipient r : recipients) recipientIds.add(r.getRecipientId());
        List<String> donorIds = new ArrayList<>(dCount);
        for (Donor d : availableDonors) donorIds.add(d.getDonorId());

        List<String> traceLogs = new ArrayList<>();
        traceLogs.add("Initialized Hungarian (Kuhn-Munkres) O(n^3) Weighted Bipartite Matching.");
        traceLogs.add(String.format(Locale.US,
                "Objective W(d,r) = %.2f·U(r) + %.2f·S(d) + %.2f·P(d,r), tau=%.1f km (Cardinality-First).",
                w.getAlpha(), w.getBeta(), w.getGamma(), w.getTau()));

        if (rCount == 0 || dCount == 0) {
            MatchingResponse.DualVariables emptyDuals = new MatchingResponse.DualVariables(Collections.emptyMap(), Collections.emptyMap());
            MatchingResponse.CostMatrixData emptyMatrix = new MatchingResponse.CostMatrixData(
                    recipientIds, donorIds, new double[rCount][dCount], new double[rCount][dCount], new boolean[rCount][dCount], 0.0);
            double elapsedMs = (System.nanoTime() - startNs) / 1_000_000.0;
            return new Result(Collections.emptyMap(), Collections.emptyMap(), 0, 0.0,
                    Collections.emptyMap(), emptyDuals, emptyMatrix, traceLogs, 0L, elapsedMs);
        }

        EdgeEvaluation[][] evals = new EdgeEvaluation[rCount][dCount];
        double[][] rawWeights = new double[rCount][dCount];
        boolean[][] feasibleMatrix = new boolean[rCount][dCount];

        double minWeight = Double.POSITIVE_INFINITY;
        double maxWeight = Double.NEGATIVE_INFINITY;
        int feasibleCount = 0;

        for (int i = 0; i < rCount; i++) {
            for (int j = 0; j < dCount; j++) {
                EdgeEvaluation ev = evaluateEdge(availableDonors.get(j), recipients.get(i), mode, maxKm, w, compatibilityService, distanceService);
                evals[i][j] = ev;
                feasibleMatrix[i][j] = ev.compatible;
                if (ev.compatible) {
                    rawWeights[i][j] = ev.totalWeight;
                    minWeight = Math.min(minWeight, ev.totalWeight);
                    maxWeight = Math.max(maxWeight, ev.totalWeight);
                    feasibleCount++;
                } else {
                    rawWeights[i][j] = 0.0;
                }
            }
        }

        if (feasibleCount == 0) {
            traceLogs.add("No feasible edges exist under current compatibility/distance constraints.");
            MatchingResponse.DualVariables zeroDuals = new MatchingResponse.DualVariables(
                    zeroMap(recipientIds), zeroMap(donorIds));
            MatchingResponse.CostMatrixData zeroMatrix = new MatchingResponse.CostMatrixData(
                    recipientIds, donorIds, rawWeights, new double[rCount][dCount], feasibleMatrix, 0.0);
            double elapsedMs = (System.nanoTime() - startNs) / 1_000_000.0;
            return new Result(Collections.emptyMap(), Collections.emptyMap(), 0, 0.0,
                    Collections.emptyMap(), zeroDuals, zeroMatrix, traceLogs, 0L, elapsedMs);
        }

        // Shift weights so all real-edge weights >= 0, then add dominant cardinality constant M_card
        double shift = minWeight < 0 ? -minWeight : 0.0;
        double shiftedMax = maxWeight + shift;
        long maxScaledW = Math.max(1L, Math.round(shiftedMax * SCALE));
        long cardinalityBonus = (long) (n + 1) * (maxScaledW + 10L) + SCALE;
        long maxEdgeValue = cardinalityBonus + maxScaledW;

        // 1-indexed padded square cost matrix (n x n) for minimization:
        // cost[i][j] = maxEdgeValue - value[i][j], where non-edges/dummies have value = 0
        long[][] cost = new long[n + 1][n + 1];
        double[][] displayCosts = new double[rCount][dCount];

        for (int i = 1; i <= n; i++) {
            for (int j = 1; j <= n; j++) {
                if (i <= rCount && j <= dCount && feasibleMatrix[i - 1][j - 1]) {
                    long scaledW = Math.round((rawWeights[i - 1][j - 1] + shift) * SCALE);
                    long edgeVal = cardinalityBonus + scaledW;
                    cost[i][j] = maxEdgeValue - edgeVal;
                    displayCosts[i - 1][j - 1] = cost[i][j] / (double) SCALE;
                } else {
                    cost[i][j] = maxEdgeValue; // non-edge or dummy padding (value = 0)
                    if (i <= rCount && j <= dCount) {
                        displayCosts[i - 1][j - 1] = maxEdgeValue / (double) SCALE;
                    }
                }
            }
        }

        // Classic O(n^3) Hungarian algorithm (1-indexed potentials u, v, matching p)
        long[] u = new long[n + 1];
        long[] v = new long[n + 1];
        int[] p = new int[n + 1];
        int[] way = new int[n + 1];
        long ops = 0;

        for (int i = 1; i <= n; i++) {
            p[0] = i;
            int j0 = 0;
            long[] minv = new long[n + 1];
            Arrays.fill(minv, Long.MAX_VALUE / 4);
            boolean[] used = new boolean[n + 1];

            do {
                used[j0] = true;
                int i0 = p[j0];
                long delta = Long.MAX_VALUE / 4;
                int j1 = 0;

                for (int j = 1; j <= n; j++) {
                    ops++;
                    if (!used[j]) {
                        long cur = cost[i0][j] - u[i0] - v[j];
                        if (cur < minv[j]) {
                            minv[j] = cur;
                            way[j] = j0;
                        }
                        if (minv[j] < delta) {
                            delta = minv[j];
                            j1 = j;
                        }
                    }
                }

                for (int j = 0; j <= n; j++) {
                    ops++;
                    if (used[j]) {
                        u[p[j]] += delta;
                        v[j] -= delta;
                    } else {
                        minv[j] -= delta;
                    }
                }
                j0 = j1;
            } while (p[j0] != 0);

            do {
                int j1 = way[j0];
                p[j0] = p[j1];
                j0 = j1;
            } while (j0 != 0);
        }

        // Extract real matched edges (ignore non-edges / dummy assignments)
        Map<String, String> donorToRecipient = new LinkedHashMap<>();
        Map<String, String> recipientToDonor = new LinkedHashMap<>();
        Map<String, EdgeEvaluation> pairEvaluations = new LinkedHashMap<>();
        double totalWeight = 0.0;

        for (int j = 1; j <= dCount; j++) {
            int i = p[j];
            if (i >= 1 && i <= rCount && feasibleMatrix[i - 1][j - 1]) {
                String rId = recipients.get(i - 1).getRecipientId();
                String dId = availableDonors.get(j - 1).getDonorId();
                donorToRecipient.put(dId, rId);
                recipientToDonor.put(rId, dId);
                EdgeEvaluation ev = evals[i - 1][j - 1];
                pairEvaluations.put(rId + "->" + dId, ev);
                totalWeight += ev.totalWeight;
                traceLogs.add(String.format(Locale.US,
                        "Assigned %s -> %s | W=%.2f (U=%.1f, S=%.1f, P=%.1f, km=%.0f)",
                        dId, rId, ev.totalWeight, ev.urgencyComponent, ev.scarcityComponent, ev.proximityComponent, ev.distanceKm));
            }
        }

        Map<String, Double> uDuals = new LinkedHashMap<>();
        for (int i = 1; i <= rCount; i++) {
            uDuals.put(recipients.get(i - 1).getRecipientId(), u[i] / (double) SCALE);
        }
        Map<String, Double> vDuals = new LinkedHashMap<>();
        for (int j = 1; j <= dCount; j++) {
            vDuals.put(availableDonors.get(j - 1).getDonorId(), v[j] / (double) SCALE);
        }

        traceLogs.add(String.format(Locale.US,
                "Hungarian completed: |M|=%d, totalWeight=%.2f, padded matrix=%dx%d.",
                donorToRecipient.size(), totalWeight, n, n));

        MatchingResponse.DualVariables dualVariables = new MatchingResponse.DualVariables(uDuals, vDuals);
        MatchingResponse.CostMatrixData costMatrix = new MatchingResponse.CostMatrixData(
                recipientIds, donorIds, rawWeights, displayCosts, feasibleMatrix, cardinalityBonus / (double) SCALE);

        double elapsedMs = (System.nanoTime() - startNs) / 1_000_000.0;
        return new Result(donorToRecipient, recipientToDonor, donorToRecipient.size(), totalWeight,
                pairEvaluations, dualVariables, costMatrix, traceLogs, ops, elapsedMs);
    }

    private Map<String, Double> zeroMap(List<String> keys) {
        Map<String, Double> m = new LinkedHashMap<>();
        for (String k : keys) m.put(k, 0.0);
        return m;
    }
}
