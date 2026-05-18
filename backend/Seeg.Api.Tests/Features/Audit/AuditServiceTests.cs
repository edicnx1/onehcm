using Moq;
using Npgsql;
using Seeg.Api.Features.Audit;
using System.Data;

namespace Seeg.Api.Tests.Features.Audit;

public class AuditServiceTests
{
    private readonly Mock<NpgsqlDataSource> _mockDataSource;

    public AuditServiceTests()
    {
        _mockDataSource = new Mock<NpgsqlDataSource>();
    }

    [Fact]
    public void AuditLog_ShouldHoldSIRHStandardFields()
    {
        // Arrange
        var logId = Guid.NewGuid();
        var now = DateTimeOffset.UtcNow;

        // Act
        var log = new AuditLog
        {
            Id = logId,
            Timestamp = now,
            UserId = "user@example.com",
            Action = "Create",
            EntityName = "Employee",
            EntityId = "EMP001",
            OldValues = null,
            NewValues = "{\"name\": \"John\"}",
            IpAddress = "127.0.0.1",
            RequestId = "req-1"
        };

        // Assert
        Assert.Equal(logId, log.Id);
        Assert.Equal(now, log.Timestamp);
        Assert.Equal("user@example.com", log.UserId);
        Assert.Equal("Create", log.Action);
        Assert.Equal("Employee", log.EntityName);
        Assert.Equal("EMP001", log.EntityId);
        Assert.Null(log.OldValues);
        Assert.NotNull(log.NewValues);
        Assert.Equal("127.0.0.1", log.IpAddress);
    }
    
    // Note: Logging test usually requires a real DB connection for Dapper, 
    // or a complex wrapper. For this unit test, we focus on model validity.
}
