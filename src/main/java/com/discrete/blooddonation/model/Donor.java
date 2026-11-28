package com.discrete.blooddonation.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.Objects;

@Entity
@Table(name = "donors")
public class Donor {

    @Id
    @Column(name = "id", length = 50, nullable = false, unique = true)
    private String donorId;

    @NotBlank(message = "Donor name cannot be blank")
    @Column(name = "name", length = 100, nullable = false)
    private String name;

    @NotNull(message = "Blood group is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "blood_group", length = 15, nullable = false)
    private BloodGroup bloodGroup;

    @NotBlank(message = "City cannot be blank")
    @Column(name = "city", length = 100, nullable = false)
    private String city;

    @Column(name = "available", nullable = false)
    private boolean available = true;

    @NotBlank(message = "Contact number cannot be blank")
    @Column(name = "contact_number", length = 30, nullable = false)
    private String contactNumber;

    @Column(name = "last_donation_date")
    private LocalDate lastDonationDate;

    public Donor() {
    }

    public Donor(String donorId, String name, BloodGroup bloodGroup, String city, boolean available, String contactNumber, LocalDate lastDonationDate) {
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

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Donor donor = (Donor) o;
        return Objects.equals(donorId, donor.donorId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(donorId);
    }

    @Override
    public String toString() {
        return "Donor{" +
                "donorId='" + donorId + '\'' +
                ", name='" + name + '\'' +
                ", bloodGroup=" + bloodGroup +
                ", city='" + city + '\'' +
                ", available=" + available +
                '}';
    }
}
