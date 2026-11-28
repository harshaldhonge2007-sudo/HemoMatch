package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.SetOperationRequest;
import com.discrete.blooddonation.dto.SetOperationResponse;
import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.repository.DonorRepository;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Service implementing mathematical Set Theory operations using Java HashSet.
 * All operations (intersection, union, set difference) are executed on defensive copies
 * to guarantee that original sets are strictly immutable.
 */
@Service
public class SetTheoryService {

    private final DonorRepository donorRepository;

    public SetTheoryService(DonorRepository donorRepository) {
        this.donorRepository = donorRepository;
    }

    /**
     * Executes mathematical set intersection: A ∩ B = { x | x ∈ A ∧ x ∈ B }
     * Guaranteed non-mutating via defensive copy.
     */
    public <T> Set<T> intersection(Set<T> setA, Set<T> setB) {
        if (setA == null || setB == null) {
            return new HashSet<>();
        }
        Set<T> copyA = new HashSet<>(setA);
        copyA.retainAll(setB);
        return copyA;
    }

    /**
     * Executes mathematical set union: A ∪ B = { x | x ∈ A ∨ x ∈ B }
     * Guaranteed non-mutating via defensive copy.
     */
    public <T> Set<T> union(Set<T> setA, Set<T> setB) {
        Set<T> result = new HashSet<>();
        if (setA != null) {
            result.addAll(setA);
        }
        if (setB != null) {
            result.addAll(setB);
        }
        return result;
    }

    /**
     * Executes mathematical set relative complement / difference: A \ B = { x | x ∈ A ∧ x ∉ B }
     * Guaranteed non-mutating via defensive copy.
     */
    public <T> Set<T> difference(Set<T> setA, Set<T> setB) {
        if (setA == null) {
            return new HashSet<>();
        }
        Set<T> copyA = new HashSet<>(setA);
        if (setB != null) {
            copyA.removeAll(setB);
        }
        return copyA;
    }

    /**
     * Retrieves the universe of donors based on scope:
     * - DEMO: strict subset {D1, D2, D3, D4, D5}
     * - LIVE: all donors currently in repository
     */
    public List<Donor> getUniverseDonors(SetOperationRequest.ScopeType scope) {
        List<Donor> all = donorRepository.findAll();
        if (scope == SetOperationRequest.ScopeType.DEMO) {
            Set<String> demoIds = Set.of("D1", "D2", "D3", "D4", "D5");
            return all.stream()
                    .filter(d -> demoIds.contains(d.getDonorId()))
                    .sorted(Comparator.comparing(Donor::getDonorId))
                    .collect(Collectors.toList());
        }
        return all;
    }

