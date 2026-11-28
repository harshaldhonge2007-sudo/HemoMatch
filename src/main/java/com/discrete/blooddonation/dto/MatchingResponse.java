package com.discrete.blooddonation.dto;

import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.model.Recipient;
import java.util.List;

public class MatchingResponse {

    public static class MatchedPair {
        private String recipientId;
        private String recipientName;
        private String requiredBloodGroup;
        private String urgency;
        private String recipientCity;
        private String donorId;
        private String donorName;
        private String donorBloodGroup;
        private String donorCity;
        private boolean sameCity;
        private double distanceKm;
        private double urgencyScore;
        private double scarcityScore;
        private double proximityScore;
        private double urgencyComponent;
        private double scarcityComponent;
        private double proximityComponent;
        private double edgeWeight;

        public MatchedPair() {
        }

        public MatchedPair(String recipientId, String recipientName, String requiredBloodGroup, String urgency, String recipientCity,
                           String donorId, String donorName, String donorBloodGroup, String donorCity, boolean sameCity) {
            this(recipientId, recipientName, requiredBloodGroup, urgency, recipientCity,
                    donorId, donorName, donorBloodGroup, donorCity, sameCity, sameCity ? 0.0 : 0.0);
        }

        public MatchedPair(String recipientId, String recipientName, String requiredBloodGroup, String urgency, String recipientCity,
                           String donorId, String donorName, String donorBloodGroup, String donorCity, boolean sameCity, double distanceKm) {
            this.recipientId = recipientId;
            this.recipientName = recipientName;
            this.requiredBloodGroup = requiredBloodGroup;
            this.urgency = urgency;
            this.recipientCity = recipientCity;
            this.donorId = donorId;
            this.donorName = donorName;
            this.donorBloodGroup = donorBloodGroup;
            this.donorCity = donorCity;
            this.sameCity = sameCity;
            this.distanceKm = distanceKm;
        }

        public String getRecipientId() {
            return recipientId;
        }

        public void setRecipientId(String recipientId) {
            this.recipientId = recipientId;
        }

        public String getRecipientName() {
            return recipientName;
        }

        public void setRecipientName(String recipientName) {
            this.recipientName = recipientName;
        }

        public String getRequiredBloodGroup() {
            return requiredBloodGroup;
        }

        public void setRequiredBloodGroup(String requiredBloodGroup) {
            this.requiredBloodGroup = requiredBloodGroup;
        }

        public String getUrgency() {
            return urgency;
        }

        public void setUrgency(String urgency) {
            this.urgency = urgency;
        }

        public String getRecipientCity() {
            return recipientCity;
        }

        public void setRecipientCity(String recipientCity) {
            this.recipientCity = recipientCity;
        }

        public String getDonorId() {
            return donorId;
        }

        public void setDonorId(String donorId) {
            this.donorId = donorId;
        }

        public String getDonorName() {
            return donorName;
        }

        public void setDonorName(String donorName) {
            this.donorName = donorName;
        }

        public String getDonorBloodGroup() {
            return donorBloodGroup;
        }

        public void setDonorBloodGroup(String donorBloodGroup) {
            this.donorBloodGroup = donorBloodGroup;
        }

        public String getDonorCity() {
            return donorCity;
        }

        public void setDonorCity(String donorCity) {
            this.donorCity = donorCity;
        }

        public boolean isSameCity() {
            return sameCity;
        }

        public void setSameCity(boolean sameCity) {
            this.sameCity = sameCity;
        }

        public double getDistanceKm() {
            return distanceKm;
        }

        public void setDistanceKm(double distanceKm) {
            this.distanceKm = distanceKm;
        }

        public double getUrgencyScore() {
            return urgencyScore;
        }

        public void setUrgencyScore(double urgencyScore) {
            this.urgencyScore = urgencyScore;
        }

        public double getScarcityScore() {
            return scarcityScore;
        }

        public void setScarcityScore(double scarcityScore) {
            this.scarcityScore = scarcityScore;
        }

        public double getProximityScore() {
            return proximityScore;
        }

        public void setProximityScore(double proximityScore) {
            this.proximityScore = proximityScore;
        }

        public double getUrgencyComponent() {
            return urgencyComponent;
        }

        public void setUrgencyComponent(double urgencyComponent) {
            this.urgencyComponent = urgencyComponent;
        }

