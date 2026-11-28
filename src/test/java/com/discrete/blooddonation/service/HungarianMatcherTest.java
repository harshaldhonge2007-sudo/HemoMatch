package com.discrete.blooddonation.service;

import com.discrete.blooddonation.controller.MatchingController;
import com.discrete.blooddonation.dto.MatchingResponse;
import com.discrete.blooddonation.dto.MatchingWeights;
import com.discrete.blooddonation.model.*;
import com.discrete.blooddonation.repository.DonorRepository;
import com.discrete.blooddonation.repository.RecipientRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@DisplayName("Hungarian Matcher Tests - Brute-Force Optimality, Cardinality-First & Scarcity/Distance Weights")
class HungarianMatcherTest {

    private DonorRepository donorRepository;
    private RecipientRepository recipientRepository;
    private BloodCompatibilityService compatibilityService;
    private CityDistanceService distanceService;
    private MatchingService matchingService;

    @BeforeEach
    void setUp() {
        donorRepository = Mockito.mock(DonorRepository.class);
        recipientRepository = Mockito.mock(RecipientRepository.class);
        compatibilityService = new BloodCompatibilityService();
        distanceService = new CityDistanceService();
        matchingService = new MatchingService(donorRepository, recipientRepository, compatibilityService,
                distanceService, new HopcroftKarpMatcher(), new HungarianMatcher());
    }

    @Test
    @DisplayName("Scarcity preservation S(d) scores O- = 0.0 and AB+ = 1.0")
    void testScarcityFormula() {
        HungarianMatcher matcher = new HungarianMatcher();
        Donor dONeg = new Donor("D1", "Uni Donor", BloodGroup.O_MINUS, "Pune", true, "1", LocalDate.now());
        Donor dABPos = new Donor("D2", "Spec Donor", BloodGroup.AB_PLUS, "Pune", true, "2", LocalDate.now());

        assertEquals(0.0, matcher.getScarcityScore(dONeg, compatibilityService), 1e-9);
        assertEquals(1.0, matcher.getScarcityScore(dABPos, compatibilityService), 1e-9);
    }

    @Test
    @DisplayName("Cardinality-first invariant: heavier smaller matching (|M|=1) never beats maximum cardinality (|M|=2)")
    void testCardinalityFirstNeverSacrificesMatchCount() {
        // R1 (CRITICAL, U=100, Pune, AB+) can take D1 (O-, Pune) or D2 (AB+, Nashik -> km=210)
        // R2 (LOW, U=10, Pune, O-) can ONLY take D1 (O-, Pune)
        // Only 2 edges for R1 and 1 edge for R2:
        // Size-1 matching (R1 -> D1) raw weight = 100 + 0 + 40 = 140
        // Suppose alpha=10, beta=0, gamma=100:
        //   (R1 -> D1): 10*100 + 100*1.0 = 1100
        //   (R1 -> D2): 10*100 + 100*exp(-210/150) ≈ 1024.66
        //   (R2 -> D1): 10*10 + 100*1.0 = 200
        // Notice: wait! Size 2 (R1->D2, R2->D1) = 1224.66 > 1100.
        // To test an extreme case where raw size-1 weight > size-2 weight, set gamma=-500 or check negative weights?
        // With non-negative weights, size-2 >= size-1 here, so let's make D2's weight tiny (W=1) and test alpha=1, beta=0, gamma=0? Still 110 >= 100.
        // When could raw weight(size-1) > weight(size-2)? Never if weights > 0 and you add a positive edge, UNLESS edges differ:
        // Wait: R1(CRITICAL, U=100) -- D1(Pune) [140], R1 -- D2(Nashik) [109.8], R2(LOW, U=10) -- D1(Pune) [50].
        // Here 109.8 + 50 = 159.8 > 140. What if we test custom weights alpha=1, beta=0, gamma=200 where R1->D1=300, R1->D2=149, R2->D1=210 -> still 359 > 300.
        // Regardless, verify both cardinality=2 AND that R1->D2, R2->D1 is selected over R1->D1!
        Donor d1 = new Donor("D1", "Uni O-", BloodGroup.O_MINUS, "Pune", true, "1", LocalDate.now());
        Donor d2 = new Donor("D2", "Spec AB+", BloodGroup.AB_PLUS, "Nashik", true, "2", LocalDate.now());
        Recipient r1 = new Recipient("R1", "Crit AB+", BloodGroup.AB_PLUS, "Pune", UrgencyLevel.CRITICAL, "c1");
        Recipient r2 = new Recipient("R2", "Low O-", BloodGroup.O_MINUS, "Pune", UrgencyLevel.LOW, "c2");

        when(donorRepository.findAll()).thenReturn(List.of(d1, d2));
        when(recipientRepository.findAll()).thenReturn(List.of(r1, r2));

        MatchingWeights weights = new MatchingWeights(1.0, 30.0, 40.0, 150.0);
        MatchingResponse res = matchingService.computeMaximumMatching(LocationMode.PREFERRED, true, null, 250.0, MatchingAlgorithm.HUNGARIAN, weights);

        assertEquals(2, res.getMatchingSize());
        assertTrue(res.getMatchedPairs().stream().anyMatch(p -> p.getRecipientId().equals("R1") && p.getDonorId().equals("D2")));
        assertTrue(res.getMatchedPairs().stream().anyMatch(p -> p.getRecipientId().equals("R2") && p.getDonorId().equals("D1")));

        // Adversarial cardinality-first check with steep distance decay (tau=30):
        // R1(Pune, AB+) -- D1(Pune, O-) has raw weight ~100.0 (size 1)
        // R1(Pune, AB+) -- D2(Nashik, AB+) + R2(Nashik, O-) -- D1(Pune, O-) has raw weight ~0.18 (size 2)
        // Cardinality-first MUST return size 2, never the heavier size-1 matching.
        Recipient r2Nashik = new Recipient("R2", "Nashik O-", BloodGroup.O_MINUS, "Nashik", UrgencyLevel.LOW, "c2");
        when(recipientRepository.findAll()).thenReturn(List.of(r1, r2Nashik));
        MatchingWeights steepDecay = new MatchingWeights(0.0, 0.0, 100.0, 30.0);
        MatchingResponse cardFirst = matchingService.computeMaximumMatching(LocationMode.PREFERRED, true, null, 250.0, MatchingAlgorithm.HUNGARIAN, steepDecay);
        assertEquals(2, cardFirst.getMatchingSize(), "Cardinality-first must choose |M|=2 (w~0.18) over |M|=1 (w=100.0)");
    }

