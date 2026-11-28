package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.CompatibleDonorDTO;
import com.discrete.blooddonation.dto.RecipientDTO;
import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.model.Recipient;
import com.discrete.blooddonation.model.UrgencyLevel;

import java.util.List;

public interface RecipientService {
    List<Recipient> getAllRecipients(String query, BloodGroup bloodGroup, String city, UrgencyLevel urgency);
    Recipient getRecipientById(String id);
    Recipient createRecipient(RecipientDTO dto);
    Recipient updateRecipient(String id, RecipientDTO dto);
    void deleteRecipient(String id);
    long countTotalRecipients();
    CompatibleDonorDTO findCompatibleDonors(String recipientId, LocationMode locationMode);
}
