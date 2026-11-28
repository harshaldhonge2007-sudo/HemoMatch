package com.discrete.blooddonation.dto;

import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.UrgencyLevel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public class RecipientDTO {

    @NotBlank(message = "Recipient ID cannot be blank")
    @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "Recipient ID must be alphanumeric (e.g., R101, R1)")
    private String recipientId;

    @NotBlank(message = "Recipient name cannot be blank")
    private String name;

    @NotNull(message = "Required blood group is mandatory")
    private BloodGroup requiredBloodGroup;

    @NotBlank(message = "City cannot be blank")
    private String city;

    @NotNull(message = "Urgency level is mandatory")
    private UrgencyLevel urgency = UrgencyLevel.MEDIUM;

    private String contact;

    public RecipientDTO() {
    }

    public RecipientDTO(String recipientId, String name, BloodGroup requiredBloodGroup, String city, UrgencyLevel urgency, String contact) {
        this.recipientId = recipientId;
        this.name = name;
        this.requiredBloodGroup = requiredBloodGroup;
        this.city = city;
        this.urgency = urgency;
        this.contact = contact;
    }

    public String getRecipientId() {
        return recipientId;
    }

    public void setRecipientId(String recipientId) {
        this.recipientId = recipientId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public BloodGroup getRequiredBloodGroup() {
        return requiredBloodGroup;
    }

    public void setRequiredBloodGroup(BloodGroup requiredBloodGroup) {
        this.requiredBloodGroup = requiredBloodGroup;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public UrgencyLevel getUrgency() {
        return urgency;
    }

    public void setUrgency(UrgencyLevel urgency) {
        this.urgency = urgency;
    }

    public String getContact() {
        return contact;
    }

    public void setContact(String contact) {
        this.contact = contact;
    }
}
