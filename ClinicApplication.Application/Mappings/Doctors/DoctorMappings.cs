using ClinicApplication.Application.DTOs.Doctors;
using ClinicApplication.Domain.Entities;

namespace ClinicApplication.Application.Mappings.Doctors;

public static class DoctorMappings
{
    public static DoctorDTO ToDTO(this Doctor doctor)
    {
        ArgumentNullException.ThrowIfNull(doctor);

        return new DoctorDTO
        {
            Id = doctor.Id,
            FirstName = doctor.Person?.FirstName ?? string.Empty,
            LastName = doctor.Person?.LastName ?? string.Empty,
            Email = doctor.Person?.User?.Email ?? string.Empty,

            CreatedByAdminName = string.Join(" ",
                new[]
                {
                doctor.CreatedByAdmin?.Person?.FirstName,
                doctor.CreatedByAdmin?.Person?.LastName
                }.Where(name => !string.IsNullOrWhiteSpace(name))),

            DepartmentName = doctor.Department?.Name ?? string.Empty,
            DepartmentId = doctor.DepartmentId,
            Specialization = doctor.Specialization,
            IsActive = doctor.Person?.User?.IsActive
        };
    }


    public static Doctor ToEntity(this CreateDoctorDTO doctorCreateDto)
    {
        ArgumentNullException.ThrowIfNull(doctorCreateDto);
        return new Doctor
        {
            DepartmentId = doctorCreateDto.DepartmentId,
            Specialization = doctorCreateDto.Specialization,
            Person = new Person
            {
                FirstName = doctorCreateDto.FirstName.Trim(),
                LastName = doctorCreateDto.LastName.Trim(),
                DateOfBirth = doctorCreateDto.DateOfBirth,
                Gender = doctorCreateDto.Gender,
                Phone = doctorCreateDto.Phone.Trim(),
                Address = doctorCreateDto.Address?.Trim()
            }
        };
    }


    public static Doctor ToEntity(this UpdateDoctorDTO doctorUpdateDto)
    {
        ArgumentNullException.ThrowIfNull(doctorUpdateDto);
        return new Doctor
        {
            DepartmentId = doctorUpdateDto.DepartmentId,
            Specialization = doctorUpdateDto.Specialization
        };
    }



}