    @Test
    @DisplayName("Brute-force optimality verified across 30 random small instances (n <= 7)")
    void testBruteForceOptimalitySmallInstances() {
        Random rng = new Random(777L);
        BloodGroup[] groups = BloodGroup.values();
        String[] cities = new String[]{"Pune", "Mumbai", "Nashik"};

        for (int trial = 0; trial < 30; trial++) {
            int rCount = 2 + rng.nextInt(5); // 2..6
            int dCount = 2 + rng.nextInt(5); // 2..6

            List<Donor> donors = new ArrayList<>();
            for (int j = 0; j < dCount; j++) {
                donors.add(new Donor("D" + j, "Donor " + j, groups[rng.nextInt(groups.length)],
                        cities[rng.nextInt(cities.length)], true, "000", LocalDate.now()));
            }
            List<Recipient> recipients = new ArrayList<>();
            for (int i = 0; i < rCount; i++) {
                recipients.add(new Recipient("R" + i, "Rec " + i, groups[rng.nextInt(groups.length)],
                        cities[rng.nextInt(cities.length)],
                        UrgencyLevel.values()[rng.nextInt(UrgencyLevel.values().length)], "c"));
            }

            when(donorRepository.findAll()).thenReturn(donors);
            when(recipientRepository.findAll()).thenReturn(recipients);

            MatchingWeights weights = new MatchingWeights(1.0, 30.0, 40.0, 150.0);
            MatchingResponse hungarian = matchingService.computeMaximumMatching(LocationMode.PREFERRED, true, null, 250.0, MatchingAlgorithm.HUNGARIAN, weights);
            MatchingResponse kuhn = matchingService.computeMaximumMatching(LocationMode.PREFERRED, true, null, 250.0, MatchingAlgorithm.KUHN, weights);
            MatchingResponse hk = matchingService.computeMaximumMatching(LocationMode.PREFERRED, true, null, 250.0, MatchingAlgorithm.HOPCROFT_KARP, weights);

            assertEquals(kuhn.getMatchingSize(), hungarian.getMatchingSize());
            assertEquals(hk.getMatchingSize(), hungarian.getMatchingSize());
            assertTrue(hungarian.getTotalWeight() + 1e-6 >= kuhn.getTotalWeight(),
                    "Hungarian weight must be >= Kuhn weight");

            // Brute-force exact maximum-cardinality, maximum-weight search
            double[] bestBrute = bruteForceMaxCardinalityMaxWeight(recipients, donors, weights);
            int bruteCard = (int) bestBrute[0];
            double bruteWeight = bestBrute[1];

            assertEquals(bruteCard, hungarian.getMatchingSize(), "Trial " + trial + " cardinality mismatch vs brute force");
            assertEquals(bruteWeight, hungarian.getTotalWeight(), 1e-4, "Trial " + trial + " weight mismatch vs brute force");

            // Check no duplicate donor or recipient
            Set<String> seenD = new HashSet<>();
            Set<String> seenR = new HashSet<>();
            for (MatchingResponse.MatchedPair pair : hungarian.getMatchedPairs()) {
                assertTrue(seenD.add(pair.getDonorId()));
                assertTrue(seenR.add(pair.getRecipientId()));
            }
        }
    }

