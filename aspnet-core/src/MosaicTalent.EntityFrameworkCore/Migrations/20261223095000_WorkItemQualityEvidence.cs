using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MosaicTalent.Migrations
{
    /// <inheritdoc />
    public partial class WorkItemQualityEvidence : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ActualResult",
                table: "ProjectTasks",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "AffectedWorkItemId",
                table: "ProjectTasks",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DefectReportedByDeveloperId",
                table: "ProjectTasks",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "DefectState",
                table: "ProjectTasks",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ExpectedResult",
                table: "ProjectTasks",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReproductionSteps",
                table: "ProjectTasks",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "WorkItemAcceptanceTests",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<int>(type: "integer", nullable: false),
                    ProjectId = table.Column<Guid>(type: "uuid", nullable: false),
                    WorkItemId = table.Column<Guid>(type: "uuid", nullable: false),
                    AuthorDeveloperId = table.Column<Guid>(type: "uuid", nullable: false),
                    Title = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: false),
                    Steps = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    ExpectedResult = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    CreationTime = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatorUserId = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkItemAcceptanceTests", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "WorkItemTestRuns",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<int>(type: "integer", nullable: false),
                    ProjectId = table.Column<Guid>(type: "uuid", nullable: false),
                    WorkItemId = table.Column<Guid>(type: "uuid", nullable: false),
                    AcceptanceTestId = table.Column<Guid>(type: "uuid", nullable: true),
                    TesterDeveloperId = table.Column<Guid>(type: "uuid", nullable: false),
                    TesterProfessionalRole = table.Column<int>(type: "integer", nullable: true),
                    ProgressEntryId = table.Column<Guid>(type: "uuid", nullable: false),
                    Outcome = table.Column<int>(type: "integer", nullable: false),
                    IsSelfVerification = table.Column<bool>(type: "boolean", nullable: false),
                    ActualResult = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    EvidenceUrl = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: true),
                    ExecutedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreationTime = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatorUserId = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkItemTestRuns", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ProjectTasks_TenantId_ProjectId_AffectedWorkItemId",
                table: "ProjectTasks",
                columns: new[] { "TenantId", "ProjectId", "AffectedWorkItemId" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkItemAcceptanceTests_TenantId_ProjectId_WorkItemId",
                table: "WorkItemAcceptanceTests",
                columns: new[] { "TenantId", "ProjectId", "WorkItemId" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkItemTestRuns_ProgressEntryId",
                table: "WorkItemTestRuns",
                column: "ProgressEntryId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkItemTestRuns_TenantId_ProjectId_WorkItemId_ExecutedAtUtc",
                table: "WorkItemTestRuns",
                columns: new[] { "TenantId", "ProjectId", "WorkItemId", "ExecutedAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WorkItemAcceptanceTests");

            migrationBuilder.DropTable(
                name: "WorkItemTestRuns");

            migrationBuilder.DropIndex(
                name: "IX_ProjectTasks_TenantId_ProjectId_AffectedWorkItemId",
                table: "ProjectTasks");

            migrationBuilder.DropColumn(
                name: "ActualResult",
                table: "ProjectTasks");

            migrationBuilder.DropColumn(
                name: "AffectedWorkItemId",
                table: "ProjectTasks");

            migrationBuilder.DropColumn(
                name: "DefectReportedByDeveloperId",
                table: "ProjectTasks");

            migrationBuilder.DropColumn(
                name: "DefectState",
                table: "ProjectTasks");

            migrationBuilder.DropColumn(
                name: "ExpectedResult",
                table: "ProjectTasks");

            migrationBuilder.DropColumn(
                name: "ReproductionSteps",
                table: "ProjectTasks");
        }
    }
}
