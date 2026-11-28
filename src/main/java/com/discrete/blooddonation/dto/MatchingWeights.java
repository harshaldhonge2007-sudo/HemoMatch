package com.discrete.blooddonation.dto;

import com.discrete.blooddonation.service.CityDistanceService;

/**
 * Configurable objective weights for Weighted Bipartite Matching (Hungarian / Kuhn-Munkres):
 * W(d, r) = alpha * U(r) + beta * S(d) + gamma * P(d, r)
 * where P(d, r) = exp(-km / tau).
 */
public class MatchingWeights {

    public static final double DEFAULT_ALPHA = 1.0;
    public static final double DEFAULT_BETA = 30.0;
    public static final double DEFAULT_GAMMA = 40.0;
    public static final double DEFAULT_TAU = CityDistanceService.DEFAULT_TAU_KM;

    private double alpha = DEFAULT_ALPHA;
    private double beta = DEFAULT_BETA;
    private double gamma = DEFAULT_GAMMA;
    private double tau = DEFAULT_TAU;

    public MatchingWeights() {
    }

    public MatchingWeights(double alpha, double beta, double gamma, double tau) {
        this.alpha = alpha;
        this.beta = beta;
        this.gamma = gamma;
        this.tau = tau > 0 ? tau : DEFAULT_TAU;
    }

    public static MatchingWeights defaults() {
        return new MatchingWeights(DEFAULT_ALPHA, DEFAULT_BETA, DEFAULT_GAMMA, DEFAULT_TAU);
    }

    public double getAlpha() {
        return alpha;
    }

    public void setAlpha(double alpha) {
        this.alpha = alpha;
    }

    public double getBeta() {
        return beta;
    }

    public void setBeta(double beta) {
        this.beta = beta;
    }

    public double getGamma() {
        return gamma;
    }

    public void setGamma(double gamma) {
        this.gamma = gamma;
    }

    public double getTau() {
        return tau;
    }

    public void setTau(double tau) {
        this.tau = tau > 0 ? tau : DEFAULT_TAU;
    }
}
