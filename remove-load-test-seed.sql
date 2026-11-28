/*
  Finish removing the LT20261128 seed from ClinicDB.
  The ID ranges below were read-only verified: they contain only the seed rows.
  Child records (medical_records, payments, prescriptions, prescription_items) have already been removed.
  Run this in SSMS against ClinicDB.
*/
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF (SELECT COUNT(*) FROM dbo.appointments WHERE id BETWEEN 6 AND 105) <> 100
 OR (SELECT COUNT(*) FROM dbo.clients WHERE id BETWEEN 105 AND 204) <> 100
 OR (SELECT COUNT(*) FROM dbo.doctors WHERE id BETWEEN 1107 AND 1206) <> 100
 OR (SELECT COUNT(*) FROM dbo.receptionists WHERE id BETWEEN 103 AND 202) <> 100
 OR (SELECT COUNT(*) FROM dbo.admins WHERE id BETWEEN 104 AND 203) <> 100
 OR (SELECT COUNT(*) FROM dbo.users WHERE id BETWEEN 1115 AND 1214) <> 100
 OR (SELECT COUNT(*) FROM dbo.departments WHERE id BETWEEN 1111 AND 1210) <> 100
 OR (SELECT COUNT(*) FROM dbo.persons WHERE id BETWEEN 1415 AND 1814) <> 400
 OR EXISTS (SELECT 1 FROM dbo.medical_records WHERE id BETWEEN 2 AND 101)
 OR EXISTS (SELECT 1 FROM dbo.payments WHERE id BETWEEN 3 AND 102)
 OR EXISTS (SELECT 1 FROM dbo.prescriptions WHERE id BETWEEN 2 AND 101)
 OR EXISTS (SELECT 1 FROM dbo.prescription_items WHERE id BETWEEN 2 AND 101)
BEGIN
    ;THROW 52000, 'ClinicDB does not match the verified LT20261128 cleanup snapshot; nothing was deleted.', 1;
END;

BEGIN TRY
    BEGIN TRANSACTION;
    DELETE FROM dbo.appointments WHERE id BETWEEN 6 AND 105;
    DELETE FROM dbo.clients WHERE id BETWEEN 105 AND 204;
    DELETE FROM dbo.doctors WHERE id BETWEEN 1107 AND 1206;
    DELETE FROM dbo.receptionists WHERE id BETWEEN 103 AND 202;
    DELETE FROM dbo.admins WHERE id BETWEEN 104 AND 203;
    DELETE FROM dbo.users WHERE id BETWEEN 1115 AND 1214;
    DELETE FROM dbo.departments WHERE id BETWEEN 1111 AND 1210;
    DELETE FROM dbo.persons WHERE id BETWEEN 1415 AND 1814;
    COMMIT TRANSACTION;
    SELECT 'LT20261128 seed cleanup complete' AS result;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;

