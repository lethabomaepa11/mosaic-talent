using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MosaicTalent.Migrations
{
    /// <inheritdoc />
    public partial class ProjectPlanningAndClarifications : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ProjectPlanningQuestions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<int>(type: "integer", nullable: false),
                    ProjectId = table.Column<Guid>(type: "uuid", nullable: false),
                    AskedByDeveloperId = table.Column<Guid>(type: "uuid", nullable: false),
                    Question = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    Answer = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    AnsweredByDeveloperId = table.Column<Guid>(type: "uuid", nullable: true),
                    AnsweredAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    Version = table.Column<Guid>(type: "uuid", nullable: false),
                    CreationTime = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatorUserId = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProjectPlanningQuestions", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ProjectPlanningRevisions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<int>(type: "integer", nullable: false),
                    ProjectId = table.Column<Guid>(type: "uuid", nullable: false),
                    PlanId = table.Column<Guid>(type: "uuid", nullable: false),
                    RevisionNumber = table.Column<int>(type: "integer", nullable: false),
                    PreviousRevisionId = table.Column<Guid>(type: "uuid", nullable: true),
                    AuthorDeveloperId = table.Column<Guid>(type: "uuid", nullable: false),
                    ProgressEntryId = table.Column<Guid>(type: "uuid", nullable: false),
                    Title = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: false),
                    Requirements = table.Column<string>(type: "character varying(3000)", maxLength: 3000, nullable: false),
                    Assumptions = table.Column<string>(type: "character varying(3000)", maxLength: 3000, nullable: true),
                    DomainModel = table.Column<string>(type: "character varying(3000)", maxLength: 3000, nullable: true),
                    ArchitectureDecisions = table.Column<string>(type: "character varying(3000)", maxLength: 3000, nullable: true),
                    AcceptanceTests = table.Column<string>(type: "character varying(3000)", maxLength: 3000, nullable: false),
                    ArtifactUrl = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: true),
                    SelfReview = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    CreationTime = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatorUserId = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProjectPlanningRevisions", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ProjectPlanningQuestions_TenantId_ProjectId_CreationTime",
                table: "ProjectPlanningQuestions",
                columns: new[] { "TenantId", "ProjectId", "CreationTime" });

            migrationBuilder.CreateIndex(
                name: "IX_ProjectPlanningRevisions_ProgressEntryId",
                table: "ProjectPlanningRevisions",
                column: "ProgressEntryId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ProjectPlanningRevisions_TenantId_ProjectId_PlanId_Revision~",
                table: "ProjectPlanningRevisions",
                columns: new[] { "TenantId", "ProjectId", "PlanId", "RevisionNumber" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ProjectPlanningQuestions");

            migrationBuilder.DropTable(
                name: "ProjectPlanningRevisions");
        }
    }
}
