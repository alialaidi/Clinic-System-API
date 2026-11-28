using ClinicApplication.Application.Common;
using ClinicApplication.Application.DTOs.Receptionists;
using ClinicApplication.Application.DTOs.Staff;
using ClinicApplication.Application.Interfaces.Services;
using ClinicApplication.Application.Mappings.Receptionists;
using ClinicApplication.Domain.Interfaces.Repositories;
using ClinicApplication.Domain.Entities;

namespace ClinicApplication.Application.Services;

public class ReceptionistService : IReceptionistService
{
    private readonly IReceptionistRepository _receptionistRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IPasswordHashService _passwordHashService;

    public ReceptionistService(IReceptionistRepository receptionistRepository, IUnitOfWork unitOfWork, IPasswordHashService passwordHashService)
    {
        _receptionistRepository = receptionistRepository;
        _unitOfWork = unitOfWork;
        _passwordHashService = passwordHashService;
    }

    public async Task<List<ReceptionistDTO>> GetAllReceptionistsAsync()
    {
        var receptionists = await _receptionistRepository.GetAllReceptionistsAsync();
        return receptionists.Select(receptionist => receptionist.ToDTO()).ToList();
    }

    public async Task<Result> UpdateReceptionistAsync(int receptionistId, UpdateReceptionistDTO updateReceptionistDTO)
    {
        var receptionist = await _receptionistRepository.GetReceptionistForUpdateAsync(receptionistId);
        if (receptionist is null)
            return Result.NotFound("The receptionist was not found");

        receptionist.Person.FirstName = updateReceptionistDTO.FirstName;
        receptionist.Person.LastName = updateReceptionistDTO.LastName;
        receptionist.Person.Phone = updateReceptionistDTO.Phone;
        receptionist.Person.DateOfBirth = updateReceptionistDTO.DateOfBirth;
        receptionist.Person.Gender = updateReceptionistDTO.Gender;
        receptionist.Person.Address = updateReceptionistDTO.Address;

        await _unitOfWork.CommitAsync();
        return Result.Success();
    }

    public async Task<Result> UpdateStatusAsync(int receptionistId, bool isActive)
    {
        var user = await _receptionistRepository.GetUserByReceptionistIdAsync(receptionistId);
        if (user is null)
            return Result.NotFound("The receptionist was not found");

        if (user.IsActive == isActive)
            return Result.BadRequest(isActive ? "The receptionist is already active" : "The receptionist is already inactive");

        user.IsActive = isActive;
        await _unitOfWork.CommitAsync();

        return Result.Success();
    }

    public async Task<Result<CreateStaffAccountResponseDTO>> CreateReceptionistAsync(CreateReceptionistDTO createReceptionistDTO, int userId)
    {
        var email = createReceptionistDTO.Email.Trim();
        if (await _receptionistRepository.UserExistsByEmailAsync(email))
            return Result<CreateStaffAccountResponseDTO>.Conflict("A user with the specified email already exists");

        var adminId = await _receptionistRepository.GetAdminIdByUserIdAsync(userId);
        if (adminId is null)
            return Result<CreateStaffAccountResponseDTO>.NotFound("The authenticated admin was not found");

        var receptionist = createReceptionistDTO.ToEntity(adminId.Value);
        var temporaryPassword = TemporaryPasswordGenerator.Generate();
        var user = new User
        {
            Person = receptionist.Person,
            Email = email,
            Role = 2,
            MustChangePassword = true,
            IsActive = true
        };
        user.PasswordHash = _passwordHashService.HashPassword(user, temporaryPassword);
        receptionist.Person.User = user;

        await _unitOfWork.BeginTransactionAsync();
        try
        {
            await _receptionistRepository.CreateReceptionistAsync(receptionist);
            await _unitOfWork.CommitTransactionAsync();
        }
        catch
        {
            await _unitOfWork.RollbackTransactionAsync();
            throw;
        }

        return Result<CreateStaffAccountResponseDTO>.Success(new CreateStaffAccountResponseDTO
        {
            Id = receptionist.Id,
            Email = email,
            TemporaryPassword = temporaryPassword
        });
    }
}
