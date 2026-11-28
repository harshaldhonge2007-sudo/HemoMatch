package com.discrete.blooddonation.repository;

import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.Donor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DonorRepository extends JpaRepository<Donor, String> {

    List<Donor> findByBloodGroup(BloodGroup bloodGroup);

    List<Donor> findByAvailable(boolean available);

    List<Donor> findByCityIgnoreCase(String city);

    List<Donor> findByBloodGroupAndAvailable(BloodGroup bloodGroup, boolean available);

    @Query("SELECT d FROM Donor d WHERE " +
           "(:query IS NULL OR LOWER(d.donorId) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(d.name) LIKE LOWER(CONCAT('%', :query, '%'))) AND " +
           "(:bloodGroup IS NULL OR d.bloodGroup = :bloodGroup) AND " +
           "(:city IS NULL OR LOWER(d.city) = LOWER(:city)) AND " +
           "(:available IS NULL OR d.available = :available)")
    List<Donor> searchDonors(@Param("query") String query,
                            @Param("bloodGroup") BloodGroup bloodGroup,
                            @Param("city") String city,
                            @Param("available") Boolean available);

    long countByAvailable(boolean available);
}
