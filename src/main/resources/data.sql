-- Sample / Demonstration Seed Data for Discrete Mathematics Demo
-- NOTE: Fictional academic data only. Not real patient/donor records.

-- Clear previous data if re-running
DELETE FROM recipients;
DELETE FROM donors;

-- ========================================================
-- Academic Demo Universe (Donors D1 to D5 for Scenario A)
-- ========================================================
-- D1: O+, Pune, Available
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D1', 'Aarav Sharma', 'O_PLUS', 'Pune', TRUE, '+91-98201-00001', '2026-01-15');

-- D2: A+, Mumbai, Available
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D2', 'Rohan Verma', 'A_PLUS', 'Mumbai', TRUE, '+91-98201-00002', '2026-02-10');

-- D3: B+, Pune, Unavailable
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D3', 'Neha Kulkarni', 'B_PLUS', 'Pune', FALSE, '+91-98201-00003', '2026-03-01');

-- D4: O+, Pune, Available
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D4', 'Pooja Patil', 'O_PLUS', 'Pune', TRUE, '+91-98201-00004', '2026-01-20');

-- D5: AB+, Pune, Available
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D5', 'Vikram Joshi', 'AB_PLUS', 'Pune', TRUE, '+91-98201-00005', '2026-02-25');

-- ========================================================
-- General Dataset Donors (Covering all 8 blood groups & cities)
-- ========================================================
-- D101: O+ in Pune (Available)
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D101', 'Aditya Deshmukh', 'O_PLUS', 'Pune', TRUE, '+91-98201-10101', '2026-01-10');

-- D102: A+ in Pune (Available)
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D102', 'Sneha Shinde', 'A_PLUS', 'Pune', TRUE, '+91-98201-10102', '2026-02-14');

-- D103: O- in Pune (Universal RBC donor, Available)
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D103', 'Karan Mehta', 'O_MINUS', 'Pune', TRUE, '+91-98201-10103', '2025-12-05');

-- D104: B+ in Mumbai (Available) - Competing scenario key donor
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D104', 'Ananya Roy', 'B_PLUS', 'Mumbai', TRUE, '+91-98201-10104', '2026-01-08');

-- D105: B+ in Mumbai (Available)
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D105', 'Siddharth Nair', 'B_PLUS', 'Mumbai', TRUE, '+91-98201-10105', '2026-02-18');

-- D106: O- in Mumbai (Universal RBC donor, Available)
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D106', 'Priya Iyer', 'O_MINUS', 'Mumbai', TRUE, '+91-98201-10106', '2026-03-12');

-- D107: A- in Pune (Compatible for R103 but UNAVAILABLE -> Scenario D)
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D107', 'Rahul Chavan', 'A_MINUS', 'Pune', FALSE, '+91-98201-10107', '2026-03-15');

-- D108: A- in Mumbai (Available)
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D108', 'Kavita Rao', 'A_MINUS', 'Mumbai', TRUE, '+91-98201-10108', '2026-02-02');

-- D109: B- in Pune (Available)
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D109', 'Manish Gokhale', 'B_MINUS', 'Pune', TRUE, '+91-98201-10109', '2026-01-25');

-- D110: AB- in Nashik (Available)
INSERT INTO donors (id, name, blood_group, city, available, contact_number, last_donation_date)
VALUES ('D110', 'Tanvi Sawant', 'AB_MINUS', 'Nashik', TRUE, '+91-98201-10110', '2026-03-20');

-- ========================================================
-- Recipients (Covering Scenarios B through F)
-- ========================================================
-- R101: AB+ in Pune, HIGH Urgency -> Scenario B (Multiple compatible donors: O+, A+, B+, AB-)
INSERT INTO recipients (id, name, required_blood_group, city, urgency, contact)
VALUES ('R101', 'Arjun Kapoor', 'AB_PLUS', 'Pune', 'HIGH', 'hospital_pune_icu@sample.edu');

-- R102: B- in Nashik, CRITICAL Urgency -> Scenario C (No eligible donor in Nashik STRICT mode; found in Mumbai via PREFERRED mode)
INSERT INTO recipients (id, name, required_blood_group, city, urgency, contact)
VALUES ('R102', 'Meera Bansal', 'B_MINUS', 'Nashik', 'CRITICAL', 'nashik_emergency@sample.edu');

-- R103: A- in Pune, MEDIUM Urgency -> Scenario D (D107 is A- in Pune but UNAVAILABLE; D103 is O- in Pune available)
INSERT INTO recipients (id, name, required_blood_group, city, urgency, contact)
VALUES ('R103', 'Devendra More', 'A_MINUS', 'Pune', 'MEDIUM', 'pune_clinic@sample.edu');

-- R104: A+ in Pune, LOW Urgency -> Scenario E (Can receive from O-, O+, A-, A+; demonstrates cross-blood group compatibility)
INSERT INTO recipients (id, name, required_blood_group, city, urgency, contact)
VALUES ('R104', 'Sunita Jadhav', 'A_PLUS', 'Pune', 'LOW', 'pune_general@sample.edu');

-- R105: B+ in Mumbai, HIGH Urgency -> Scenario F (Competes with R106 for B+ donors in Mumbai)
INSERT INTO recipients (id, name, required_blood_group, city, urgency, contact)
VALUES ('R105', 'Rajesh Kadam', 'B_PLUS', 'Mumbai', 'HIGH', 'mumbai_ward_a@sample.edu');

-- R106: B+ in Mumbai, CRITICAL Urgency -> Scenario F (Competes with R105; Kuhn algorithm finds matching for both using D104 and D105 or D106)
INSERT INTO recipients (id, name, required_blood_group, city, urgency, contact)
VALUES ('R106', 'Fatima Shaikh', 'B_PLUS', 'Mumbai', 'CRITICAL', 'mumbai_icu_b@sample.edu');

-- R107: O- in Pune, CRITICAL Urgency -> Requires strictly O- (Universal donor is only compatible type for O- recipient)
INSERT INTO recipients (id, name, required_blood_group, city, urgency, contact)
VALUES ('R107', 'Gaurav Kulkarni', 'O_MINUS', 'Pune', 'CRITICAL', 'pune_trauma@sample.edu');
