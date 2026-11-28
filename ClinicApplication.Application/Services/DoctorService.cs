using ClinicApplication.Application.Common;
using ClinicApplication.Application.DTOs.Doctors;
using ClinicApplication.Application.DTOs.Staff;
using ClinicApplication.Application.Interfaces.Services;
using ClinicApplication.Application.Mappings.Doctors;
using ClinicApplication.Domain.Entities;
using ClinicApplication.Domain.Interfaces.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace ClinicApplication.Application.Services
{
    public class DoctorService : IDoctorService
    {
        private readonly IDoctorRepository _doctorRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IPasswordHashService _passwordHashService;
        public DoctorService(IDoctorRepository doctorRepository, IUnitOfWork uow, IPasswordHashService passwordHashService)
        {
            _doctorRepository = doctorRepository;
            _unitOfWork = uow;
            _passwordHashService = passwordHashService;
        }

        public async Task<List<DoctorDTO>> GetAllDoctorsAsync()
        {
            var doctors = await _doctorRepository.GetAllDoctorsAsync();
            return doctors.Select(d => d.ToDTO()).ToList();
        }

        public async Task<DoctorDTO?> GetDoctorByIdAsync(int id)
        {
            var doctor = await _doctorRepository.GetDoctorByIdAsync(id);
            return doctor?.ToDTO();
        }
       

        public async Task<Result<CreateStaffAccountResponseDTO>> CreateDoctorAsync(CreateDoctorDTO createDoctorDTO, int adminUserId)
        {
            if (!await _doctorRepository.DepartmentExistsAsync(createDoctorDTO.DepartmentId))
                return Result<CreateStaffAccountResponseDTO>.NotFound("The specified department was not found");

            var email = createDoctorDTO.Email.Trim();
            if (await _doctorRepository.UserExistsByEmailAsync(email))
                return Result<CreateStaffAccountResponseDTO>.Conflict("A user with the specified email already exists");

            var adminId = await _doctorRepository.GetAdminIdByUserIdAsync(adminUserId);
            if (adminId is null)
                return Result<CreateStaffAccountResponseDTO>.NotFound("The authenticated admin was not found");

            var temporaryPassword = TemporaryPasswordGenerator.Generate();
            var doctor = createDoctorDTO.ToEntity();
            doctor.CreatedByAdminId = adminId.Value;
            var user = new User
            {
                Person = doctor.Person,
                Email = email,
                Role = 1,
                MustChangePassword = true,
                IsActive = true
            };
            user.PasswordHash = _passwordHashService.HashPassword(user, temporaryPassword);
            doctor.Person.User = user;

            await _unitOfWork.BeginTransactionAsync();
            try
            {
                await _doctorRepository.CreateDoctorAsync(doctor);
                await _unitOfWork.CommitTransactionAsync();
            }
            catch
            {
                await _unitOfWork.RollbackTransactionAsync();
                throw;
            }

            return Result<CreateStaffAccountResponseDTO>.Success(new CreateStaffAccountResponseDTO
            {
                Id = doctor.Id,
                Email = email,
                TemporaryPassword = temporaryPassword
            });
        }


        public async Task<Result> UpdateDoctorAsync(int doctorId, UpdateDoctorDTO updateDoctorDTO)
        {
            var doctor = await _doctorRepository.GetDoctorForUpdateAsync(doctorId);
            if (doctor is null)
                return Result.NotFound("The doctor was not found");
            
            if (!await _doctorRepository.DepartmentExistsAsync(updateDoctorDTO.DepartmentId))
                return Result.NotFound("The specified department was not found");

            doctor.DepartmentId = updateDoctorDTO.DepartmentId;
            doctor.Specialization = updateDoctorDTO.Specialization;
            await _unitOfWork.CommitAsync();
            return Result.Success();
        }

        public async Task<Result> MoveDoctorAsync(int doctorId, int newDepartmentId)
        {
            var doctor = await _doctorRepository.GetDoctorForUpdateAsync(doctorId);
            if (doctor is null)
                return Result.NotFound("The doctor was not found");

            if (!await _doctorRepository.DepartmentExistsAsync(newDepartmentId))
                return Result.NotFound("The new department was not found");

            if (doctor.DepartmentId == newDepartmentId)
                return Result.BadRequest("The doctor is already in the specified department");

            doctor.DepartmentId = newDepartmentId;   
            await _unitOfWork.CommitAsync();

            return Result.Success();
        }

        public async Task<Result> UpdateStatusAsync(int doctorId, bool isActive)
        {
            var user = await _doctorRepository.GetUserByDoctorIdAsync(doctorId);
            if (user is null)
                return Result.NotFound("The doctor was not found");

            if (user.IsActive == isActive)
                return Result.BadRequest(isActive ? "The doctor is already active" : "The doctor is already inactive");

            if (!isActive && await _doctorRepository.HasUpcomingAppointmentsAsync(doctorId))
                return Result.Conflict("The doctor has upcoming appointments, please handle them first");

            user.IsActive = isActive;              
            await _unitOfWork.CommitAsync();       

            return Result.Success();
        }

        public async Task<Result<List<DoctorAppointmentDTO>>> GetMyAppointmentsAsync(
            int userId, DateOnly? date, byte? status)
        {
            var doctorId = await _doctorRepository.GetDoctorIdByUserIdAsync(userId);
            if (doctorId is null)
                return Result<List<DoctorAppointmentDTO>>.NotFound("The doctor was not found");

            var appointments = await _doctorRepository.GetAppointmentsByDoctorAsync(doctorId.Value, date, status);

            var dtos = appointments.Select(a => new DoctorAppointmentDTO
            {
                Id = a.Id,
                AppointmentDatetime = a.AppointmentDatetime,
                Status = a.Status,
                ClientName = $"{a.Client.Person.FirstName} {a.Client.Person.LastName}",
                ClientCode = a.Client.ClientCode
            }).ToList();

            return Result<List<DoctorAppointmentDTO>>.Success(dtos);
        }
    
    
    }
}
