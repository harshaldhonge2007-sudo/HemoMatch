package com.discrete.blooddonation.service;

import com.discrete.blooddonation.controller.MatchingController;
import com.discrete.blooddonation.dto.BenchmarkResponse;
import com.discrete.blooddonation.dto.MatchingResponse;
import com.discrete.blooddonation.model.*;
import com.discrete.blooddonation.repository.DonorRepository;
import com.discrete.blooddonation.repository.RecipientRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@DisplayName("Hopcroft-Karp Matcher Tests - O(E*sqrt(V)) Phase Trace, Invariants & 200 Random Graphs")
class HopcroftKarpMatcherTest {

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

    private List<Donor> seededDonors() {
        return List.of(
                new Donor("D1", "Aarav", BloodGroup.O_PLUS, "Pune", true, "1", LocalDate.now()),
                new Donor("D2", "Rohan", BloodGroup.A_PLUS, "Mumbai", true, "2", LocalDate.now()),
                new Donor("D3", "Neha", BloodGroup.B_PLUS, "Pune", false, "3", LocalDate.now()),
                new Donor("D4", "Pooja", BloodGroup.O_PLUS, "Pune", true, "4", LocalDate.now()),
                new Donor("D5", "Vikram", BloodGroup.AB_PLUS, "Pune", true, "5", LocalDate.now()),
                new Donor("D101", "Aditya", BloodGroup.O_PLUS, "Pune", true, "101", LocalDate.now()),
                new Donor("D102", "Sneha", BloodGroup.A_PLUS, "Pune", true, "102", LocalDate.now()),
                new Donor("D103", "Karan", BloodGroup.O_MINUS, "Pune", true, "103", LocalDate.now()),
                new Donor("D104", "Ananya", BloodGroup.B_PLUS, "Mumbai", true, "104", LocalDate.now()),
                new Donor("D105", "Siddharth", BloodGroup.B_PLUS, "Mumbai", true, "105", LocalDate.now()),
                new Donor("D106", "Priya", BloodGroup.O_MINUS, "Mumbai", true, "106", LocalDate.now()),
                new Donor("D107", "Rahul", BloodGroup.A_MINUS, "Pune", false, "107", LocalDate.now()),
                new Donor("D108", "Kavita", BloodGroup.A_MINUS, "Mumbai", true, "108", LocalDate.now()),
                new Donor("D109", "Manish", BloodGroup.B_MINUS, "Pune", true, "109", LocalDate.now()),
                new Donor("D110", "Tanvi", BloodGroup.AB_MINUS, "Nashik", true, "110", LocalDate.now())
        );
    }

    private List<Recipient> seededRecipients() {
        return List.of(
                new Recipient("R101", "Arjun", BloodGroup.AB_PLUS, "Pune", UrgencyLevel.HIGH, "c1"),
                new Recipient("R102", "Meera", BloodGroup.B_MINUS, "Nashik", UrgencyLevel.CRITICAL, "c2"),
                new Recipient("R103", "Devendra", BloodGroup.A_MINUS, "Pune", UrgencyLevel.MEDIUM, "c3"),
                new Recipient("R104", "Sunita", BloodGroup.A_PLUS, "Pune", UrgencyLevel.LOW, "c4"),
                new Recipient("R105", "Rajesh", BloodGroup.B_PLUS, "Mumbai", UrgencyLevel.HIGH, "c5"),
                new Recipient("R106", "Fatima", BloodGroup.B_PLUS, "Mumbai", UrgencyLevel.CRITICAL, "c6"),
                new Recipient("R107", "Gaurav", BloodGroup.O_MINUS, "Pune", UrgencyLevel.CRITICAL, "c7")
        );
    }

    @Test
    @DisplayName("Hopcroft-Karp matches Kuhn's |M| on all seeded scenarios A-F in both STRICT and PREFERRED modes")
    void testMatchesKuhnOnSeededScenarios() {
        when(donorRepository.findAll()).thenReturn(seededDonors());
        when(recipientRepository.findAll()).thenReturn(seededRecipients());

        for (LocationMode mode : LocationMode.values()) {
            MatchingResponse kuhn = matchingService.computeMaximumMatching(mode, true, null, 250.0, MatchingAlgorithm.KUHN);
            MatchingResponse hk = matchingService.computeMaximumMatching(mode, true, null, 250.0, MatchingAlgorithm.HOPCROFT_KARP);

            assertEquals(kuhn.getMatchingSize(), hk.getMatchingSize(),
                    "Cardinality |M| must match Kuhn in mode " + mode);
            assertEquals("HOPCROFT_KARP", hk.getAlgorithm());
            assertNotNull(hk.getPhaseTrace());
            assertFalse(hk.getPhaseTrace().isEmpty(), "Phase trace should record at least 1 BFS/DFS phase");
            assertTrue(hk.getOperationCount() > 0);
            assertValidMatching(hk, seededDonors(), seededRecipients());
        }

        // Scenario F subset: R105 & R106 competing in Mumbai
        MatchingResponse fKuhn = matchingService.computeMaximumMatching(LocationMode.STRICT, true, List.of("R105", "R106"), 250.0, MatchingAlgorithm.KUHN);
        MatchingResponse fHk = matchingService.computeMaximumMatching(LocationMode.STRICT, true, List.of("R105", "R106"), 250.0, MatchingAlgorithm.HOPCROFT_KARP);
        assertEquals(2, fKuhn.getMatchingSize());
        assertEquals(2, fHk.getMatchingSize());
    }

