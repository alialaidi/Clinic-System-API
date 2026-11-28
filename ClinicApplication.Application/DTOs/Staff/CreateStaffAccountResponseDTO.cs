namespace ClinicApplication.Application.DTOs.Staff;

public class CreateStaffAccountResponseDTO
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string TemporaryPassword { get; set; } = string.Empty;
}
