-- ====================================================================
-- WELLCARE HOSPITAL - DATA VERIFICATION SCRIPT
-- 
-- Run this after migration to verify data integrity
-- ====================================================================

USE `wellcare_hospital_db`;

SELECT '=== DATA VERIFICATION REPORT ===' AS '';

-- 1. Check specialties count
SELECT 
    'Specialties Count' AS check_name,
    COUNT(*) AS count,
    CASE WHEN COUNT(*) >= 15 THEN 'PASS' ELSE 'FAIL' END AS status
FROM specialties;

-- 2. Check symptoms count
SELECT 
    'Symptoms Count' AS check_name,
    COUNT(*) AS count,
    CASE WHEN COUNT(*) >= 50 THEN 'PASS' ELSE 'FAIL' END AS status
FROM symptoms;

-- 3. Check mappings count
SELECT 
    'Symptom-Specialty Mappings Count' AS check_name,
    COUNT(*) AS count,
    CASE WHEN COUNT(*) >= 50 THEN 'PASS' ELSE 'FAIL' END AS status
FROM symptom_specialty_mapping;

-- 4. Check for duplicate symptoms
SELECT 
    'Duplicate Symptoms Check' AS check_name,
    COUNT(*) AS duplicate_count,
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END AS status
FROM (
    SELECT symptom_name, COUNT(*) as cnt
    FROM symptoms
    GROUP BY symptom_name
    HAVING COUNT(*) > 1
) AS duplicates;

-- 5. Check doctors with specialty mapping
SELECT 
    'Doctors with Specialty ID' AS check_name,
    SUM(CASE WHEN specialty_id IS NOT NULL THEN 1 ELSE 0 END) AS count,
    COUNT(*) AS total_doctors,
    ROUND((SUM(CASE WHEN specialty_id IS NOT NULL THEN 1 ELSE 0 END) * 100.0 / COUNT(*)), 2) AS percentage_mapped,
    CASE WHEN SUM(CASE WHEN specialty_id IS NOT NULL THEN 1 ELSE 0 END) = COUNT(*) THEN 'PASS' ELSE 'WARNING' END AS status
FROM doctors;

-- 6. Check unmapped symptoms (symptoms without any specialty mapping)
SELECT 
    'Unmapped Symptoms' AS check_name,
    COUNT(*) AS count,
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'WARNING' END AS status
FROM symptoms s
WHERE NOT EXISTS (
    SELECT 1 FROM symptom_specialty_mapping m WHERE m.symptom_id = s.symptom_id
);

-- 7. Check specialties without doctors
SELECT 
    'Specialties without Doctors' AS check_name,
    COUNT(*) AS count,
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'WARNING' END AS status
FROM specialties s
WHERE NOT EXISTS (
    SELECT 1 FROM doctors d WHERE d.specialty_id = s.specialty_id
);

-- 8. Sample data verification
SELECT '=== SAMPLE DATA VERIFICATION ===' AS '';

-- Show sample specialties
SELECT 'Sample Specialties:' AS info;
SELECT specialty_id, specialty_name FROM specialties LIMIT 5;

-- Show sample symptoms
SELECT 'Sample Symptoms:' AS info;
SELECT symptom_id, symptom_name FROM symptoms LIMIT 10;

-- Show sample mappings
SELECT 'Sample Symptom-Specialty Mappings:' AS info;
SELECT s.symptom_name, sp.specialty_name 
FROM symptom_specialty_mapping m
JOIN symptoms s ON m.symptom_id = s.symptom_id
JOIN specialties sp ON m.specialty_id = sp.specialty_id
LIMIT 10;

-- Show doctors with specialties
SELECT 'Sample Doctors with Specialties:' AS info;
SELECT d.doctor_name, d.specialization, s.specialty_name
FROM doctors d
LEFT JOIN specialties s ON d.specialty_id = s.specialty_id
LIMIT 5;

-- 9. Test recommendation logic simulation
SELECT '=== RECOMMENDATION LOGIC TEST ===' AS '';

-- Test: fever + cough should match General Medicine and Pulmonology
SELECT 
    'Test: fever + cough' AS test_case,
    COUNT(DISTINCT sp.specialty_name) AS matched_specialties,
    GROUP_CONCAT(DISTINCT sp.specialty_name) AS specialties
FROM symptoms s
JOIN symptom_specialty_mapping m ON s.symptom_id = m.symptom_id
JOIN specialties sp ON m.specialty_id = sp.specialty_name
WHERE s.symptom_name IN ('fever', 'cough');

-- Test: chest pain should match Cardiology
SELECT 
    'Test: chest pain' AS test_case,
    COUNT(DISTINCT sp.specialty_name) AS matched_specialties,
    GROUP_CONCAT(DISTINCT sp.specialty_name) AS specialties
FROM symptoms s
JOIN symptom_specialty_mapping m ON s.symptom_id = m.symptom_id
JOIN specialties sp ON m.specialty_id = sp.specialty_name
WHERE s.symptom_name = 'chest pain';

-- Test: skin rash should match Dermatology and Pediatrics
SELECT 
    'Test: skin rash' AS test_case,
    COUNT(DISTINCT sp.specialty_name) AS matched_specialties,
    GROUP_CONCAT(DISTINCT sp.specialty_name) AS specialties
FROM symptoms s
JOIN symptom_specialty_mapping m ON s.symptom_id = m.symptom_id
JOIN specialties sp ON m.specialty_id = sp.specialty_name
WHERE s.symptom_name = 'skin rash';

SELECT '=== VERIFICATION COMPLETE ===' AS '';
