using Microsoft.AspNetCore.Mvc;

namespace BeautyAkademiet.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class HealthController : ControllerBase
{
    [HttpGet]
    public IActionResult Get() => Ok(new
    {
        status = "healthy",
        service = "BeautyAkademiet.Api",
        utcTime = DateTimeOffset.UtcNow
    });
}
