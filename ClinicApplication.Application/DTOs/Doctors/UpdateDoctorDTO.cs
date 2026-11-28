using System.ComponentModel.DataAnnotations;

namespace ClinicApplication.Application.DTOs.Doctors;

public class UpdateDoctorDTO
{
    [Range(1, int.MaxValue, ErrorMessage = "DepartmentId must be greater than zero.")]
    public int DepartmentId { get; set; }

    [StringLength(100, ErrorMessage = "Specialization cannot exceed 100 characters.")]
    public string? Specialization { get; set; }
}
