package com.discrete.blooddonation.dto;

import com.discrete.blooddonation.model.BloodGroup;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.time.LocalDate;

public class DonorDTO {

    @NotBlank(message = "Donor ID cannot be blank")
    @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "Donor ID must be alphanumeric (e.g., D101, D1)")
    private String donorId;

    @NotBlank(message = "Donor name cannot be blank")
    private String name;

    @NotNull(message = "Blood group is required")
    private BloodGroup bloodGroup;

    @NotBlank(message = "City cannot be blank")
    private String city;

    private boolean available = true;

    @NotBlank(message = "Contact number cannot be blank")
    private String contactNumber;

    private LocalDate lastDonationDate;

    public DonorDTO() {
    }

    public DonorDTO(String donorId, String name, BloodGroup bloodGroup, String city, boolean available, String contactNumber, LocalDate lastDonationDate) {
        this.donorId = donorId;
        this.name = name;
        this.bloodGroup = bloodGroup;
        this.city = city;
        this.available = available;
        this.contactNumber = contactNumber;
        this.lastDonationDate = lastDonationDate;
    }

    public String getDonorId() {
        return donorId;
    }

    public void setDonorId(String donorId) {
        this.donorId = donorId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public BloodGroup getBloodGroup() {
        return bloodGroup;
    }

    public void setBloodGroup(BloodGroup bloodGroup) {
        this.bloodGroup = bloodGroup;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public boolean isAvailable() {
        return available;
    }

    public void setAvailable(boolean available) {
        this.available = available;
    }

    public String getContactNumber() {
        return contactNumber;
    }

    public void setContactNumber(String contactNumber) {
        this.contactNumber = contactNumber;
    }

    public LocalDate getLastDonationDate() {
        return lastDonationDate;
    }

    public void setLastDonationDate(LocalDate lastDonationDate) {
        this.lastDonationDate = lastDonationDate;
    }
}