        public double getScarcityComponent() {
            return scarcityComponent;
        }

        public void setScarcityComponent(double scarcityComponent) {
            this.scarcityComponent = scarcityComponent;
        }

        public double getProximityComponent() {
            return proximityComponent;
        }

        public void setProximityComponent(double proximityComponent) {
            this.proximityComponent = proximityComponent;
        }

        public double getEdgeWeight() {
            return edgeWeight;
        }

        public void setEdgeWeight(double edgeWeight) {
            this.edgeWeight = edgeWeight;
        }
    }

    public static class DualVariables {
        private java.util.Map<String, Double> u;
        private java.util.Map<String, Double> v;

        public DualVariables() {
        }

        public DualVariables(java.util.Map<String, Double> u, java.util.Map<String, Double> v) {
            this.u = u;
            this.v = v;
        }

        public java.util.Map<String, Double> getU() {
            return u;
        }

        public void setU(java.util.Map<String, Double> u) {
            this.u = u;
        }

        public java.util.Map<String, Double> getV() {
            return v;
        }

        public void setV(java.util.Map<String, Double> v) {
            this.v = v;
        }
    }

    public static class CostMatrixData {
        private List<String> recipientIds;
        private List<String> donorIds;
        private double[][] weights;
        private double[][] costs;
        private boolean[][] compatible;
        private double cardinalityBonus;

        public CostMatrixData() {
        }

        public CostMatrixData(List<String> recipientIds,
                              List<String> donorIds,
                              double[][] weights,
                              double[][] costs,
                              boolean[][] compatible,
                              double cardinalityBonus) {
            this.recipientIds = recipientIds;
            this.donorIds = donorIds;
            this.weights = weights;
            this.costs = costs;
            this.compatible = compatible;
            this.cardinalityBonus = cardinalityBonus;
        }

        public List<String> getRecipientIds() {
            return recipientIds;
        }

        public void setRecipientIds(List<String> recipientIds) {
            this.recipientIds = recipientIds;
        }

        public List<String> getDonorIds() {
            return donorIds;
        }

        public void setDonorIds(List<String> donorIds) {
            this.donorIds = donorIds;
        }

        public double[][] getWeights() {
            return weights;
        }

        public void setWeights(double[][] weights) {
            this.weights = weights;
        }

        public double[][] getCosts() {
            return costs;
        }

        public void setCosts(double[][] costs) {
            this.costs = costs;
        }

        public boolean[][] getCompatible() {
            return compatible;
        }

        public void setCompatible(boolean[][] compatible) {
            this.compatible = compatible;
        }

        public double getCardinalityBonus() {
            return cardinalityBonus;
        }

        public void setCardinalityBonus(double cardinalityBonus) {
            this.cardinalityBonus = cardinalityBonus;
        }
    }

    public static class HallExplanation {
        private String unmatchedRecipientId;
        private List<String> deficiencySetS;
        private List<String> neighborhoodNS;
        private int deficiencySize;
        private int neighborhoodSize;
        private int deficit;
        private String reason;

        public HallExplanation() {
        }

        public HallExplanation(String unmatchedRecipientId,
                               List<String> deficiencySetS,
                               List<String> neighborhoodNS,
                               int deficiencySize,
                               int neighborhoodSize,
                               int deficit,
                               String reason) {
            this.unmatchedRecipientId = unmatchedRecipientId;
            this.deficiencySetS = deficiencySetS;
            this.neighborhoodNS = neighborhoodNS;
            this.deficiencySize = deficiencySize;
            this.neighborhoodSize = neighborhoodSize;
            this.deficit = deficit;
            this.reason = reason;
        }

        public String getUnmatchedRecipientId() {
            return unmatchedRecipientId;
        }

        public void setUnmatchedRecipientId(String unmatchedRecipientId) {
            this.unmatchedRecipientId = unmatchedRecipientId;
        }

        public List<String> getDeficiencySetS() {
            return deficiencySetS;
        }

        public void setDeficiencySetS(List<String> deficiencySetS) {
            this.deficiencySetS = deficiencySetS;
        }

        public List<String> getNeighborhoodNS() {
            return neighborhoodNS;
        }

        public void setNeighborhoodNS(List<String> neighborhoodNS) {
            this.neighborhoodNS = neighborhoodNS;
        }