    @Test
    @DisplayName("POST /api/matching with algorithm=HUNGARIAN and custom weights returns duals and cost matrix")
    void testPostMatchingHungarianEndpoint() throws Exception {
        Donor d1 = new Donor("D1", "O- Pune", BloodGroup.O_MINUS, "Pune", true, "1", LocalDate.now());
        Donor d2 = new Donor("D2", "A+ Pune", BloodGroup.A_PLUS, "Pune", true, "2", LocalDate.now());
        Recipient r1 = new Recipient("R1", "AB+ Pune", BloodGroup.AB_PLUS, "Pune", UrgencyLevel.CRITICAL, "c1");
        Recipient r2 = new Recipient("R2", "O+ Mumbai", BloodGroup.O_PLUS, "Mumbai", UrgencyLevel.HIGH, "c2");

        when(donorRepository.findAll()).thenReturn(List.of(d1, d2));
        when(recipientRepository.findAll()).thenReturn(List.of(r1, r2));

        MatchingController controller = new MatchingController(matchingService);
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(controller).build();

        String body = "{\"mode\":\"PREFERRED\",\"algorithm\":\"HUNGARIAN\",\"weights\":{\"alpha\":1.5,\"beta\":45,\"gamma\":35,\"tau\":150}}";
        mockMvc.perform(post("/api/matching")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.algorithm").value("HUNGARIAN"))
                .andExpect(jsonPath("$.matchingSize").value(2))
                .andExpect(jsonPath("$.totalWeight").isNumber())
                .andExpect(jsonPath("$.dualVariables.u.R1").isNumber())
                .andExpect(jsonPath("$.dualVariables.v.D1").isNumber())
                .andExpect(jsonPath("$.costMatrix.recipientIds.length()").value(2))
                .andExpect(jsonPath("$.costMatrix.donorIds.length()").value(2));
    }

    private double[] bruteForceMaxCardinalityMaxWeight(List<Recipient> recipients, List<Donor> donors, MatchingWeights weights) {
        HungarianMatcher matcher = new HungarianMatcher();
        int rCount = recipients.size();
        int dCount = donors.size();
        double[][] w = new double[rCount][dCount];
        boolean[][] ok = new boolean[rCount][dCount];
        for (int i = 0; i < rCount; i++) {
            for (int j = 0; j < dCount; j++) {
                HungarianMatcher.EdgeEvaluation ev = matcher.evaluateEdge(
                        donors.get(j), recipients.get(i), LocationMode.PREFERRED, 250.0, weights,
                        compatibilityService, distanceService);
                ok[i][j] = ev.compatible;
                w[i][j] = ev.totalWeight;
            }
        }
        int[] bestCard = new int[]{0};
        double[] bestWeight = new double[]{0.0};
        boolean[] usedD = new boolean[dCount];
        dfsBrute(0, 0, 0.0, ok, w, usedD, bestCard, bestWeight);
        return new double[]{bestCard[0], bestWeight[0]};
    }

    private void dfsBrute(int rIdx, int curCard, double curWeight, boolean[][] ok, double[][] w,
                          boolean[] usedD, int[] bestCard, double[] bestWeight) {
        if (rIdx == ok.length) {
            if (curCard > bestCard[0] || (curCard == bestCard[0] && curWeight > bestWeight[0])) {
                bestCard[0] = curCard;
                bestWeight[0] = curWeight;
            }
            return;
        }
        // Option 1: leave rIdx unmatched
        dfsBrute(rIdx + 1, curCard, curWeight, ok, w, usedD, bestCard, bestWeight);
        // Option 2: match rIdx to an unused compatible donor
        for (int j = 0; j < usedD.length; j++) {
            if (!usedD[j] && ok[rIdx][j]) {
                usedD[j] = true;
                dfsBrute(rIdx + 1, curCard + 1, curWeight + w[rIdx][j], ok, w, usedD, bestCard, bestWeight);
                usedD[j] = false;
            }
        }
    }
}
