using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MosaicTalent.Migrations
{
    /// <inheritdoc />
    public partial class RolePerformanceReviews : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "RolePerformanceReviews",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<int>(type: "integer", nullable: false),
                    ProjectId = table.Column<Guid>(type: "uuid", nullable: false),
                    ReviewerDeveloperId = table.Column<Guid>(type: "uuid", nullable: false),
                    RevieweeDeveloperId = table.Column<Guid>(type: "uuid", nullable: false),
                    ProfessionalRole = table.Column<int>(type: "integer", nullable: false),
                    RubricVersion = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    ScoresJson = table.Column<string>(type: "text", nullable: false),
                    Feedback = table.Column<string>(type: "character varying(3000)", maxLength: 3000, nullable: false),
                    RevieweeResponse = table.Column<string>(type: "character varying(3000)", maxLength: 3000, nullable: true),
                    IsDisputed = table.Column<bool>(type: "boolean", nullable: false),
                    ReviewedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RespondedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    Version = table.Column<Guid>(type: "uuid", nullable: false),
                    CreationTime = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatorUserId = table.Column<long>(type: "bigint", nullable: true),
                    LastModificationTime = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    LastModifierUserId = table.Column<long>(type: "bigint", nullable: true),
                    IsDeleted = table.Column<bool>(type: "boolean", nullable: false),
                    DeleterUserId = table.Column<long>(type: "bigint", nullable: true),
                    DeletionTime = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RolePerformanceReviews", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_RolePerformanceReviews_TenantId_ProjectId_ReviewerDeveloper~",
                table: "RolePerformanceReviews",
                columns: new[] { "TenantId", "ProjectId", "ReviewerDeveloperId", "RevieweeDeveloperId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_RolePerformanceReviews_TenantId_RevieweeDeveloperId",
                table: "RolePerformanceReviews",
                columns: new[] { "TenantId", "RevieweeDeveloperId" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "RolePerformanceReviews");
        }
    }
}
