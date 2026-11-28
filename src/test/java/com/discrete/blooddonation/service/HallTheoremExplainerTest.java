package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.MatchingResponse;
import com.discrete.blooddonation.model.*;
import com.discrete.blooddonation.repository.DonorRepository;
import com.discrete.blooddonation.repository.RecipientRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.time.LocalDate;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@DisplayName("Hall's Theorem Explainer & Konig Minimum Vertex Cover Tests")
class HallTheoremExplainerTest {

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
    @DisplayName("Hall deficiency witness: 3 B- patients with only 2 compatible donors yields |N(S)| = 2 < |S| = 3")
    void testHallDeficiencySetWithUnmatchedPatient() {
        // 3 patients needing B-, only 2 compatible donors (1 B-, 1 O-), plus 1 unrelated A+ patient & A+ donor
        Donor d1 = new Donor("D1", "B- Donor", BloodGroup.B_MINUS, "Pune", true, "1", LocalDate.now());
        Donor d2 = new Donor("D2", "O- Donor", BloodGroup.O_MINUS, "Pune", true, "2", LocalDate.now());
        Donor d3 = new Donor("D3", "A+ Donor", BloodGroup.A_PLUS, "Pune", true, "3", LocalDate.now());

        Recipient r1 = new Recipient("R1", "Pat 1", BloodGroup.B_MINUS, "Pune", UrgencyLevel.CRITICAL, "c1");
        Recipient r2 = new Recipient("R2", "Pat 2", BloodGroup.B_MINUS, "Pune", UrgencyLevel.HIGH, "c2");
        Recipient r3 = new Recipient("R3", "Pat 3", BloodGroup.B_MINUS, "Pune", UrgencyLevel.MEDIUM, "c3");
        Recipient r4 = new Recipient("R4", "Pat 4", BloodGroup.A_PLUS, "Pune", UrgencyLevel.LOW, "c4");

        when(donorRepository.findAll()).thenReturn(List.of(d1, d2, d3));
        when(recipientRepository.findAll()).thenReturn(List.of(r1, r2, r3, r4));

        for (MatchingAlgorithm algo : MatchingAlgorithm.values()) {
            MatchingResponse res = matchingService.computeMaximumMatching(LocationMode.STRICT, true, null, 250.0, algo);

            assertEquals(3, res.getMatchingSize());
            assertEquals(1, res.getUnmatchedRecipients().size());
            assertEquals(1, res.getHallExplanations().size());

            MatchingResponse.HallExplanation hall = res.getHallExplanations().get(0);
            assertTrue(hall.getNeighborhoodSize() < hall.getDeficiencySize(),
                    "Hall witness must satisfy |N(S)| < |S|");
            assertEquals(3, hall.getDeficiencySize());
            assertEquals(2, hall.getNeighborhoodSize());
            assertEquals(1, hall.getDeficit());
            assertEquals(List.of("R1", "R2", "R3"), hall.getDeficiencySetS());
            assertEquals(List.of("D1", "D2"), hall.getNeighborhoodNS());
            assertTrue(hall.getReason().contains("3 patients"));
            assertTrue(hall.getReason().contains("2 compatible donors"));

            // Konig's theorem: |minimum vertex cover| == |M|
            MatchingResponse.MinimumVertexCover cover = res.getMinimumVertexCover();
            assertNotNull(cover);
            assertTrue(cover.isKonigVerified());
            assertEquals(res.getMatchingSize(), cover.getCoverSize());
            assertValidVertexCover(cover, List.of(d1, d2, d3), List.of(r1, r2, r3, r4));
        }
    }

    @Test
    @DisplayName("Scenario C in STRICT mode produces exact empty-neighborhood Hall witness for R102 (B- in Nashik)")
    void testZeroNeighborhoodHallWitness() {
        Donor d110 = new Donor("D110", "Tanvi", BloodGroup.AB_MINUS, "Nashik", true, "110", LocalDate.now());
        Recipient r102 = new Recipient("R102", "Meera", BloodGroup.B_MINUS, "Nashik", UrgencyLevel.CRITICAL, "c2");

        when(donorRepository.findAll()).thenReturn(List.of(d110));
        when(recipientRepository.findAll()).thenReturn(List.of(r102));

        MatchingResponse res = matchingService.computeMaximumMatching(LocationMode.STRICT, true, null);
        assertEquals(0, res.getMatchingSize());
        assertEquals(1, res.getHallExplanations().size());
        MatchingResponse.HallExplanation hall = res.getHallExplanations().get(0);
        assertEquals("R102", hall.getUnmatchedRecipientId());
        assertEquals(1, hall.getDeficiencySize());
        assertEquals(0, hall.getNeighborhoodSize());
        assertTrue(hall.getNeighborhoodSize() < hall.getDeficiencySize());
        assertTrue(res.getMinimumVertexCover().isKonigVerified());
        assertEquals(0, res.getMinimumVertexCover().getCoverSize());
    }

    @Test
    @DisplayName("Konig's theorem |cover| == |M| and Hall violation |N(S)| < |S| hold across 50 random graphs")
    void testKonigAndHallOnRandomGraphs() {
        Random rng = new Random(909L);
        BloodGroup[] groups = BloodGroup.values();
        String[] cities = new String[]{"Pune", "Mumbai", "Nashik"};

        for (int t = 0; t < 50; t++) {
            int dCount = 5 + rng.nextInt(12);
            int rCount = 5 + rng.nextInt(15);
            List<Donor> donors = new ArrayList<>();
            for (int i = 0; i < dCount; i++) {
                donors.add(new Donor("D" + i, "Donor " + i, groups[rng.nextInt(groups.length)],
                        cities[rng.nextInt(cities.length)], true, "0", LocalDate.now()));
            }
            List<Recipient> recipients = new ArrayList<>();
            for (int i = 0; i < rCount; i++) {
                recipients.add(new Recipient("R" + i, "Rec " + i, groups[rng.nextInt(groups.length)],
                        cities[rng.nextInt(cities.length)], UrgencyLevel.MEDIUM, "c"));
            }

            when(donorRepository.findAll()).thenReturn(donors);
            when(recipientRepository.findAll()).thenReturn(recipients);

            MatchingResponse res = matchingService.computeMaximumMatching(LocationMode.STRICT, true, null);
            assertEquals(res.getMatchingSize(), res.getMinimumVertexCover().getCoverSize(),
                    "Konig's theorem violated at trial " + t);
            assertTrue(res.getMinimumVertexCover().isKonigVerified());
            assertEquals(res.getUnmatchedRecipients().size(), res.getHallExplanations().size());

            for (MatchingResponse.HallExplanation hall : res.getHallExplanations()) {
                assertTrue(hall.getNeighborhoodSize() < hall.getDeficiencySize(),
                        "Hall witness violated |N(S)| < |S| at trial " + t);
            }
        }
    }

    private void assertValidVertexCover(MatchingResponse.MinimumVertexCover cover, List<Donor> donors, List<Recipient> recipients) {
        Set<String> rCover = new HashSet<>(cover.getRecipientCover());
        Set<String> dCover = new HashSet<>(cover.getDonorCover());
        for (Recipient r : recipients) {
            for (Donor d : donors) {
                if (d.isAvailable()
                        && compatibilityService.isCompatible(d.getBloodGroup(), r.getRequiredBloodGroup())
                        && d.getCity().equalsIgnoreCase(r.getCity())) {
                    assertTrue(rCover.contains(r.getRecipientId()) || dCover.contains(d.getDonorId()),
                            "Edge (" + d.getDonorId() + ", " + r.getRecipientId() + ") is not covered by vertex cover");
                }
            }
        }
    }
}
