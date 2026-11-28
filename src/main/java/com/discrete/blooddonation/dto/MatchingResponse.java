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
}