        public int getDeficiencySize() {
            return deficiencySize;
        }

        public void setDeficiencySize(int deficiencySize) {
            this.deficiencySize = deficiencySize;
        }

        public int getNeighborhoodSize() {
            return neighborhoodSize;
        }

        public void setNeighborhoodSize(int neighborhoodSize) {
            this.neighborhoodSize = neighborhoodSize;
        }

        public int getDeficit() {
            return deficit;
        }

        public void setDeficit(int deficit) {
            this.deficit = deficit;
        }

        public String getReason() {
            return reason;
        }

        public void setReason(String reason) {
            this.reason = reason;
        }
    }

    public static class MinimumVertexCover {
        private List<String> recipientCover;
        private List<String> donorCover;
        private int coverSize;
        private int matchingSize;
        private boolean konigVerified;

        public MinimumVertexCover() {
        }

        public MinimumVertexCover(List<String> recipientCover,
                                  List<String> donorCover,
                                  int coverSize,
                                  int matchingSize,
                                  boolean konigVerified) {
            this.recipientCover = recipientCover;
            this.donorCover = donorCover;
            this.coverSize = coverSize;
            this.matchingSize = matchingSize;
            this.konigVerified = konigVerified;
        }

        public List<String> getRecipientCover() {
            return recipientCover;
        }

        public void setRecipientCover(List<String> recipientCover) {
            this.recipientCover = recipientCover;
        }

        public List<String> getDonorCover() {
            return donorCover;
        }

        public void setDonorCover(List<String> donorCover) {
            this.donorCover = donorCover;
        }

        public int getCoverSize() {
            return coverSize;
        }

        public void setCoverSize(int coverSize) {
            this.coverSize = coverSize;
        }

        public int getMatchingSize() {
            return matchingSize;
        }

        public void setMatchingSize(int matchingSize) {
            this.matchingSize = matchingSize;
        }

        public boolean isKonigVerified() {
            return konigVerified;
        }

        public void setKonigVerified(boolean konigVerified) {
            this.konigVerified = konigVerified;
        }
    }

    public static class PhaseTraceEntry {
        private int phaseNumber;
        private int layerCount;
        private int augmentingPathsFound;
        private int matchingSizeAfterPhase;

        public PhaseTraceEntry() {
        }

        public PhaseTraceEntry(int phaseNumber, int layerCount, int augmentingPathsFound, int matchingSizeAfterPhase) {
            this.phaseNumber = phaseNumber;
            this.layerCount = layerCount;
            this.augmentingPathsFound = augmentingPathsFound;
            this.matchingSizeAfterPhase = matchingSizeAfterPhase;
        }

        public int getPhaseNumber() {
            return phaseNumber;
        }

        public void setPhaseNumber(int phaseNumber) {
            this.phaseNumber = phaseNumber;
        }

        public int getLayerCount() {
            return layerCount;
        }

        public void setLayerCount(int layerCount) {
            this.layerCount = layerCount;
        }

        public int getAugmentingPathsFound() {
            return augmentingPathsFound;
        }

        public void setAugmentingPathsFound(int augmentingPathsFound) {
            this.augmentingPathsFound = augmentingPathsFound;
        }

        public int getMatchingSizeAfterPhase() {
            return matchingSizeAfterPhase;
        }

        public void setMatchingSizeAfterPhase(int matchingSizeAfterPhase) {
            this.matchingSizeAfterPhase = matchingSizeAfterPhase;
        }
    }

    private List<MatchedPair> matchedPairs;
    private List<Recipient> unmatchedRecipients;
    private List<Donor> unmatchedDonors;
    private int matchingSize;
    private int totalRecipientsConsidered;
    private int totalDonorsAvailable;
    private List<String> augmentingPathTrace;
    private String complexityAnalysis;
    private boolean urgencyOrderingApplied;
    private String mode;
    private Double maxKm;
    private String algorithm;
    private List<PhaseTraceEntry> phaseTrace;
    private long operationCount;
    private double elapsedMs;
    private Double totalWeight;
    private MatchingWeights weightsUsed;
    private DualVariables dualVariables;
    private CostMatrixData costMatrix;
    private List<HallExplanation> hallExplanations;
    private MinimumVertexCover minimumVertexCover;