    /**
     * Computes the set operation and full academic diagnostic breakdown.
     */
    public SetOperationResponse executeOperation(SetOperationRequest request) {
        List<Donor> universe = getUniverseDonors(request.getScope());
        Set<String> universeIds = universe.stream().map(Donor::getDonorId).collect(Collectors.toCollection(LinkedHashSet::new));
        Map<String, Donor> donorMap = universe.stream().collect(Collectors.toMap(Donor::getDonorId, d -> d));

        // Subsets defined by properties
        // Set 1: Blood Group Filter
        List<BloodGroup> targetBloodGroups = (request.getBloodGroups() != null && !request.getBloodGroups().isEmpty())
                ? request.getBloodGroups()
                : (request.getScope() == SetOperationRequest.ScopeType.DEMO ? List.of(BloodGroup.O_PLUS) : List.of());

        Set<String> bloodGroupSet = universe.stream()
                .filter(d -> targetBloodGroups.isEmpty() || targetBloodGroups.contains(d.getBloodGroup()))
                .map(Donor::getDonorId)
                .collect(Collectors.toCollection(HashSet::new));

        // Set 2: Availability Filter
        Boolean availableFilter = request.getAvailableOnly() != null ? request.getAvailableOnly() : Boolean.TRUE;
        Set<String> availabilitySet = universe.stream()
                .filter(d -> availableFilter == null || d.isAvailable() == availableFilter)
                .map(Donor::getDonorId)
                .collect(Collectors.toCollection(HashSet::new));

        // Set 3: City Filter
        String cityFilter = (request.getCity() != null && !request.getCity().trim().isEmpty())
                ? request.getCity().trim()
                : (request.getScope() == SetOperationRequest.ScopeType.DEMO ? "Pune" : null);

        Set<String> citySet = universe.stream()
                .filter(d -> cityFilter == null || d.getCity().equalsIgnoreCase(cityFilter))
                .map(Donor::getDonorId)
                .collect(Collectors.toCollection(HashSet::new));

        // Store named input sets
        Map<String, Set<String>> inputSets = new LinkedHashMap<>();
        String bloodLabel = targetBloodGroups.isEmpty() ? "All_BloodGroups" : "Blood_" + targetBloodGroups.stream().map(BloodGroup::getLabel).collect(Collectors.joining("_"));
        String availLabel = availableFilter != null && availableFilter ? "Available_Donors" : "All_Availability";
        String cityLabel = cityFilter != null ? "City_" + cityFilter : "All_Cities";

        inputSets.put(bloodLabel, new HashSet<>(bloodGroupSet));
        inputSets.put(availLabel, new HashSet<>(availabilitySet));
        inputSets.put(cityLabel, new HashSet<>(citySet));

        // Execute operation
        Set<String> resultSet;
        String formula;
        String explanation;

        SetOperationRequest.OperationType opType = request.getOperation() != null ? request.getOperation() : SetOperationRequest.OperationType.INTERSECTION;

        switch (opType) {
            case INTERSECTION:
                // S_blood ∩ S_available ∩ S_city
                Set<String> step1 = intersection(bloodGroupSet, availabilitySet);
                resultSet = intersection(step1, citySet);
                formula = bloodLabel + " ∩ " + availLabel + " ∩ " + cityLabel;
                explanation = "Intersection requires an element to belong to EVERY specified set simultaneously (logical AND). " +
                        "Only donors who satisfy all criteria are retained in the result.";
                break;
            case UNION:
                // S_blood ∪ S_available ∪ S_city
                Set<String> uStep1 = union(bloodGroupSet, availabilitySet);
                resultSet = union(uStep1, citySet);
                formula = bloodLabel + " ∪ " + availLabel + " ∪ " + cityLabel;
                explanation = "Union gathers all elements that belong to AT LEAST ONE of the specified sets (logical OR). " +
                        "Any donor meeting any criterion is included in the result.";
                break;
            case DIFFERENCE:
                // (S_blood ∩ S_available) \ S_city  or A \ B
                Set<String> baseEligible = intersection(bloodGroupSet, availabilitySet);
                resultSet = difference(baseEligible, citySet);
                formula = "(" + bloodLabel + " ∩ " + availLabel + ") \\ " + cityLabel;
                explanation = "Set difference (relative complement) retains elements belonging to the base set but EXCLUDES " +
                        "any element present in the subtracted set (logical NOT).";
                break;
            default:
                resultSet = new HashSet<>(universeIds);
                formula = "Universe D";
                explanation = "Default universe scope.";
        }

        // Per-donor pass/fail breakdown
        Map<String, Map<String, Boolean>> filterPassFail = new LinkedHashMap<>();
        for (Donor d : universe) {
            Map<String, Boolean> checks = new LinkedHashMap<>();
            checks.put("Blood Group Match (" + bloodLabel + ")", bloodGroupSet.contains(d.getDonorId()));
            checks.put("Availability Check (" + availLabel + ")", availabilitySet.contains(d.getDonorId()));
            checks.put("City Match (" + cityLabel + ")", citySet.contains(d.getDonorId()));
            checks.put("In Final Result", resultSet.contains(d.getDonorId()));
            filterPassFail.put(d.getDonorId(), checks);
        }

        // Result donor objects sorted by ID
        List<Donor> resultDonors = resultSet.stream()
                .filter(donorMap::containsKey)
                .map(donorMap::get)
                .sorted(Comparator.comparing(Donor::getDonorId))
                .collect(Collectors.toList());

        // Venn Diagram sets
        Map<String, Object> vennData = new HashMap<>();
        vennData.put("setA", bloodGroupSet);
        vennData.put("setB", availabilitySet);
        vennData.put("setC", citySet);
        vennData.put("labelA", bloodLabel);
        vennData.put("labelB", availLabel);
        vennData.put("labelC", cityLabel);
        vennData.put("intersectionAll", intersection(intersection(bloodGroupSet, availabilitySet), citySet));

        SetOperationResponse response = new SetOperationResponse();
        response.setOperation(opType.name());
        response.setScope(request.getScope() != null ? request.getScope().name() : "DEMO");
        response.setUniverseIds(universeIds);
        response.setInputSets(inputSets);
        response.setResultIds(resultSet);
        response.setResultDonors(resultDonors);
        response.setFilterPassFail(filterPassFail);
        response.setMathematicalFormula(formula);
        response.setMathematicalExplanation(explanation);
        response.setVennData(vennData);

        return response;
    }
}
