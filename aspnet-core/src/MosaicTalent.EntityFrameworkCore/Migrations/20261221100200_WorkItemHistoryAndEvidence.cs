using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MosaicTalent.Migrations
{
    /// <inheritdoc />
    public partial class WorkItemHistoryAndEvidence : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "WorkItemVersion",
                table: "ProjectTasks",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "WorkItemId",
                table: "ProjectProgressEntries",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "WorkItemHistories",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<int>(type: "integer", nullable: false),
                    ProjectId = table.Column<Guid>(type: "uuid", nullable: false),
                    WorkItemId = table.Column<Guid>(type: "uuid", nullable: false),
                    ActorDeveloperId = table.Column<Guid>(type: "uuid", nullable: false),
                    Field = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    PreviousValue = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    NewValue = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    OccurredAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreationTime = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatorUserId = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkItemHistories", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ProjectProgressEntries_TenantId_WorkItemId",
                table: "ProjectProgressEntries",
                columns: new[] { "TenantId", "WorkItemId" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkItemHistories_TenantId_WorkItemId_OccurredAtUtc",
                table: "WorkItemHistories",
                columns: new[] { "TenantId", "WorkItemId", "OccurredAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WorkItemHistories");

            migrationBuilder.DropIndex(
                name: "IX_ProjectProgressEntries_TenantId_WorkItemId",
                table: "ProjectProgressEntries");

            migrationBuilder.DropColumn(
                name: "WorkItemVersion",
                table: "ProjectTasks");

            migrationBuilder.DropColumn(
                name: "WorkItemId",
                table: "ProjectProgressEntries");
        }
    }
}
