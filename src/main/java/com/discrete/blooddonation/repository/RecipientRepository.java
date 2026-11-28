package com.discrete.blooddonation.repository;

import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.Recipient;
import com.discrete.blooddonation.model.UrgencyLevel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RecipientRepository extends JpaRepository<Recipient, String> {

    List<Recipient> findByRequiredBloodGroup(BloodGroup bloodGroup);

    List<Recipient> findByUrgency(UrgencyLevel urgency);

    List<Recipient> findByCityIgnoreCase(String city);

    @Query("SELECT r FROM Recipient r WHERE " +
           "(:query IS NULL OR LOWER(r.recipientId) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(r.name) LIKE LOWER(CONCAT('%', :query, '%'))) AND " +
           "(:bloodGroup IS NULL OR r.requiredBloodGroup = :bloodGroup) AND " +
           "(:city IS NULL OR LOWER(r.city) = LOWER(:city)) AND " +
           "(:urgency IS NULL OR r.urgency = :urgency)")
    List<Recipient> searchRecipients(@Param("query") String query,
                                     @Param("bloodGroup") BloodGroup bloodGroup,
                                     @Param("city") String city,
                                     @Param("urgency") UrgencyLevel urgency);
}
