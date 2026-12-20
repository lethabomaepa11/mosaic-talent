using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MosaicTalent.Migrations
{
    /// <inheritdoc />
    public partial class PendingMigrationsBuildJourney : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ProfessionalRole",
                table: "ProjectTasks",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "AdmissionPolicy",
                table: "Projects",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "BusinessAnalystSlots",
                table: "Projects",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "QualityAssuranceSlots",
                table: "Projects",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "RoleRosterVersion",
                table: "Projects",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "ScenarioKey",
                table: "Projects",
                type: "character varying(80)",
                maxLength: 80,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ScenarioPhase",
                table: "Projects",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "ScenarioPlanningOnly",
                table: "Projects",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "SoftwareDeveloperSlots",
                table: "Projects",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "AcceptedProfessionalRole",
                table: "ProjectMembers",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "OnboardedAtUtc",
                table: "ProjectMembers",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "OnboardingFirstTaskId",
                table: "ProjectMembers",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "OnboardingRequired",
                table: "ProjectMembers",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "ProfessionalRole",
                table: "ProjectMembers",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "ReviewedProjectBrief",
                table: "ProjectMembers",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "ReviewedResources",
                table: "ProjectMembers",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "ReviewedTeam",
                table: "ProjectMembers",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "CareerAspiration",
                table: "DeveloperProfiles",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "ProjectJoinRequests",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<int>(type: "integer", nullable: false),
                    ProjectId = table.Column<Guid>(type: "uuid", nullable: false),
                    DeveloperId = table.Column<Guid>(type: "uuid", nullable: false),
                    ProfessionalRole = table.Column<int>(type: "integer", nullable: false),
                    ConfirmedWorkloadScore = table.Column<int>(type: "integer", nullable: true),
                    Status = table.Column<int>(type: "integer", nullable: false),
                    RequestedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    DecidedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    DecidedByDeveloperId = table.Column<Guid>(type: "uuid", nullable: true),
                    DecisionReason = table.Column<string>(type: "character varying(600)", maxLength: 600, nullable: true),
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
                    table.PrimaryKey("PK_ProjectJoinRequests", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ProjectJoinRequests_TenantId_DeveloperId_Status",
                table: "ProjectJoinRequests",
                columns: new[] { "TenantId", "DeveloperId", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_ProjectJoinRequests_TenantId_ProjectId_DeveloperId",
                table: "ProjectJoinRequests",
                columns: new[] { "TenantId", "ProjectId", "DeveloperId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ProjectJoinRequests_TenantId_ProjectId_Status",
                table: "ProjectJoinRequests",
                columns: new[] { "TenantId", "ProjectId", "Status" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ProjectJoinRequests");

            migrationBuilder.DropColumn(
                name: "ProfessionalRole",
                table: "ProjectTasks");

            migrationBuilder.DropColumn(
                name: "AdmissionPolicy",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "BusinessAnalystSlots",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "QualityAssuranceSlots",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "RoleRosterVersion",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "ScenarioKey",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "ScenarioPhase",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "ScenarioPlanningOnly",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "SoftwareDeveloperSlots",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "AcceptedProfessionalRole",
                table: "ProjectMembers");

            migrationBuilder.DropColumn(
                name: "OnboardedAtUtc",
                table: "ProjectMembers");

            migrationBuilder.DropColumn(
                name: "OnboardingFirstTaskId",
                table: "ProjectMembers");

            migrationBuilder.DropColumn(
                name: "OnboardingRequired",
                table: "ProjectMembers");

            migrationBuilder.DropColumn(
                name: "ProfessionalRole",
                table: "ProjectMembers");

            migrationBuilder.DropColumn(
                name: "ReviewedProjectBrief",
                table: "ProjectMembers");

            migrationBuilder.DropColumn(
                name: "ReviewedResources",
                table: "ProjectMembers");

            migrationBuilder.DropColumn(
                name: "ReviewedTeam",
                table: "ProjectMembers");

            migrationBuilder.DropColumn(
                name: "CareerAspiration",
                table: "DeveloperProfiles");
        }
    }
}
