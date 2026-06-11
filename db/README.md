WellCare Hospital - Database Helper

This folder contains the SQL schema and sample seed data for the WellCare demo application.

Quick import (XAMPP / phpMyAdmin):
1. Start Apache and MySQL in XAMPP Control Panel.
2. Go to http://localhost/phpmyadmin/ and select Import.
3. Choose `database.sql` and click Go.

Security & privacy notes (short):
- Do NOT run or log `SELECT *` queries in production or admin UIs; they often return PII and sensitive columns such as `password_hash`.
- Always query minimal columns. Example for an admin list view:
  SELECT patient_id, full_name, email, city, created_at FROM patients ORDER BY created_at DESC;
- Mask phone numbers, addresses, or emails in UI outputs when full data is not necessary.
- Use prepared statements / parameterised queries in all code interacting with the DB.
- Create a dedicated DB user with limited privileges for the application (no global or root access).

If you need an export for tests or migrations, build a purpose-specific query and store the export artefact securely.
