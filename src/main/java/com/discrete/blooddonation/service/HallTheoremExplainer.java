package com.discrete.blooddonation.service;

import com.discrete.blooddonation.dto.MatchingResponse;
import com.discrete.blooddonation.model.Recipient;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Computes Hall's Marriage Theorem deficiency witnesses (|N(S)| < |S|) for every
 * unmatched recipient and constructs a Konig's Theorem minimum vertex cover (|C| = |M|).
 */
@Component
public class HallTheoremExplainer {

    /**
     * For each unmatched recipient, explores alternating paths from that recipient in the residual
     * graph after a maximum matching M to obtain a Hall witness S with |N(S)| = |S| - 1 < |S|.
     */
    public List<MatchingResponse.HallExplanation> explainUnmatched(
            List<Recipient> targetRecipients,
            Map<String, Recipient> recipientMap,
            Map<String, List<String>> recipientAdj,
            Map<String, String> donorToRecipient,
            Set<String> matchedRecipientIds) {

        List<MatchingResponse.HallExplanation> explanations = new ArrayList<>();

        for (Recipient unmatched : targetRecipients) {
            String startId = unmatched.getRecipientId();
            if (matchedRecipientIds.contains(startId)) {
                continue;
            }

            Set<String> sSet = new LinkedHashSet<>();
            Set<String> nsSet = new LinkedHashSet<>();
            ArrayDeque<String> queue = new ArrayDeque<>();

            sSet.add(startId);
            queue.add(startId);

            while (!queue.isEmpty()) {
                String rId = queue.poll();
                for (String dId : recipientAdj.getOrDefault(rId, Collections.emptyList())) {
                    if (nsSet.add(dId)) {
                        String pairedRecipient = donorToRecipient.get(dId);
                        if (pairedRecipient != null && sSet.add(pairedRecipient)) {
                            queue.add(pairedRecipient);
                        }
                    }
                }
            }

            List<String> sortedS = new ArrayList<>(sSet);
            Collections.sort(sortedS);
            List<String> sortedNS = new ArrayList<>(nsSet);
            Collections.sort(sortedNS);

            String reason = buildPlainLanguageReason(sortedS, sortedNS, recipientMap);
            int sSize = sortedS.size();
            int nsSize = sortedNS.size();

            explanations.add(new MatchingResponse.HallExplanation(
                    startId,
                    sortedS,
                    sortedNS,
                    sSize,
                    nsSize,
                    sSize - nsSize,
                    reason
            ));
        }

        explanations.sort(Comparator.comparing(MatchingResponse.HallExplanation::getUnmatchedRecipientId));
        return explanations;
    }

    /**
     * Computes Konig's minimum vertex cover C = (R \ Z_R) ∪ (D ∩ Z_D),
     * where Z = Z_R ∪ Z_D is the alternating-path reachable set from all unmatched recipients.
     */
    public MatchingResponse.MinimumVertexCover computeMinimumVertexCover(
            List<Recipient> targetRecipients,
            Map<String, List<String>> recipientAdj,
            Map<String, String> donorToRecipient,
            Set<String> matchedRecipientIds) {

        Set<String> zRecipients = new LinkedHashSet<>();
        Set<String> zDonors = new LinkedHashSet<>();
        ArrayDeque<String> queue = new ArrayDeque<>();

        for (Recipient r : targetRecipients) {
            if (!matchedRecipientIds.contains(r.getRecipientId())) {
                zRecipients.add(r.getRecipientId());
                queue.add(r.getRecipientId());
            }
        }

        while (!queue.isEmpty()) {
            String rId = queue.poll();
            for (String dId : recipientAdj.getOrDefault(rId, Collections.emptyList())) {
                if (zDonors.add(dId)) {
                    String pairedRecipient = donorToRecipient.get(dId);
                    if (pairedRecipient != null && zRecipients.add(pairedRecipient)) {
                        queue.add(pairedRecipient);
                    }
                }
            }
        }

        List<String> recipientCover = targetRecipients.stream()
                .map(Recipient::getRecipientId)
                .filter(id -> !zRecipients.contains(id))
                .sorted()
                .collect(Collectors.toList());

        List<String> donorCover = zDonors.stream()
                .sorted()
                .collect(Collectors.toList());

        int coverSize = recipientCover.size() + donorCover.size();
        int matchingSize = matchedRecipientIds.size();

        return new MatchingResponse.MinimumVertexCover(
                recipientCover,
                donorCover,
                coverSize,
                matchingSize,
                coverSize == matchingSize
        );
    }

    private String buildPlainLanguageReason(List<String> sIds,
                                            List<String> nsIds,
                                            Map<String, Recipient> recipientMap) {
        Set<String> bloodGroups = new LinkedHashSet<>();
        Set<String> cities = new LinkedHashSet<>();
        for (String rId : sIds) {
            Recipient r = recipientMap.get(rId);
            if (r != null) {
                bloodGroups.add(r.getRequiredBloodGroup().getLabel());
                cities.add(r.getCity());
            }
        }

        String bloodSummary = String.join("/", bloodGroups);
        String citySummary = cities.size() == 1 ? " in " + cities.iterator().next() : "";
        String patientWord = sIds.size() == 1 ? "patient" : "patients";
        String needVerb = sIds.size() == 1 ? "needs" : "need";
        String donorWord = nsIds.size() == 1 ? "compatible donor is" : "compatible donors are";

        return sIds.size() + " " + patientWord + " (" + String.join(", ", sIds) + ") " + needVerb + " " + bloodSummary +
                citySummary + ", but only " + nsIds.size() + " " + donorWord + " available (|N(S)| = " +
                nsIds.size() + " < |S| = " + sIds.size() + ").";
    }
}
