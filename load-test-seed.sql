/*
  Synthetic load-test seed for ClinicDB.
  Adds 100 rows to each application table (400 persons because each role has its own profile).
  All inserted rows carry the LT20261128 marker.
  Admin test accounts are disabled and cannot be used to sign in.
  Run manually in SSMS after reviewing. The whole batch rolls back on any error.
*/
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF EXISTS (SELECT 1 FROM dbo.departments WHERE name LIKE N'LT20261128 Dept %')
BEGIN
    ;THROW 51000, 'LT20261128 seed already exists. Refusing to add a duplicate batch.', 1;
END;

BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE @i int = 1;
    DECLARE @PersonAdmin int, @PersonDoctor int, @PersonReception int, @PersonClient int;
    DECLARE @AdminId int, @DepartmentId int, @DoctorId int, @ReceptionId int;
    DECLARE @ClientId int, @AppointmentId int, @RecordId int, @PrescriptionId int;

    WHILE @i <= 100
    BEGIN
        INSERT dbo.persons(first_name,last_name,phone,gender,address)
        VALUES(N'LoadAdmin',RIGHT('000'+CONVERT(varchar(3),@i),3),
               N'LT-A'+RIGHT('000000'+CONVERT(varchar(6),@i),6),
               CASE WHEN @i%2=0 THEN 'F' ELSE 'M' END,
               N'Synthetic load-test record LT20261128');
        SET @PersonAdmin = CONVERT(int,SCOPE_IDENTITY());

        INSERT dbo.admins(person_id) VALUES(@PersonAdmin);
        SET @AdminId = CONVERT(int,SCOPE_IDENTITY());

        INSERT dbo.users(person_id,email,password_hash,role,must_change_password,is_active)
        VALUES(@PersonAdmin,
               N'lt20261128.admin'+RIGHT('000'+CONVERT(varchar(3),@i),3)+N'@example.invalid',
               'DISABLED_LOAD_TEST_NO_LOGIN',3,1,0);

        INSERT dbo.departments(name,description)
        VALUES(N'LT20261128 Dept '+RIGHT('000'+CONVERT(varchar(3),@i),3),
               N'Synthetic load-test department LT20261128');
        SET @DepartmentId = CONVERT(int,SCOPE_IDENTITY());

        INSERT dbo.persons(first_name,last_name,phone,gender,address)
        VALUES(N'LoadDoctor',RIGHT('000'+CONVERT(varchar(3),@i),3),
               N'LT-D'+RIGHT('000000'+CONVERT(varchar(6),@i),6),
               CASE WHEN @i%2=0 THEN 'F' ELSE 'M' END,
               N'Synthetic load-test record LT20261128');
        SET @PersonDoctor = CONVERT(int,SCOPE_IDENTITY());

        INSERT dbo.doctors(person_id,department_id,specialization,created_by_admin_id)
        VALUES(@PersonDoctor,@DepartmentId,N'Load-test specialty',@AdminId);
        SET @DoctorId = CONVERT(int,SCOPE_IDENTITY());

        INSERT dbo.persons(first_name,last_name,phone,gender,address)
        VALUES(N'LoadReception',RIGHT('000'+CONVERT(varchar(3),@i),3),
               N'LT-R'+RIGHT('000000'+CONVERT(varchar(6),@i),6),
               CASE WHEN @i%2=0 THEN 'F' ELSE 'M' END,
               N'Synthetic load-test record LT20261128');
        SET @PersonReception = CONVERT(int,SCOPE_IDENTITY());

        INSERT dbo.receptionists(person_id,created_by_admin_id)
        VALUES(@PersonReception,@AdminId);
        SET @ReceptionId = CONVERT(int,SCOPE_IDENTITY());

        INSERT dbo.persons(first_name,last_name,phone,gender,address)
        VALUES(N'LoadClient',RIGHT('000'+CONVERT(varchar(3),@i),3),
               N'LT-C'+RIGHT('000000'+CONVERT(varchar(6),@i),6),
               CASE WHEN @i%2=0 THEN 'F' ELSE 'M' END,
               N'Synthetic load-test record LT20261128');
        SET @PersonClient = CONVERT(int,SCOPE_IDENTITY());

        INSERT dbo.clients(person_id,client_code,registered_by)
        VALUES(@PersonClient,'LT261128-'+RIGHT('000'+CONVERT(varchar(3),@i),3),@ReceptionId);
        SET @ClientId = CONVERT(int,SCOPE_IDENTITY());

        INSERT dbo.appointments(client_id,doctor_id,appointment_datetime,status,updated_by_receptionist_id)
        VALUES(@ClientId,@DoctorId,DATEADD(day,@i,SYSUTCDATETIME()),0,@ReceptionId);
        SET @AppointmentId = CONVERT(int,SCOPE_IDENTITY());

        INSERT dbo.medical_records(appointment_id,visit_description,diagnosis,notes,patient_instructions)
        VALUES(@AppointmentId,N'Synthetic load-test visit LT20261128',
               N'Synthetic test diagnosis',N'Not real patient information',N'Load-test data only');
        SET @RecordId = CONVERT(int,SCOPE_IDENTITY());

        INSERT dbo.payments(appointment_id,amount,payment_method,notes)
        VALUES(@AppointmentId,CAST(25+(@i%100) AS decimal(10,2)),N'Cash',
               N'Synthetic load-test payment LT20261128');

        INSERT dbo.prescriptions(medical_record_id) VALUES(@RecordId);
        SET @PrescriptionId = CONVERT(int,SCOPE_IDENTITY());

        INSERT dbo.prescription_items(prescription_id,medication_name,dosage,frequency,start_date,end_date,special_instructions)
        VALUES(@PrescriptionId,N'Load test medication',N'1 unit',N'Once daily',
               CONVERT(date,SYSUTCDATETIME()),DATEADD(day,7,CONVERT(date,SYSUTCDATETIME())),
               N'Synthetic load-test data LT20261128');

        SET @i += 1;
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;

