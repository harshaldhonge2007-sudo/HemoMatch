package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.CompatibleDonorDTO;
import com.discrete.blooddonation.dto.RecipientDTO;
import com.discrete.blooddonation.exception.DuplicateResourceException;
import com.discrete.blooddonation.exception.ResourceNotFoundException;
import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.model.Recipient;
import com.discrete.blooddonation.model.UrgencyLevel;
import com.discrete.blooddonation.repository.DonorRepository;
import com.discrete.blooddonation.repository.RecipientRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class RecipientServiceImpl implements RecipientService {

    private final RecipientRepository recipientRepository;
    private final DonorRepository donorRepository;
    private final BloodCompatibilityService bloodCompatibilityService;

    public RecipientServiceImpl(RecipientRepository recipientRepository,
                                DonorRepository donorRepository,
                                BloodCompatibilityService bloodCompatibilityService) {
        this.recipientRepository = recipientRepository;
        this.donorRepository = donorRepository;
        this.bloodCompatibilityService = bloodCompatibilityService;
    }

    @Override
    public List<Recipient> getAllRecipients(String query, BloodGroup bloodGroup, String city, UrgencyLevel urgency) {
        if (query == null && bloodGroup == null && city == null && urgency == null) {
            return recipientRepository.findAll();
        }
        return recipientRepository.searchRecipients(query, bloodGroup, city, urgency);
    }

    @Override
    public Recipient getRecipientById(String id) {
        return recipientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recipient with ID '" + id + "' was not found."));
    }

    @Override
    public Recipient createRecipient(RecipientDTO dto) {
        if (recipientRepository.existsById(dto.getRecipientId())) {
            throw new DuplicateResourceException("Recipient with ID '" + dto.getRecipientId() + "' already exists.");
        }
        Recipient recipient = new Recipient(
                dto.getRecipientId().trim(),
                dto.getName().trim(),
                dto.getRequiredBloodGroup(),
                dto.getCity().trim(),
                dto.getUrgency(),
                dto.getContact() != null ? dto.getContact().trim() : null
        );
        return recipientRepository.save(recipient);
    }

    @Override
    public Recipient updateRecipient(String id, RecipientDTO dto) {
        Recipient existing = getRecipientById(id);
        existing.setName(dto.getName().trim());
        existing.setRequiredBloodGroup(dto.getRequiredBloodGroup());
        existing.setCity(dto.getCity().trim());
        existing.setUrgency(dto.getUrgency());
        existing.setContact(dto.getContact() != null ? dto.getContact().trim() : null);
        return recipientRepository.save(existing);
    }

    @Override
    public void deleteRecipient(String id) {
        Recipient existing = getRecipientById(id);
        recipientRepository.delete(existing);
    }

    @Override
    public long countTotalRecipients() {
        return recipientRepository.count();
    }

    @Override
    public CompatibleDonorDTO findCompatibleDonors(String recipientId, LocationMode locationMode) {
        Recipient recipient = getRecipientById(recipientId);
        LocationMode mode = locationMode != null ? locationMode : LocationMode.PREFERRED;

        List<Donor> allDonors = donorRepository.findAll();
        List<CompatibleDonorDTO.DonorMatchDetail> details = new ArrayList<>();
        int compatibleCount = 0;
        int eligibleCount = 0;

        for (Donor donor : allDonors) {
            boolean bloodCompatible = bloodCompatibilityService.isCompatible(donor.getBloodGroup(), recipient.getRequiredBloodGroup());
            boolean available = donor.isAvailable();
            boolean sameCity = donor.getCity().equalsIgnoreCase(recipient.getCity());

            boolean isEligible;
            StringBuilder reason = new StringBuilder();

            if (!bloodCompatible) {
                isEligible = false;
                reason.append("Blood type ").append(donor.getBloodGroup().getLabel())
                        .append(" cannot be donated to ").append(recipient.getRequiredBloodGroup().getLabel()).append(". ");
            } else {
                compatibleCount++;
                if (!available) {
                    isEligible = false;
                    reason.append("Biologically compatible, but donor is currently flagged as UNAVAILABLE. ");
                } else {
                    if (mode == LocationMode.STRICT) {
                        if (!sameCity) {
                            isEligible = false;
                            reason.append("Biologically compatible and available, but located in ")
                                    .append(donor.getCity()).append(" (STRICT mode requires ").append(recipient.getCity()).append(").");
                        } else {
                            isEligible = true;
                            eligibleCount++;
                            reason.append("Fully eligible (Compatible, Available, Same city: ").append(donor.getCity()).append(").");
                        }
                    } else { // PREFERRED mode
                        isEligible = true;
                        eligibleCount++;
                        if (sameCity) {
                            reason.append("Fully eligible and localized (Same city: ").append(donor.getCity()).append(").");
                        } else {
                            reason.append("Eligible (Compatible and Available, inter-city: ")
                                    .append(donor.getCity()).append(" -> ").append(recipient.getCity()).append(").");
                        }
                    }
                }
            }

            details.add(new CompatibleDonorDTO.DonorMatchDetail(donor, bloodCompatible, available, sameCity, isEligible, reason.toString().trim()));
        }

        details.sort((a, b) -> {
            if (a.isEligible() != b.isEligible()) return Boolean.compare(b.isEligible(), a.isEligible());
            if (a.isSameCity() != b.isSameCity()) return Boolean.compare(b.isSameCity(), a.isSameCity());
            return a.getDonor().getDonorId().compareTo(b.getDonor().getDonorId());
        });

        String note = "Set Relation: E(R) = { d ∈ D | (d.bloodGroup, r.bloodGroup) ∈ Comp ∧ d.available = true" +
                (mode == LocationMode.STRICT ? " ∧ d.city = r.city" : "") + " }." +
                " Total universe examined: " + allDonors.size() + " donors.";

        return new CompatibleDonorDTO(recipient, mode, details, compatibleCount, eligibleCount, note);
    }
}
