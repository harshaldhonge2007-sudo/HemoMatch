package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.DonorDTO;
import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.Donor;

import java.util.List;

public interface DonorService {
    List<Donor> getAllDonors(String query, BloodGroup bloodGroup, String city, Boolean available);
    Donor getDonorById(String id);
    Donor createDonor(DonorDTO dto);
    Donor updateDonor(String id, DonorDTO dto);
    Donor updateAvailability(String id, boolean available);
    void deleteDonor(String id);
    long countTotalDonors();
    long countAvailableDonors();
}
