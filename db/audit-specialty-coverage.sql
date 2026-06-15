-- ====================================================================
-- WELLCARE HOSPITAL - SPECIALTY COVERAGE AUDIT
-- 
-- This script audits the current state of specialties and doctors
-- to identify gaps in specialty coverage
-- ====================================================================

USE `wellcare_hospital_db`;

SELECT '=== SPECIALTY COVERAGE AUDIT ===' AS '';

-- 1. Count all specialties
SELECT 
    'Total Specialties' AS metric,
    COUNT(*) AS count
FROM specialties;

-- 2. Count all doctors
SELECT 
    'Total Doctors' AS metric,
    COUNT(*) AS count
FROM doctors;

-- 3. Specialty coverage report
SELECT 
    s.specialty_id,
    s.specialty_name,
    COUNT(DISTINCT d.doctor_id) AS doctor_count,
    CASE 
        WHEN COUNT(DISTINCT d.doctor_id) = 0 THEN 'CRITICAL: No doctors'
        WHEN COUNT(DISTINCT d.doctor_id) < 2 THEN 'WARNING: Low coverage'
        ELSE 'OK'
    END AS status
FROM specialties s
LEFT JOIN doctors d ON s.specialty_id = d.specialty_id
GROUP BY s.specialty_id, s.specialty_name
ORDER BY doctor_count ASC, s.specialty_name;

-- 4. Doctors without specialty mapping
SELECT 
    'Doctors without specialty_id' AS issue,
    COUNT(*) AS count
FROM doctors
WHERE specialty_id IS NULL;

-- 5. List doctors without specialty
SELECT 
    d.doctor_id,
    d.doctor_name,
    d.specialization,
    d.specialty_id
FROM doctors d
WHERE d.specialty_id IS NULL;

-- 6. Active doctors per specialty
SELECT 
    s.specialty_name,
    COUNT(DISTINCT d.doctor_id) AS total_doctors,
    SUM(CASE WHEN d.is_active = 1 THEN 1 ELSE 0 END) AS active_doctors
FROM specialties s
LEFT JOIN doctors d ON s.specialty_id = d.specialty_id
GROUP BY s.specialty_id, s.specialty_name
ORDER BY active_doctors ASC;

-- 7. Specialties with zero doctors
SELECT 
    'Specialties with NO doctors' AS critical_issue,
    GROUP_CONCAT(s.specialty_name) AS specialties
FROM specialties s
LEFT JOIN doctors d ON s.specialty_id = d.specialty_id
GROUP BY s.specialty_id
HAVING COUNT(d.doctor_id) = 0;

-- 8. Sample doctor data structure
SELECT 
    'Sample doctor record structure' AS info;
DESCRIBE doctors;

-- 9. Sample specialty data structure
SELECT 
    'Sample specialty record structure' AS info;
DESCRIBE specialties;

SELECT '=== AUDIT COMPLETE ===' AS '';
