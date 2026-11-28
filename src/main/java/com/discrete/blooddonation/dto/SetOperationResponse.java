package com.discrete.blooddonation.dto;

import com.discrete.blooddonation.model.Donor;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class SetOperationResponse {

    private String operation;
    private String scope;
    private Set<String> universeIds;
    private Map<String, Set<String>> inputSets;
    private Set<String> resultIds;
    private List<Donor> resultDonors;
    private Map<String, Map<String, Boolean>> filterPassFail; // donorId -> {filterName: true/false}
    private String mathematicalFormula;
    private String mathematicalExplanation;
    private Map<String, Object> vennData;

    public SetOperationResponse() {
    }

    public String getOperation() {
        return operation;
    }

    public void setOperation(String operation) {
        this.operation = operation;
    }

    public String getScope() {
        return scope;
    }

    public void setScope(String scope) {
        this.scope = scope;
    }

    public Set<String> getUniverseIds() {
        return universeIds;
    }

    public void setUniverseIds(Set<String> universeIds) {
        this.universeIds = universeIds;
    }

    public Map<String, Set<String>> getInputSets() {
        return inputSets;
    }

    public void setInputSets(Map<String, Set<String>> inputSets) {
        this.inputSets = inputSets;
    }

    public Set<String> getResultIds() {
        return resultIds;
    }

    public void setResultIds(Set<String> resultIds) {
        this.resultIds = resultIds;
    }

    public List<Donor> getResultDonors() {
        return resultDonors;
    }

    public void setResultDonors(List<Donor> resultDonors) {
        this.resultDonors = resultDonors;
    }

    public Map<String, Map<String, Boolean>> getFilterPassFail() {
        return filterPassFail;
    }

    public void setFilterPassFail(Map<String, Map<String, Boolean>> filterPassFail) {
        this.filterPassFail = filterPassFail;
    }

    public String getMathematicalFormula() {
        return mathematicalFormula;
    }

    public void setMathematicalFormula(String mathematicalFormula) {
        this.mathematicalFormula = mathematicalFormula;
    }

    public String getMathematicalExplanation() {
        return mathematicalExplanation;
    }

    public void setMathematicalExplanation(String mathematicalExplanation) {
        this.mathematicalExplanation = mathematicalExplanation;
    }

    public Map<String, Object> getVennData() {
        return vennData;
    }

    public void setVennData(Map<String, Object> vennData) {
        this.vennData = vennData;
    }
}
