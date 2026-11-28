using ClinicApplication.Application.DTOs.Receptionists;
using ClinicApplication.Domain.Entities;

namespace ClinicApplication.Application.Mappings.Receptionists;

public static class ReceptionistMappings
{
    public static Receptionist ToEntity(this CreateReceptionistDTO createReceptionistDTO, int adminId)
    {
        ArgumentNullException.ThrowIfNull(createReceptionistDTO);

        return new Receptionist
        {
            CreatedByAdminId = adminId,
            Person = new Person
            {
                FirstName = createReceptionistDTO.FirstName.Trim(),
                LastName = createReceptionistDTO.LastName.Trim(),
                DateOfBirth = createReceptionistDTO.DateOfBirth,
                Gender = createReceptionistDTO.Gender,
                Phone = createReceptionistDTO.Phone.Trim(),
                Address = createReceptionistDTO.Address?.Trim()
            }
        };
    }

    public static ReceptionistDTO ToDTO(this Receptionist receptionist)
    {
        ArgumentNullException.ThrowIfNull(receptionist);

        return new ReceptionistDTO
        {
            Id = receptionist.Id,
            FirstName = receptionist.Person?.FirstName ?? string.Empty,
            LastName = receptionist.Person?.LastName ?? string.Empty,
            Email = receptionist.Person?.User?.Email ?? string.Empty,
            Phone = receptionist.Person?.Phone ?? string.Empty,
            DateOfBirth = receptionist.Person?.DateOfBirth,
            Gender = receptionist.Person?.Gender,
            Address = receptionist.Person?.Address,
            IsActive = receptionist.Person?.User?.IsActive,
            CreatedByAdminName = string.Join(" ",
                new[]
                {
                    receptionist.CreatedByAdmin?.Person?.FirstName,
                    receptionist.CreatedByAdmin?.Person?.LastName
                }.Where(name => !string.IsNullOrWhiteSpace(name)))
        };
    }
}