    public MatchingResponse() {
    }

    public List<MatchedPair> getMatchedPairs() {
        return matchedPairs;
    }

    public void setMatchedPairs(List<MatchedPair> matchedPairs) {
        this.matchedPairs = matchedPairs;
    }

    public List<Recipient> getUnmatchedRecipients() {
        return unmatchedRecipients;
    }

    public void setUnmatchedRecipients(List<Recipient> unmatchedRecipients) {
        this.unmatchedRecipients = unmatchedRecipients;
    }

    public List<Donor> getUnmatchedDonors() {
        return unmatchedDonors;
    }

    public void setUnmatchedDonors(List<Donor> unmatchedDonors) {
        this.unmatchedDonors = unmatchedDonors;
    }

    public int getMatchingSize() {
        return matchingSize;
    }

    public void setMatchingSize(int matchingSize) {
        this.matchingSize = matchingSize;
    }

    public int getTotalRecipientsConsidered() {
        return totalRecipientsConsidered;
    }

    public void setTotalRecipientsConsidered(int totalRecipientsConsidered) {
        this.totalRecipientsConsidered = totalRecipientsConsidered;
    }

    public int getTotalDonorsAvailable() {
        return totalDonorsAvailable;
    }

    public void setTotalDonorsAvailable(int totalDonorsAvailable) {
        this.totalDonorsAvailable = totalDonorsAvailable;
    }

    public List<String> getAugmentingPathTrace() {
        return augmentingPathTrace;
    }

    public void setAugmentingPathTrace(List<String> augmentingPathTrace) {
        this.augmentingPathTrace = augmentingPathTrace;
    }

    public String getComplexityAnalysis() {
        return complexityAnalysis;
    }

    public void setComplexityAnalysis(String complexityAnalysis) {
        this.complexityAnalysis = complexityAnalysis;
    }

    public boolean isUrgencyOrderingApplied() {
        return urgencyOrderingApplied;
    }

    public void setUrgencyOrderingApplied(boolean urgencyOrderingApplied) {
        this.urgencyOrderingApplied = urgencyOrderingApplied;
    }

    public String getMode() {
        return mode;
    }

    public void setMode(String mode) {
        this.mode = mode;
    }

    public Double getMaxKm() {
        return maxKm;
    }

    public void setMaxKm(Double maxKm) {
        this.maxKm = maxKm;
    }

    public String getAlgorithm() {
        return algorithm;
    }

    public void setAlgorithm(String algorithm) {
        this.algorithm = algorithm;
    }

    public List<PhaseTraceEntry> getPhaseTrace() {
        return phaseTrace;
    }

    public void setPhaseTrace(List<PhaseTraceEntry> phaseTrace) {
        this.phaseTrace = phaseTrace;
    }

    public long getOperationCount() {
        return operationCount;
    }

    public void setOperationCount(long operationCount) {
        this.operationCount = operationCount;
    }

    public double getElapsedMs() {
        return elapsedMs;
    }

    public void setElapsedMs(double elapsedMs) {
        this.elapsedMs = elapsedMs;
    }

    public Double getTotalWeight() {
        return totalWeight;
    }

    public void setTotalWeight(Double totalWeight) {
        this.totalWeight = totalWeight;
    }

    public MatchingWeights getWeightsUsed() {
        return weightsUsed;
    }

    public void setWeightsUsed(MatchingWeights weightsUsed) {
        this.weightsUsed = weightsUsed;
    }

    public DualVariables getDualVariables() {
        return dualVariables;
    }

    public void setDualVariables(DualVariables dualVariables) {
        this.dualVariables = dualVariables;
    }

    public CostMatrixData getCostMatrix() {
        return costMatrix;
    }

    public void setCostMatrix(CostMatrixData costMatrix) {
        this.costMatrix = costMatrix;
    }

    public List<HallExplanation> getHallExplanations() {
        return hallExplanations;
    }

    public void setHallExplanations(List<HallExplanation> hallExplanations) {
        this.hallExplanations = hallExplanations;
    }

    public MinimumVertexCover getMinimumVertexCover() {
        return minimumVertexCover;
    }

    public void setMinimumVertexCover(MinimumVertexCover minimumVertexCover) {
        this.minimumVertexCover = minimumVertexCover;
    }
}
