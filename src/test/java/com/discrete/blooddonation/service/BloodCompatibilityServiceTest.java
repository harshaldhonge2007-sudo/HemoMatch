package com.discrete.blooddonation.service;

import com.discrete.blooddonation.model.BloodGroup;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("Blood Compatibility Service - Discrete Mathematics Relation Tests")
class BloodCompatibilityServiceTest {

    private BloodCompatibilityService compatibilityService;

    @BeforeEach
    void setUp() {
        compatibilityService = new BloodCompatibilityService();
    }

    @Test
    @DisplayName("Universal Donor (O-) can donate RBCs to all 8 blood groups")
    void testUniversalDonorO_Minus() {
        Set<BloodGroup> recipients = compatibilityService.getCompatibleRecipients(BloodGroup.O_MINUS);
        assertEquals(8, recipients.size(), "O- must be compatible with all 8 blood groups");
        for (BloodGroup bg : BloodGroup.values()) {
            assertTrue(compatibilityService.isCompatible(BloodGroup.O_MINUS, bg),
                    "O- should be compatible with recipient: " + bg);
        }
    }

    @Test
    @DisplayName("Universal Recipient (AB+) can receive RBCs from all 8 blood groups")
    void testUniversalRecipientAB_Plus() {
        Set<BloodGroup> donors = compatibilityService.getCompatibleDonors(BloodGroup.AB_PLUS);
        assertEquals(8, donors.size(), "AB+ can receive from all 8 blood groups");
        for (BloodGroup bg : BloodGroup.values()) {
            assertTrue(compatibilityService.isCompatible(bg, BloodGroup.AB_PLUS),
                    "AB+ should be compatible from donor: " + bg);
        }
    }

    @Test
    @DisplayName("AB+ can donate RBCs ONLY to AB+")
    void testDonorAB_Plus_Restricted() {
        Set<BloodGroup> recipients = compatibilityService.getCompatibleRecipients(BloodGroup.AB_PLUS);
        assertEquals(1, recipients.size());
        assertTrue(recipients.contains(BloodGroup.AB_PLUS));
        assertFalse(compatibilityService.isCompatible(BloodGroup.AB_PLUS, BloodGroup.O_MINUS));
        assertFalse(compatibilityService.isCompatible(BloodGroup.AB_PLUS, BloodGroup.A_PLUS));
    }

    @Test
    @DisplayName("O- recipient can receive ONLY from O-")
    void testRecipientO_Minus_Restricted() {
        Set<BloodGroup> donors = compatibilityService.getCompatibleDonors(BloodGroup.O_MINUS);
        assertEquals(1, donors.size());
        assertTrue(donors.contains(BloodGroup.O_MINUS));
        assertFalse(compatibilityService.isCompatible(BloodGroup.O_PLUS, BloodGroup.O_MINUS));
    }

    @ParameterizedTest(name = "Pair: Donor {0} -> Recipient {1} expected: {2}")
    @CsvSource({
            // O- (all 8)
            "O_MINUS, O_MINUS, true",
            "O_MINUS, O_PLUS, true",
            "O_MINUS, A_MINUS, true",
            "O_MINUS, A_PLUS, true",
            "O_MINUS, B_MINUS, true",
            "O_MINUS, B_PLUS, true",
            "O_MINUS, AB_MINUS, true",
            "O_MINUS, AB_PLUS, true",

            // O+
            "O_PLUS, O_MINUS, false",
            "O_PLUS, O_PLUS, true",
            "O_PLUS, A_MINUS, false",
            "O_PLUS, A_PLUS, true",
            "O_PLUS, B_MINUS, false",
            "O_PLUS, B_PLUS, true",
            "O_PLUS, AB_MINUS, false",
            "O_PLUS, AB_PLUS, true",

            // A-
            "A_MINUS, O_MINUS, false",
            "A_MINUS, O_PLUS, false",
            "A_MINUS, A_MINUS, true",
            "A_MINUS, A_PLUS, true",
            "A_MINUS, B_MINUS, false",
            "A_MINUS, B_PLUS, false",
            "A_MINUS, AB_MINUS, true",
            "A_MINUS, AB_PLUS, true",

            // A+
            "A_PLUS, O_MINUS, false",
            "A_PLUS, O_PLUS, false",
            "A_PLUS, A_MINUS, false",
            "A_PLUS, A_PLUS, true",
            "A_PLUS, B_MINUS, false",
            "A_PLUS, B_PLUS, false",
            "A_PLUS, AB_MINUS, false",
            "A_PLUS, AB_PLUS, true",

            // B-
            "B_MINUS, O_MINUS, false",
            "B_MINUS, O_PLUS, false",
            "B_MINUS, A_MINUS, false",
            "B_MINUS, A_PLUS, false",
            "B_MINUS, B_MINUS, true",
            "B_MINUS, B_PLUS, true",
            "B_MINUS, AB_MINUS, true",
            "B_MINUS, AB_PLUS, true",

            // B+
            "B_PLUS, O_MINUS, false",
            "B_PLUS, O_PLUS, false",
            "B_PLUS, A_MINUS, false",
            "B_PLUS, A_PLUS, false",
            "B_PLUS, B_MINUS, false",
            "B_PLUS, B_PLUS, true",
            "B_PLUS, AB_MINUS, false",
            "B_PLUS, AB_PLUS, true",

            // AB-
            "AB_MINUS, O_MINUS, false",
            "AB_MINUS, O_PLUS, false",
            "AB_MINUS, A_MINUS, false",
            "AB_MINUS, A_PLUS, false",
            "AB_MINUS, B_MINUS, false",
            "AB_MINUS, B_PLUS, false",
            "AB_MINUS, AB_MINUS, true",
            "AB_MINUS, AB_PLUS, true",

            // AB+
            "AB_PLUS, O_MINUS, false",
            "AB_PLUS, O_PLUS, false",
            "AB_PLUS, A_MINUS, false",
            "AB_PLUS, A_PLUS, false",
            "AB_PLUS, B_MINUS, false",
            "AB_PLUS, B_PLUS, false",
            "AB_PLUS, AB_MINUS, false",
            "AB_PLUS, AB_PLUS, true"
    })
    @DisplayName("Verify all 8x8 = 64 blood compatibility combinations")
    void testAll64CompatibilityPairs(BloodGroup donor, BloodGroup recipient, boolean expected) {
        assertEquals(expected, compatibilityService.isCompatible(donor, recipient),
                "Failed compatibility relation: " + donor + " -> " + recipient);
    }

    @Test
    @DisplayName("getAllCompatibilityRules returns full matrix and does not allow external mutation")
    void testImmutabilityOfRuleSet() {
        Map<BloodGroup, Set<BloodGroup>> rules = compatibilityService.getAllCompatibilityRules();
        assertEquals(8, rules.size());
        // Try mutating copy
        rules.get(BloodGroup.O_MINUS).clear();
        // Original should remain intact
        assertTrue(compatibilityService.isCompatible(BloodGroup.O_MINUS, BloodGroup.A_PLUS));
    }
}
