package com.discrete.blooddonation.dto;

import com.discrete.blooddonation.model.BloodGroup;
import java.util.List;

public class SetOperationRequest {

    public enum OperationType {
        INTERSECTION,
        UNION,
        DIFFERENCE
    }

    public enum ScopeType {
        DEMO, // Academic demo limited to D1-D5
        LIVE  // All donors in database
    }

    private OperationType operation = OperationType.INTERSECTION;
    private ScopeType scope = ScopeType.DEMO;

    // Filters for creating sets
    private List<BloodGroup> bloodGroups; // e.g. [O_PLUS]
    private Boolean availableOnly;         // true/false/null
    private String city;                   // e.g. "Pune"

    // Custom sets if user selects manual IDs
    private List<String> setAIds;
    private List<String> setBIds;

    public SetOperationRequest() {
    }

    public OperationType getOperation() {
        return operation;
    }

    public void setOperation(OperationType operation) {
        this.operation = operation;
    }

    public ScopeType getScope() {
        return scope;
    }

    public void setScope(ScopeType scope) {
        this.scope = scope;
    }

    public List<BloodGroup> getBloodGroups() {
        return bloodGroups;
    }

    public void setBloodGroups(List<BloodGroup> bloodGroups) {
        this.bloodGroups = bloodGroups;
    }

    public Boolean getAvailableOnly() {
        return availableOnly;
    }

    public void setAvailableOnly(Boolean availableOnly) {
        this.availableOnly = availableOnly;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public List<String> getSetAIds() {
        return setAIds;
    }

    public void setSetAIds(List<String> setAIds) {
        this.setAIds = setAIds;
    }

    public List<String> getSetBIds() {
        return setBIds;
    }

    public void setSetBIds(List<String> setBIds) {
        this.setBIds = setBIds;
    }
}