-- Verify the number of rows inserted by this batch in each table.
SELECT 'admins' AS table_name, COUNT(*) AS rows_added
FROM dbo.admins a JOIN dbo.persons p ON p.id=a.person_id
WHERE p.address=N'Synthetic load-test record LT20261128'
UNION ALL
SELECT 'appointments', COUNT(*)
FROM dbo.appointments a JOIN dbo.receptionists r ON r.id=a.updated_by_receptionist_id
JOIN dbo.persons p ON p.id=r.person_id
WHERE p.address=N'Synthetic load-test record LT20261128'
UNION ALL SELECT 'clients', COUNT(*) FROM dbo.clients WHERE client_code LIKE 'LT261128-%'
UNION ALL SELECT 'departments', COUNT(*) FROM dbo.departments WHERE name LIKE N'LT20261128 Dept %'
UNION ALL SELECT 'doctors', COUNT(*) FROM dbo.doctors WHERE specialization=N'Load-test specialty'
UNION ALL SELECT 'medical_records', COUNT(*) FROM dbo.medical_records WHERE diagnosis=N'Synthetic test diagnosis'
UNION ALL SELECT 'payments', COUNT(*) FROM dbo.payments WHERE notes=N'Synthetic load-test payment LT20261128'
UNION ALL SELECT 'persons', COUNT(*) FROM dbo.persons WHERE address=N'Synthetic load-test record LT20261128'
UNION ALL SELECT 'prescription_items', COUNT(*) FROM dbo.prescription_items WHERE special_instructions=N'Synthetic load-test data LT20261128'
UNION ALL SELECT 'prescriptions', COUNT(*) FROM dbo.prescriptions pr JOIN dbo.medical_records mr ON mr.id=pr.medical_record_id WHERE mr.diagnosis=N'Synthetic test diagnosis'
UNION ALL SELECT 'receptionists', COUNT(*) FROM dbo.receptionists r JOIN dbo.persons p ON p.id=r.person_id WHERE p.address=N'Synthetic load-test record LT20261128'
UNION ALL SELECT 'users', COUNT(*) FROM dbo.users WHERE email LIKE N'lt20261128.admin%@example.invalid'
ORDER BY table_name;
