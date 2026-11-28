package com.discrete.blooddonation.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.Objects;

@Entity
@Table(name = "recipients")
public class Recipient {

    @Id
    @Column(name = "id", length = 50, nullable = false, unique = true)
    private String recipientId;

    @NotBlank(message = "Recipient name cannot be blank")
    @Column(name = "name", length = 100, nullable = false)
    private String name;

    @NotNull(message = "Required blood group is mandatory")
    @Enumerated(EnumType.STRING)
    @Column(name = "required_blood_group", length = 15, nullable = false)
    private BloodGroup requiredBloodGroup;

    @NotBlank(message = "City cannot be blank")
    @Column(name = "city", length = 100, nullable = false)
    private String city;

    @NotNull(message = "Urgency level is mandatory")
    @Enumerated(EnumType.STRING)
    @Column(name = "urgency", length = 20, nullable = false)
    private UrgencyLevel urgency = UrgencyLevel.MEDIUM;

    @Column(name = "contact", length = 50)
    private String contact;

    public Recipient() {
    }

    public Recipient(String recipientId, String name, BloodGroup requiredBloodGroup, String city, UrgencyLevel urgency, String contact) {
        this.recipientId = recipientId;
        this.name = name;
        this.requiredBloodGroup = requiredBloodGroup;
        this.city = city;
        this.urgency = urgency != null ? urgency : UrgencyLevel.MEDIUM;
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

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Recipient recipient = (Recipient) o;
        return Objects.equals(recipientId, recipient.recipientId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(recipientId);
    }

    @Override
    public String toString() {
        return "Recipient{" +
                "recipientId='" + recipientId + '\'' +
                ", name='" + name + '\'' +
                ", requiredBloodGroup=" + requiredBloodGroup +
                ", city='" + city + '\'' +
                ", urgency=" + urgency +
                '}';
    }
}
