package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.MatchingResponse;
import org.springframework.stereotype.Component;

import java.util.*;

/**
 * Hopcroft-Karp Maximum Bipartite Matching algorithm in O(E * sqrt(V)) time.
 *
 * Phase loop:
 *  1. BFS builds alternating layers starting from all free donors D_free.
 *  2. DFS follows only layer-increasing edges (dist[nextD] == dist[d] + 1) to find
 *     maximal sets of vertex-disjoint shortest augmenting paths.
 *  3. Repeat until BFS finds no augmenting path (Berge's Lemma guarantees optimality).
 */
@Component
public class HopcroftKarpMatcher {

    private static final int INF = Integer.MAX_VALUE;

    public static class Result {
        private final Map<String, String> donorToRecipient;
        private final Map<String, String> recipientToDonor;
        private final int matchingSize;
        private final List<MatchingResponse.PhaseTraceEntry> phaseTrace;
        private final List<String> traceLogs;
        private final long operationCount;
        private final double elapsedMs;

        public Result(Map<String, String> donorToRecipient,
                      Map<String, String> recipientToDonor,
                      int matchingSize,
                      List<MatchingResponse.PhaseTraceEntry> phaseTrace,
                      List<String> traceLogs,
                      long operationCount,
                      double elapsedMs) {
            this.donorToRecipient = donorToRecipient;
            this.recipientToDonor = recipientToDonor;
            this.matchingSize = matchingSize;
            this.phaseTrace = phaseTrace;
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

        public List<MatchingResponse.PhaseTraceEntry> getPhaseTrace() {
            return phaseTrace;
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

    /**
     * Executes Hopcroft-Karp given donor partition, recipient partition, and donor -> recipients adjacency list.
     */
    public Result match(List<String> donorIds,
                        List<String> recipientIds,
                        Map<String, List<String>> donorAdj) {
        long startNs = System.nanoTime();

        Map<String, String> pairD = new HashMap<>();
        Map<String, String> pairR = new HashMap<>();
        Map<String, Integer> distD = new HashMap<>();

        List<MatchingResponse.PhaseTraceEntry> phaseTrace = new ArrayList<>();
        List<String> traceLogs = new ArrayList<>();
        long[] ops = new long[]{0L};

        int matchingSize = 0;
        int phaseNumber = 0;

        traceLogs.add("Initialized Hopcroft-Karp O(E * sqrt(V)) Maximum Bipartite Matching.");
        traceLogs.add("Partition D (Available Donors): " + donorIds.size() + ", Partition R (Recipients): " + recipientIds.size() + ".");

        while (true) {
            int[] distNullHolder = new int[]{INF};
            int bfsLayers = runBfsFromFreeDonors(donorIds, donorAdj, pairD, pairR, distD, distNullHolder, ops);
            if (distNullHolder[0] == INF) {
                traceLogs.add("BFS phase termination: no augmenting path remains. Matching is provably maximum by Berge's Lemma.");
                break;
            }

            phaseNumber++;
            int pathsFoundInPhase = 0;
            int distNull = distNullHolder[0];

            for (String donorId : donorIds) {
                ops[0]++;
                if (!pairD.containsKey(donorId)) {
                    List<String> path = new ArrayList<>();
                    if (runLayerDfs(donorId, donorAdj, pairD, pairR, distD, distNull, path, ops)) {
                        pathsFoundInPhase++;
                        matchingSize++;
                        traceLogs.add("Phase " + phaseNumber + " augmenting path: " + String.join(" -> ", path));
                    }
                }
            }

            phaseTrace.add(new MatchingResponse.PhaseTraceEntry(
                    phaseNumber,
                    bfsLayers,
                    pathsFoundInPhase,
                    matchingSize
            ));
            traceLogs.add("Phase " + phaseNumber + " summary: layers=" + bfsLayers +
                    ", augmentingPaths=" + pathsFoundInPhase +
                    ", cumulative |M|=" + matchingSize + ".");
        }

        double elapsedMs = (System.nanoTime() - startNs) / 1_000_000.0;
        return new Result(pairD, pairR, matchingSize, phaseTrace, traceLogs, ops[0], elapsedMs);
    }

    private int runBfsFromFreeDonors(List<String> donorIds,
                                     Map<String, List<String>> donorAdj,
                                     Map<String, String> pairD,
                                     Map<String, String> pairR,
                                     Map<String, Integer> distD,
                                     int[] distNullHolder,
                                     long[] ops) {
        ArrayDeque<String> queue = new ArrayDeque<>();
        int distNull = INF;
        int maxDonorLayer = 0;

        for (String d : donorIds) {
            ops[0]++;
            if (!pairD.containsKey(d)) {
                distD.put(d, 0);
                queue.add(d);
            } else {
                distD.put(d, INF);
            }
        }

        while (!queue.isEmpty()) {
            String d = queue.poll();
            int layer = distD.get(d);
            if (layer > maxDonorLayer) {
                maxDonorLayer = layer;
            }

            if (layer < distNull) {
                List<String> neighbors = donorAdj.getOrDefault(d, Collections.emptyList());
                for (String r : neighbors) {
                    ops[0]++;
                    String matchedDonor = pairR.get(r);
                    if (matchedDonor == null) {
                        if (distNull == INF) {
                            distNull = layer + 1;
                        }
                    } else if (distD.getOrDefault(matchedDonor, INF) == INF) {
                        distD.put(matchedDonor, layer + 1);
                        queue.add(matchedDonor);
                    }
                }
            }
        }

        distNullHolder[0] = distNull;
        return distNull == INF ? 0 : distNull * 2;
    }

    private boolean runLayerDfs(String donorId,
                                Map<String, List<String>> donorAdj,
                                Map<String, String> pairD,
                                Map<String, String> pairR,
                                Map<String, Integer> distD,
                                int distNull,
                                List<String> pathOut,
                                long[] ops) {
        int currentLayer = distD.getOrDefault(donorId, INF);
        if (currentLayer == INF) {
            return false;
        }

        List<String> neighbors = donorAdj.getOrDefault(donorId, Collections.emptyList());
        for (String r : neighbors) {
            ops[0]++;
            String nextDonor = pairR.get(r);
            if (nextDonor == null) {
                if (currentLayer + 1 == distNull) {
                    pairR.put(r, donorId);
                    pairD.put(donorId, r);
                    pathOut.add(donorId);
                    pathOut.add(r);
                    return true;
                }
            } else if (distD.getOrDefault(nextDonor, INF) == currentLayer + 1) {
                if (runLayerDfs(nextDonor, donorAdj, pairD, pairR, distD, distNull, pathOut, ops)) {
                    pairR.put(r, donorId);
                    pairD.put(donorId, r);
                    pathOut.add(0, r);
                    pathOut.add(0, donorId);
                    return true;
                }
            }
        }

        distD.put(donorId, INF);
        return false;
    }
}
