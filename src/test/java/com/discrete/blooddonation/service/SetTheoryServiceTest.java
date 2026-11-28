package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.SetOperationRequest;
import com.discrete.blooddonation.dto.SetOperationResponse;
import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.repository.DonorRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@DisplayName("Set Theory Service Tests - Intersection, Union, Difference, Immutability & Academic Demo")
class SetTheoryServiceTest {

    private DonorRepository donorRepository;
    private SetTheoryService setTheoryService;

    @BeforeEach
    void setUp() {
        donorRepository = Mockito.mock(DonorRepository.class);
        setTheoryService = new SetTheoryService(donorRepository);
    }

    @Test
    @DisplayName("Set Intersection: A ∩ B correctly computes common elements and preserves originals")
    void testIntersectionWithImmutability() {
        Set<String> setA = new HashSet<>(Set.of("D1", "D2", "D3"));
        Set<String> setB = new HashSet<>(Set.of("D2", "D3", "D4"));

        Set<String> originalA = new HashSet<>(setA);
        Set<String> originalB = new HashSet<>(setB);

        Set<String> result = setTheoryService.intersection(setA, setB);

        assertEquals(Set.of("D2", "D3"), result);
        assertEquals(originalA, setA, "Set A must NOT be mutated during intersection");
        assertEquals(originalB, setB, "Set B must NOT be mutated during intersection");
    }

    @Test
    @DisplayName("Set Union: A ∪ B correctly merges sets without duplicating elements")
    void testUnionWithImmutability() {
        Set<String> setA = new HashSet<>(Set.of("D1", "D2"));
        Set<String> setB = new HashSet<>(Set.of("D2", "D3"));

        Set<String> originalA = new HashSet<>(setA);
        Set<String> originalB = new HashSet<>(setB);

        Set<String> result = setTheoryService.union(setA, setB);

        assertEquals(Set.of("D1", "D2", "D3"), result);
        assertEquals(originalA, setA, "Set A must NOT be mutated during union");
        assertEquals(originalB, setB, "Set B must NOT be mutated during union");
    }

    @Test
    @DisplayName("Set Difference: A \\ B retains elements in A that are not in B")
    void testDifferenceWithImmutability() {
        Set<String> setA = new HashSet<>(Set.of("D1", "D2", "D3", "D4"));
        Set<String> setB = new HashSet<>(Set.of("D2", "D4"));

        Set<String> originalA = new HashSet<>(setA);
        Set<String> originalB = new HashSet<>(setB);

        Set<String> result = setTheoryService.difference(setA, setB);

        assertEquals(Set.of("D1", "D3"), result);
        assertEquals(originalA, setA, "Set A must NOT be mutated during difference");
        assertEquals(originalB, setB, "Set B must NOT be mutated during difference");
    }

    @Test
    @DisplayName("Scenario A Academic Demo: D1-D5 exact evaluation yielding {D1, D4}")
    void testAcademicDemoUniverseScenarioA() {
        // Seed D1-D5 exactly as specified
        List<Donor> seedDonors = List.of(
                new Donor("D1", "Aarav Sharma", BloodGroup.O_PLUS, "Pune", true, "+91-98201-00001", LocalDate.now()),
                new Donor("D2", "Rohan Verma", BloodGroup.A_PLUS, "Mumbai", true, "+91-98201-00002", LocalDate.now()),
                new Donor("D3", "Neha Kulkarni", BloodGroup.B_PLUS, "Pune", false, "+91-98201-00003", LocalDate.now()),
                new Donor("D4", "Pooja Patil", BloodGroup.O_PLUS, "Pune", true, "+91-98201-00004", LocalDate.now()),
                new Donor("D5", "Vikram Joshi", BloodGroup.AB_PLUS, "Pune", true, "+91-98201-00005", LocalDate.now())
        );

        when(donorRepository.findAll()).thenReturn(seedDonors);

        SetOperationRequest req = new SetOperationRequest();
        req.setScope(SetOperationRequest.ScopeType.DEMO);
        req.setOperation(SetOperationRequest.OperationType.INTERSECTION);
        req.setBloodGroups(List.of(BloodGroup.O_PLUS));
        req.setAvailableOnly(true);
        req.setCity("Pune");

        SetOperationResponse response = setTheoryService.executeOperation(req);

        // Verification of subsets:
        // O+ = {D1, D4}
        // Available = {D1, D2, D4, D5}
        // Pune = {D1, D3, D4}
        // Intersection = {D1, D4}
        assertEquals(Set.of("D1", "D4"), response.getResultIds(),
                "Scenario A must strictly produce {D1, D4}");
        assertEquals(2, response.getResultDonors().size());
        assertTrue(response.getResultDonors().stream().anyMatch(d -> d.getDonorId().equals("D1")));
        assertTrue(response.getResultDonors().stream().anyMatch(d -> d.getDonorId().equals("D4")));

        // Check diagnostic pass/fail for D3 (fails availability)
        assertTrue(response.getFilterPassFail().containsKey("D3"));
        assertFalse(response.getFilterPassFail().get("D3").get("In Final Result"));
        assertFalse(response.getFilterPassFail().get("D3").get("Availability Check (Available_Donors)"));

        // Check diagnostic pass/fail for D2 (fails city Pune)
        assertFalse(response.getFilterPassFail().get("D2").get("City Match (City_Pune)"));
    }
}
