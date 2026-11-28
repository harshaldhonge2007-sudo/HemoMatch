package com.discrete.blooddonation.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.util.*;

/**
 * Service providing approximate road distances (km) from city-distances.json
 * and computing exponential distance decay proximity scores P(d, r) = exp(-km / tau).
 * Zero external API calls; purely offline lookup table.
 */
@Service
public class CityDistanceService {

    public static final double DEFAULT_MAX_KM = 250.0;
    public static final double DEFAULT_TAU_KM = 150.0;
    private static final double FALLBACK_UNKNOWN_CITY_KM = 250.0;

    private final Map<String, Map<String, Double>> distanceTable = new LinkedHashMap<>();
    private final Map<String, String> canonicalCityNames = new LinkedHashMap<>();

    public CityDistanceService() {
        loadDistancesFromJson();
    }

    private void loadDistancesFromJson() {
        ClassPathResource resource = new ClassPathResource("city-distances.json");
        if (!resource.exists()) {
            seedFallbackTable();
            return;
        }
        try (InputStream is = resource.getInputStream()) {
            ObjectMapper mapper = new ObjectMapper();
            JsonNode root = mapper.readTree(is);
            JsonNode distancesNode = root.get("distances");
            if (distancesNode == null || !distancesNode.isObject()) {
                seedFallbackTable();
                return;
            }
            Map<String, Map<String, Double>> raw = mapper.convertValue(
                    distancesNode, new TypeReference<Map<String, Map<String, Double>>>() {});
            for (Map.Entry<String, Map<String, Double>> rowEntry : raw.entrySet()) {
                String fromKey = normalize(rowEntry.getKey());
                canonicalCityNames.put(fromKey, rowEntry.getKey());
                Map<String, Double> inner = new LinkedHashMap<>();
                if (rowEntry.getValue() != null) {
                    for (Map.Entry<String, Double> colEntry : rowEntry.getValue().entrySet()) {
                        String toKey = normalize(colEntry.getKey());
                        canonicalCityNames.putIfAbsent(toKey, colEntry.getKey());
                        inner.put(toKey, colEntry.getValue());
                    }
                }
                distanceTable.put(fromKey, inner);
            }
        } catch (IOException e) {
            seedFallbackTable();
        }
    }

    private void seedFallbackTable() {
        putSymmetric("Pune", "Pune", 0.0);
        putSymmetric("Mumbai", "Mumbai", 0.0);
        putSymmetric("Nashik", "Nashik", 0.0);
        putSymmetric("Pune", "Mumbai", 150.0);
        putSymmetric("Pune", "Nashik", 210.0);
        putSymmetric("Mumbai", "Nashik", 170.0);
    }

    private void putSymmetric(String cityA, String cityB, double km) {
        String keyA = normalize(cityA);
        String keyB = normalize(cityB);
        canonicalCityNames.putIfAbsent(keyA, cityA);
        canonicalCityNames.putIfAbsent(keyB, cityB);
        distanceTable.computeIfAbsent(keyA, k -> new LinkedHashMap<>()).put(keyB, km);
        distanceTable.computeIfAbsent(keyB, k -> new LinkedHashMap<>()).put(keyA, km);
    }

    private String normalize(String city) {
        return city == null ? "" : city.trim().toLowerCase(Locale.ROOT);
    }

    /**
     * Returns approximate road distance in km between two cities.
     * Same city always returns 0.0.
     */
    public double getDistanceKm(String cityA, String cityB) {
        String a = normalize(cityA);
        String b = normalize(cityB);
        if (a.isEmpty() || b.isEmpty()) {
            return FALLBACK_UNKNOWN_CITY_KM;
        }
        if (a.equals(b)) {
            return 0.0;
        }
        Map<String, Double> row = distanceTable.get(a);
        if (row != null && row.containsKey(b)) {
            return row.get(b);
        }
        return FALLBACK_UNKNOWN_CITY_KM;
    }

    /**
     * Checks whether two cities are within the allowed maxKm threshold.
     * Negative or null maxKm falls back to DEFAULT_MAX_KM (250 km).
     */
    public boolean isWithinMaxKm(String cityA, String cityB, Double maxKm) {
        double limit = (maxKm != null && maxKm >= 0) ? maxKm : DEFAULT_MAX_KM;
        return getDistanceKm(cityA, cityB) <= limit;
    }

    /**
     * Computes distance-decay proximity score P(d, r) = exp(-km / tau).
     * Same city yields 1.0.
     */
    public double computeProximityScore(double distanceKm, Double tauKm) {
        double tau = (tauKm != null && tauKm > 0) ? tauKm : DEFAULT_TAU_KM;
        return Math.exp(-Math.max(0.0, distanceKm) / tau);
    }

    /**
     * Computes proximity score directly from two city names.
     */
    public double computeProximityScore(String cityA, String cityB, Double tauKm) {
        return computeProximityScore(getDistanceKm(cityA, cityB), tauKm);
    }

    /**
     * Returns an unmodifiable copy of the loaded distance table keyed by canonical city name.
     */
    public Map<String, Map<String, Double>> getDistanceTable() {
        Map<String, Map<String, Double>> copy = new LinkedHashMap<>();
        for (Map.Entry<String, Map<String, Double>> entry : distanceTable.entrySet()) {
            String rowName = canonicalCityNames.getOrDefault(entry.getKey(), entry.getKey());
            Map<String, Double> cols = new LinkedHashMap<>();
            for (Map.Entry<String, Double> col : entry.getValue().entrySet()) {
                String colName = canonicalCityNames.getOrDefault(col.getKey(), col.getKey());
                cols.put(colName, col.getValue());
            }
            copy.put(rowName, Collections.unmodifiableMap(cols));
        }
        return Collections.unmodifiableMap(copy);
    }
}
