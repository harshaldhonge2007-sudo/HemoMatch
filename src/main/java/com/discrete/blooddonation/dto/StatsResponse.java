package com.discrete.blooddonation.dto;

public class StatsResponse {
    private long totalDonors;
    private long availableDonors;
    private long totalRecipients;
    private long eligibleEdgesCount;

    public StatsResponse() {
    }

    public StatsResponse(long totalDonors, long availableDonors, long totalRecipients, long eligibleEdgesCount) {
        this.totalDonors = totalDonors;
        this.availableDonors = availableDonors;
        this.totalRecipients = totalRecipients;
        this.eligibleEdgesCount = eligibleEdgesCount;
    }

    public long getTotalDonors() {
        return totalDonors;
    }

    public void setTotalDonors(long totalDonors) {
        this.totalDonors = totalDonors;
    }

    public long getAvailableDonors() {
        return availableDonors;
    }

    public void setAvailableDonors(long availableDonors) {
        this.availableDonors = availableDonors;
    }

    public long getTotalRecipients() {
        return totalRecipients;
    }

    public void setTotalRecipients(long totalRecipients) {
        this.totalRecipients = totalRecipients;
    }

    public long getEligibleEdgesCount() {
        return eligibleEdgesCount;
    }

    public void setEligibleEdgesCount(long eligibleEdgesCount) {
        this.eligibleEdgesCount = eligibleEdgesCount;
    }
}
