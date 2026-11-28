using ClinicApplication.Domain.Entities;

namespace ClinicApplication.Domain.Interfaces.Repositories;

public interface IReceptionistRepository
{
    Task<List<Receptionist>> GetAllReceptionistsAsync();
    Task<Receptionist?> GetReceptionistForUpdateAsync(int receptionistId);
    Task<User?> GetUserByReceptionistIdAsync(int receptionistId);
    Task<int?> GetAdminIdByUserIdAsync(int userId);
    Task<bool> UserExistsByEmailAsync(string email);
    Task<Receptionist> CreateReceptionistAsync(Receptionist receptionist);
}
