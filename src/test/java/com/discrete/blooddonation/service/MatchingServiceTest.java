package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.MatchingResponse;
import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.model.Recipient;
import com.discrete.blooddonation.model.UrgencyLevel;
import com.discrete.blooddonation.repository.DonorRepository;
import com.discrete.blooddonation.repository.RecipientRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@DisplayName("Matching Service Tests - Kuhn's Maximum Bipartite Matching Algorithm & Augmenting Paths")
class MatchingServiceTest {

    private DonorRepository donorRepository;
    private RecipientRepository recipientRepository;
    private BloodCompatibilityService compatibilityService;
    private MatchingService matchingService;

    @BeforeEach
    void setUp() {
        donorRepository = Mockito.mock(DonorRepository.class);
        recipientRepository = Mockito.mock(RecipientRepository.class);
        compatibilityService = new BloodCompatibilityService();
        matchingService = new MatchingService(donorRepository, recipientRepository, compatibilityService);
    }

    @Test
    @DisplayName("Augmenting Path Rearrangement: R1 matches D1; R2 arrives (can only take D1); Kuhn reroutes R1 to D2")
    void testAugmentingPathRearrangement() {
        // Setup:
        // Donor D1: O+ in Pune (Compatible with R1 [AB+] and R2 [O+])
        // Donor D2: A+ in Pune (Compatible with R1 [AB+] ONLY, not compatible with R2 [O+])
        // Recipient R1: AB+ in Pune (Compatible with D1 and D2)
        // Recipient R2: O+ in Pune (Compatible with D1 ONLY)

        Donor d1 = new Donor("D1", "Donor 1 (O+)", BloodGroup.O_PLUS, "Pune", true, "101", LocalDate.now());
        Donor d2 = new Donor("D2", "Donor 2 (A+)", BloodGroup.A_PLUS, "Pune", true, "102", LocalDate.now());

        Recipient r1 = new Recipient("R1", "Recipient 1 (AB+)", BloodGroup.AB_PLUS, "Pune", UrgencyLevel.MEDIUM, "r1@test.edu");
        Recipient r2 = new Recipient("R2", "Recipient 2 (O+)", BloodGroup.O_PLUS, "Pune", UrgencyLevel.MEDIUM, "r2@test.edu");

        // When processed in order [R1, R2]:
        // R1 will first match D1 (first in candidate list).
        // Then R2 needs D1. R2 cannot take D2 (A+ cannot donate to O+).
        // Kuhn's algorithm must explore augmenting path: R2 -> D1 -> R1 -> D2.
        // It reassigns R1 to D2 and matches R2 to D1!
        // Both recipients get matched, achieving max matching size = 2!

        when(donorRepository.findAll()).thenReturn(List.of(d1, d2));
        when(recipientRepository.findAll()).thenReturn(List.of(r1, r2));

        MatchingResponse response = matchingService.computeMaximumMatching(LocationMode.STRICT, false, List.of("R1", "R2"));

        assertEquals(2, response.getMatchingSize(), "Maximum matching size should be 2 via augmenting path rearrangement");
        assertEquals(0, response.getUnmatchedRecipients().size(), "Both recipients must be successfully matched");

        // Verify assignment:
        // R2 must be with D1 (since R2 can only receive from D1)
        // R1 must be with D2
        boolean r2MatchedWithD1 = response.getMatchedPairs().stream()
                .anyMatch(p -> p.getRecipientId().equals("R2") && p.getDonorId().equals("D1"));
        boolean r1MatchedWithD2 = response.getMatchedPairs().stream()
                .anyMatch(p -> p.getRecipientId().equals("R1") && p.getDonorId().equals("D2"));

        assertTrue(r2MatchedWithD1, "R2 must be matched to D1");
        assertTrue(r1MatchedWithD2, "R1 must have been reassigned to D2 via augmenting path");

        // Verify augmenting path trace was logged
        assertTrue(response.getAugmentingPathTrace().stream().anyMatch(t -> t.contains("Augmenting Path")),
                "Trace must record the augmenting path discovery");
    }

