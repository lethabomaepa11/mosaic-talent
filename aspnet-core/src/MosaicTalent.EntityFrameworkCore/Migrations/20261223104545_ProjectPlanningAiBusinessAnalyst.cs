using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MosaicTalent.Migrations
{
    /// <inheritdoc />
    public partial class ProjectPlanningAiBusinessAnalyst : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "SourceAiMessageId",
                table: "ProjectPlanningRevisions",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ProjectPlanningAiMessages",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<int>(type: "integer", nullable: false),
                    ProjectId = table.Column<Guid>(type: "uuid", nullable: false),
                    DeveloperId = table.Column<Guid>(type: "uuid", nullable: false),
                    Question = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    Reply = table.Column<string>(type: "character varying(3000)", maxLength: 3000, nullable: true),
                    ProposedRequirements = table.Column<string>(type: "character varying(3000)", maxLength: 3000, nullable: true),
                    ProposedAcceptanceTests = table.Column<string>(type: "character varying(3000)", maxLength: 3000, nullable: true),
                    Provider = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: true),
                    Failed = table.Column<bool>(type: "boolean", nullable: false),
                    CreationTime = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatorUserId = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProjectPlanningAiMessages", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ProjectPlanningAiMessages_TenantId_ProjectId_DeveloperId_Cr~",
                table: "ProjectPlanningAiMessages",
                columns: new[] { "TenantId", "ProjectId", "DeveloperId", "CreationTime" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ProjectPlanningAiMessages");

            migrationBuilder.DropColumn(
                name: "SourceAiMessageId",
                table: "ProjectPlanningRevisions");
        }
    }
}
