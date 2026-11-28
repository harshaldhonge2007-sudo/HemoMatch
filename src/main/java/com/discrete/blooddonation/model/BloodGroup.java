package com.discrete.blooddonation.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

import java.util.Arrays;

public enum BloodGroup {
    O_MINUS("O-"),
    O_PLUS("O+"),
    A_MINUS("A-"),
    A_PLUS("A+"),
    B_MINUS("B-"),
    B_PLUS("B+"),
    AB_MINUS("AB-"),
    AB_PLUS("AB+");

    private final String label;

    BloodGroup(String label) {
        this.label = label;
    }

    @JsonValue
    public String getLabel() {
        return label;
    }

    @JsonCreator
    public static BloodGroup fromString(String text) {
        if (text == null || text.trim().isEmpty()) {
            return null;
        }
        String clean = text.trim();
        for (BloodGroup bg : BloodGroup.values()) {
            if (bg.label.equalsIgnoreCase(clean) || bg.name().equalsIgnoreCase(clean.replace("-", "_MINUS").replace("+", "_PLUS"))) {
                return bg;
            }
        }
        throw new IllegalArgumentException("Unknown blood group: '" + text + "'. Allowed values: O-, O+, A-, A+, B-, B+, AB-, AB+");
    }

    @Override
    public String toString() {
        return label;
    }
}
