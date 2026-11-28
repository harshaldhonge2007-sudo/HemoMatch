package com.discrete.blooddonation.dto;

import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.model.Recipient;
import java.util.List;

public class CompatibleDonorDTO {

    private Recipient recipient;
    private LocationMode mode;
    private List<DonorMatchDetail> matches;
    private int totalCompatible;
    private int totalEligible;
    private String mathematicalNote;

    public static class DonorMatchDetail {
        private Donor donor;
        private boolean bloodCompatible;
        private boolean available;
        private boolean sameCity;
        private boolean eligible;
        private String reason;

        public DonorMatchDetail() {
        }

        public DonorMatchDetail(Donor donor, boolean bloodCompatible, boolean available, boolean sameCity, boolean eligible, String reason) {
            this.donor = donor;
            this.bloodCompatible = bloodCompatible;
            this.available = available;
            this.sameCity = sameCity;
            this.eligible = eligible;
            this.reason = reason;
        }

        public Donor getDonor() {
            return donor;
        }

        public void setDonor(Donor donor) {
            this.donor = donor;
        }

        public boolean isBloodCompatible() {
            return bloodCompatible;
        }

        public void setBloodCompatible(boolean bloodCompatible) {
            this.bloodCompatible = bloodCompatible;
        }

        public boolean isAvailable() {
            return available;
        }

        public void setAvailable(boolean available) {
            this.available = available;
        }

        public boolean isSameCity() {
            return sameCity;
        }

        public void setSameCity(boolean sameCity) {
            this.sameCity = sameCity;
        }

        public boolean isEligible() {
            return eligible;
        }

        public void setEligible(boolean eligible) {
            this.eligible = eligible;
        }

        public String getReason() {
            return reason;
        }

        public void setReason(String reason) {
            this.reason = reason;
        }
    }

    public CompatibleDonorDTO() {
    }

    public CompatibleDonorDTO(Recipient recipient, LocationMode mode, List<DonorMatchDetail> matches, int totalCompatible, int totalEligible, String mathematicalNote) {
        this.recipient = recipient;
        this.mode = mode;
        this.matches = matches;
        this.totalCompatible = totalCompatible;
        this.totalEligible = totalEligible;
        this.mathematicalNote = mathematicalNote;
    }

    public Recipient getRecipient() {
        return recipient;
    }

    public void setRecipient(Recipient recipient) {
        this.recipient = recipient;
    }

    public LocationMode getMode() {
        return mode;
    }

    public void setMode(LocationMode mode) {
        this.mode = mode;
    }

    public List<DonorMatchDetail> getMatches() {
        return matches;
    }

    public void setMatches(List<DonorMatchDetail> matches) {
        this.matches = matches;
    }

    public int getTotalCompatible() {
        return totalCompatible;
    }

    public void setTotalCompatible(int totalCompatible) {
        this.totalCompatible = totalCompatible;
    }

    public int getTotalEligible() {
        return totalEligible;
    }

    public void setTotalEligible(int totalEligible) {
        this.totalEligible = totalEligible;
    }

    public String getMathematicalNote() {
        return mathematicalNote;
    }

    public void setMathematicalNote(String mathematicalNote) {
        this.mathematicalNote = mathematicalNote;
    }
}