    @Test
    @DisplayName("Competing Recipients: Two recipients competing for a single available donor; one matched, one left unmatched")
    void testCompetingRecipientsBottleneck() {
        // Donor D104: B+ in Mumbai
        Donor d104 = new Donor("D104", "Ananya", BloodGroup.B_PLUS, "Mumbai", true, "104", LocalDate.now());

        // Both R105 and R106 are B+ in Mumbai, but there is only 1 B+ donor
        Recipient r105 = new Recipient("R105", "Rajesh", BloodGroup.B_PLUS, "Mumbai", UrgencyLevel.HIGH, "r105@test.edu");
        Recipient r106 = new Recipient("R106", "Fatima", BloodGroup.B_PLUS, "Mumbai", UrgencyLevel.CRITICAL, "r106@test.edu");

        when(donorRepository.findAll()).thenReturn(List.of(d104));
        when(recipientRepository.findAll()).thenReturn(List.of(r105, r106));

        // When urgency ordering is enabled: Fatima (CRITICAL) is processed before Rajesh (HIGH)
        MatchingResponse response = matchingService.computeMaximumMatching(LocationMode.STRICT, true, List.of("R105", "R106"));

        assertEquals(1, response.getMatchingSize(), "Only 1 match can be formed with 1 donor");
        assertEquals(1, response.getUnmatchedRecipients().size(), "One recipient must be reported unmatched");

        // Fatima (CRITICAL) gets the donor due to urgency prioritization
        assertEquals("R106", response.getMatchedPairs().get(0).getRecipientId());
        assertEquals("R105", response.getUnmatchedRecipients().get(0).getRecipientId());
    }

    @Test
    @DisplayName("STRICT vs PREFERRED mode matching: Inter-city donor matched in PREFERRED but excluded in STRICT")
    void testLocationModesMatching() {
        // Donor D_Mum in Mumbai (O-)
        Donor dMum = new Donor("D_MUM", "Priya", BloodGroup.O_MINUS, "Mumbai", true, "106", LocalDate.now());
        // Recipient R_Nashik in Nashik (B-)
        Recipient rNashik = new Recipient("R_NASHIK", "Meera", BloodGroup.B_MINUS, "Nashik", UrgencyLevel.CRITICAL, "r@test.edu");

        when(donorRepository.findAll()).thenReturn(List.of(dMum));
        when(recipientRepository.findAll()).thenReturn(List.of(rNashik));

        // In STRICT mode: Mumbai != Nashik -> 0 matches
        MatchingResponse strict = matchingService.computeMaximumMatching(LocationMode.STRICT, false, null);
        assertEquals(0, strict.getMatchingSize());
        assertEquals(1, strict.getUnmatchedRecipients().size());

        // In PREFERRED mode: Inter-city match permitted -> 1 match
        MatchingResponse preferred = matchingService.computeMaximumMatching(LocationMode.PREFERRED, false, null);
        assertEquals(1, preferred.getMatchingSize());
        assertEquals("D_MUM", preferred.getMatchedPairs().get(0).getDonorId());
        assertFalse(preferred.getMatchedPairs().get(0).isSameCity(), "Inter-city flag should be false for sameCity");
        assertEquals(170.0, preferred.getMatchedPairs().get(0).getDistanceKm(), 1e-9);
    }

    @Test
    @DisplayName("PREFERRED mode maxKm filtering: excludes Pune-Nashik (210 km) when maxKm=180 while keeping Mumbai-Nashik (170 km)")
    void testMaxKmFilteringInPreferredMode() {
        Donor dPune = new Donor("D_PUNE", "Pune Donor", BloodGroup.O_MINUS, "Pune", true, "101", LocalDate.now());
        Donor dMumbai = new Donor("D_MUM", "Mumbai Donor", BloodGroup.O_MINUS, "Mumbai", true, "102", LocalDate.now());
        Recipient rNashik = new Recipient("R_NAS", "Meera", BloodGroup.B_MINUS, "Nashik", UrgencyLevel.CRITICAL, "r@test.edu");

        when(donorRepository.findAll()).thenReturn(List.of(dPune));
        when(recipientRepository.findAll()).thenReturn(List.of(rNashik));

        MatchingResponse excluded = matchingService.computeMaximumMatching(LocationMode.PREFERRED, false, null, 180.0);
        assertEquals(0, excluded.getMatchingSize(), "Pune->Nashik (210 km) must be excluded when maxKm=180");

        MatchingResponse included = matchingService.computeMaximumMatching(LocationMode.PREFERRED, false, null, 250.0);
        assertEquals(1, included.getMatchingSize(), "Pune->Nashik (210 km) must be included when maxKm=250");
        assertEquals(210.0, included.getMatchedPairs().get(0).getDistanceKm(), 1e-9);

        when(donorRepository.findAll()).thenReturn(List.of(dPune, dMumbai));
        MatchingResponse prefersCloser = matchingService.computeMaximumMatching(LocationMode.PREFERRED, false, null, 180.0);
        assertEquals(1, prefersCloser.getMatchingSize());
        assertEquals("D_MUM", prefersCloser.getMatchedPairs().get(0).getDonorId());
        assertEquals(170.0, prefersCloser.getMatchedPairs().get(0).getDistanceKm(), 1e-9);
    }
}
