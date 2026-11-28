-- Blood Donation Matching System Schema
-- Discrete Mathematics Demonstration Project

CREATE TABLE IF NOT EXISTS donors (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    blood_group VARCHAR(15) NOT NULL,
    city VARCHAR(100) NOT NULL,
    available BOOLEAN NOT NULL DEFAULT TRUE,
    contact_number VARCHAR(30) NOT NULL,
    last_donation_date DATE NULL
);

CREATE TABLE IF NOT EXISTS recipients (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    required_blood_group VARCHAR(15) NOT NULL,
    city VARCHAR(100) NOT NULL,
    urgency VARCHAR(20) NOT NULL,
    contact VARCHAR(50) NULL
);
