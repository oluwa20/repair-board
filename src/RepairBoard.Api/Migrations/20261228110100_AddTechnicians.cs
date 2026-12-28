using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RepairBoard.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddTechnicians : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "TechnicianId",
                table: "jobs",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "technicians",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_technicians", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_jobs_TechnicianId",
                table: "jobs",
                column: "TechnicianId");

            migrationBuilder.AddForeignKey(
                name: "FK_jobs_technicians_TechnicianId",
                table: "jobs",
                column: "TechnicianId",
                principalTable: "technicians",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_jobs_technicians_TechnicianId",
                table: "jobs");

            migrationBuilder.DropTable(
                name: "technicians");

            migrationBuilder.DropIndex(
                name: "IX_jobs_TechnicianId",
                table: "jobs");

            migrationBuilder.DropColumn(
                name: "TechnicianId",
                table: "jobs");
        }
    }
}