    @Test
    @DisplayName("Hopcroft-Karp equals Kuhn cardinality on 200 seeded random bipartite graphs")
    void testMatchesKuhnOn200RandomGraphs() {
        Random rng = new Random(2026L);
        BloodGroup[] groups = BloodGroup.values();
        String[] cities = new String[]{"Pune", "Mumbai", "Nashik"};

        for (int trial = 0; trial < 200; trial++) {
            int numDonors = 4 + rng.nextInt(25);
            int numRecipients = 4 + rng.nextInt(25);
            LocationMode mode = rng.nextBoolean() ? LocationMode.PREFERRED : LocationMode.STRICT;

            List<Donor> donors = new ArrayList<>();
            for (int i = 0; i < numDonors; i++) {
                donors.add(new Donor(
                        "D" + i,
                        "Donor " + i,
                        groups[rng.nextInt(groups.length)],
                        cities[rng.nextInt(cities.length)],
                        rng.nextDouble() < 0.85,
                        "000",
                        LocalDate.now()
                ));
            }

            List<Recipient> recipients = new ArrayList<>();
            for (int i = 0; i < numRecipients; i++) {
                recipients.add(new Recipient(
                        "R" + i,
                        "Recipient " + i,
                        groups[rng.nextInt(groups.length)],
                        cities[rng.nextInt(cities.length)],
                        UrgencyLevel.values()[rng.nextInt(UrgencyLevel.values().length)],
                        "test@sample.edu"
                ));
            }

            when(donorRepository.findAll()).thenReturn(donors);
            when(recipientRepository.findAll()).thenReturn(recipients);

            MatchingResponse kuhn = matchingService.computeMaximumMatching(mode, rng.nextBoolean(), null, 250.0, MatchingAlgorithm.KUHN);
            MatchingResponse hk = matchingService.computeMaximumMatching(mode, rng.nextBoolean(), null, 250.0, MatchingAlgorithm.HOPCROFT_KARP);

            assertEquals(kuhn.getMatchingSize(), hk.getMatchingSize(),
                    "Trial " + trial + " failed: HK |M| != Kuhn |M|");
            assertValidMatching(hk, donors, recipients);
        }
    }

    @Test
    @DisplayName("Benchmark endpoint returns deterministic operation counts and matching sizes")
    void testBenchmarkEndpoint() throws Exception {
        BenchmarkResponse bench1 = matchingService.benchmarkAlgorithms(List.of(10, 25, 50), 42L);
        BenchmarkResponse bench2 = matchingService.benchmarkAlgorithms(List.of(10, 25, 50), 42L);

        assertEquals(3, bench1.getResults().size());
        for (int i = 0; i < 3; i++) {
            BenchmarkResponse.BenchmarkPoint p1 = bench1.getResults().get(i);
            BenchmarkResponse.BenchmarkPoint p2 = bench2.getResults().get(i);
            assertEquals(p1.getMatchingSize(), p2.getMatchingSize());
            assertEquals(p1.getKuhnOperations(), p2.getKuhnOperations(), "Kuhn op count must be deterministic");
            assertEquals(p1.getHopcroftKarpOperations(), p2.getHopcroftKarpOperations(), "HK op count must be deterministic");
            assertTrue(p1.getKuhnOperations() > 0 && p1.getHopcroftKarpOperations() > 0);
        }

        MatchingController controller = new MatchingController(matchingService);
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(controller).build();
        mockMvc.perform(get("/api/matching/benchmark?sizes=10,25&seed=42"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seed").value(42))
                .andExpect(jsonPath("$.results.length()").value(2))
                .andExpect(jsonPath("$.results[0].size").value(10))
                .andExpect(jsonPath("$.results[1].size").value(25));
    }

    private void assertValidMatching(MatchingResponse res, List<Donor> donors, List<Recipient> recipients) {
        Map<String, Donor> dMap = new HashMap<>();
        for (Donor d : donors) dMap.put(d.getDonorId(), d);
        Map<String, Recipient> rMap = new HashMap<>();
        for (Recipient r : recipients) rMap.put(r.getRecipientId(), r);

        Set<String> usedDonors = new HashSet<>();
        Set<String> usedRecipients = new HashSet<>();

        for (MatchingResponse.MatchedPair pair : res.getMatchedPairs()) {
            assertTrue(usedDonors.add(pair.getDonorId()), "Donor reused: " + pair.getDonorId());
            assertTrue(usedRecipients.add(pair.getRecipientId()), "Recipient reused: " + pair.getRecipientId());
            Donor d = dMap.get(pair.getDonorId());
            Recipient r = rMap.get(pair.getRecipientId());
            assertNotNull(d);
            assertNotNull(r);
            assertTrue(d.isAvailable());
            assertTrue(compatibilityService.isCompatible(d.getBloodGroup(), r.getRequiredBloodGroup()));
        }
        assertEquals(res.getMatchingSize(), res.getMatchedPairs().size());
    }
}
