using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RepairBoard.Api.Migrations
{
    /// <inheritdoc />
    public partial class FinishJobs : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "FinishedAt",
                table: "jobs",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<uint>(
                name: "xmin",
                table: "jobs",
                type: "xid",
                rowVersion: true,
                nullable: false,
                defaultValue: 0u);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FinishedAt",
                table: "jobs");

            migrationBuilder.DropColumn(
                name: "xmin",
                table: "jobs");
        }
    }
}
