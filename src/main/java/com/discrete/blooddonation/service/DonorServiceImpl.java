package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.DonorDTO;
import com.discrete.blooddonation.exception.DuplicateResourceException;
import com.discrete.blooddonation.exception.ResourceNotFoundException;
import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.repository.DonorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class DonorServiceImpl implements DonorService {

    private final DonorRepository donorRepository;

    public DonorServiceImpl(DonorRepository donorRepository) {
        this.donorRepository = donorRepository;
    }

    @Override
    public List<Donor> getAllDonors(String query, BloodGroup bloodGroup, String city, Boolean available) {
        if (query == null && bloodGroup == null && city == null && available == null) {
            return donorRepository.findAll();
        }
        return donorRepository.searchDonors(query, bloodGroup, city, available);
    }

    @Override
    public Donor getDonorById(String id) {
        return donorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Donor with ID '" + id + "' was not found."));
    }

    @Override
    public Donor createDonor(DonorDTO dto) {
        if (donorRepository.existsById(dto.getDonorId())) {
            throw new DuplicateResourceException("Donor with ID '" + dto.getDonorId() + "' already exists.");
        }
        Donor donor = new Donor(
                dto.getDonorId().trim(),
                dto.getName().trim(),
                dto.getBloodGroup(),
                dto.getCity().trim(),
                dto.isAvailable(),
                dto.getContactNumber().trim(),
                dto.getLastDonationDate()
        );
        return donorRepository.save(donor);
    }

    @Override
    public Donor updateDonor(String id, DonorDTO dto) {
        Donor existing = getDonorById(id);
        existing.setName(dto.getName().trim());
        existing.setBloodGroup(dto.getBloodGroup());
        existing.setCity(dto.getCity().trim());
        existing.setAvailable(dto.isAvailable());
        existing.setContactNumber(dto.getContactNumber().trim());
        existing.setLastDonationDate(dto.getLastDonationDate());
        return donorRepository.save(existing);
    }

    @Override
    public Donor updateAvailability(String id, boolean available) {
        Donor existing = getDonorById(id);
        existing.setAvailable(available);
        return donorRepository.save(existing);
    }

    @Override
    public void deleteDonor(String id) {
        Donor existing = getDonorById(id);
        donorRepository.delete(existing);
    }

    @Override
    public long countTotalDonors() {
        return donorRepository.count();
    }

    @Override
    public long countAvailableDonors() {
        return donorRepository.countByAvailable(true);
    }
}
