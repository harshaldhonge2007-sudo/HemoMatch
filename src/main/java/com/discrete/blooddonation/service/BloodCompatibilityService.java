package com.discrete.blooddonation.service;

import com.discrete.blooddonation.model.BloodGroup;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * Service encapsulating Red Blood Cell (RBC) biological compatibility rules.
 * Modeled mathematically as a binary relation R ⊆ BloodGroup × BloodGroup.
 * Compatibility is strictly biological and independent of availability, location, or urgency.
 */
@Service
public class BloodCompatibilityService {

    private final Map<BloodGroup, Set<BloodGroup>> donorToRecipients = new EnumMap<>(BloodGroup.class);
    private final Map<BloodGroup, Set<BloodGroup>> recipientFromDonors = new EnumMap<>(BloodGroup.class);

    public BloodCompatibilityService() {
        initCompatibilityRules();
    }

    private void initCompatibilityRules() {
        // Initialize maps
        for (BloodGroup bg : BloodGroup.values()) {
            donorToRecipients.put(bg, new HashSet<>());
            recipientFromDonors.put(bg, new HashSet<>());
        }

        // O- (Universal RBC Donor)
        addRule(BloodGroup.O_MINUS, Set.of(
                BloodGroup.O_MINUS, BloodGroup.O_PLUS,
                BloodGroup.A_MINUS, BloodGroup.A_PLUS,
                BloodGroup.B_MINUS, BloodGroup.B_PLUS,
                BloodGroup.AB_MINUS, BloodGroup.AB_PLUS
        ));

        // O+
        addRule(BloodGroup.O_PLUS, Set.of(
                BloodGroup.O_PLUS, BloodGroup.A_PLUS, BloodGroup.B_PLUS, BloodGroup.AB_PLUS
        ));

        // A-
        addRule(BloodGroup.A_MINUS, Set.of(
                BloodGroup.A_MINUS, BloodGroup.A_PLUS, BloodGroup.AB_MINUS, BloodGroup.AB_PLUS
        ));

        // A+
        addRule(BloodGroup.A_PLUS, Set.of(
                BloodGroup.A_PLUS, BloodGroup.AB_PLUS
        ));

        // B-
        addRule(BloodGroup.B_MINUS, Set.of(
                BloodGroup.B_MINUS, BloodGroup.B_PLUS, BloodGroup.AB_MINUS, BloodGroup.AB_PLUS
        ));

        // B+
        addRule(BloodGroup.B_PLUS, Set.of(
                BloodGroup.B_PLUS, BloodGroup.AB_PLUS
        ));

        // AB-
        addRule(BloodGroup.AB_MINUS, Set.of(
                BloodGroup.AB_MINUS, BloodGroup.AB_PLUS
        ));

        // AB+ (Universal RBC Recipient)
        addRule(BloodGroup.AB_PLUS, Set.of(
                BloodGroup.AB_PLUS
        ));
    }

    private void addRule(BloodGroup donor, Set<BloodGroup> recipients) {
        donorToRecipients.get(donor).addAll(recipients);
        for (BloodGroup rec : recipients) {
            recipientFromDonors.get(rec).add(donor);
        }
    }

    /**
     * Checks if a donor blood group is compatible to donate red blood cells to a recipient blood group.
     */
    public boolean isCompatible(BloodGroup donorGroup, BloodGroup recipientGroup) {
        if (donorGroup == null || recipientGroup == null) {
            return false;
        }
        return donorToRecipients.get(donorGroup).contains(recipientGroup);
    }

    /**
     * Returns the set of blood groups that a given donor can donate red blood cells to.
     */
    public Set<BloodGroup> getCompatibleRecipients(BloodGroup donorGroup) {
        return Collections.unmodifiableSet(donorToRecipients.getOrDefault(donorGroup, Collections.emptySet()));
    }

    /**
     * Returns the set of blood groups from which a given recipient can receive red blood cells.
     */
    public Set<BloodGroup> getCompatibleDonors(BloodGroup recipientGroup) {
        return Collections.unmodifiableSet(recipientFromDonors.getOrDefault(recipientGroup, Collections.emptySet()));
    }

    /**
     * Returns complete 8x8 compatibility table as Map<DonorBloodGroup, Set<RecipientBloodGroup>>.
     */
    public Map<BloodGroup, Set<BloodGroup>> getAllCompatibilityRules() {
        Map<BloodGroup, Set<BloodGroup>> copy = new EnumMap<>(BloodGroup.class);
        for (Map.Entry<BloodGroup, Set<BloodGroup>> entry : donorToRecipients.entrySet()) {
            copy.put(entry.getKey(), new HashSet<>(entry.getValue()));
        }
        return copy;
    }
}
