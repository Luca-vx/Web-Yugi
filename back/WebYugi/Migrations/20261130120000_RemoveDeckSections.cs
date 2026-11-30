using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WebYugi.Migrations
{
    public partial class RemoveDeckSections : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Consolidate any legacy Main/Extra/Side entries into one row per card.
            // Prefer retaining the Main row's identity when one exists.
            migrationBuilder.Sql("""
                WITH ranked AS (
                    SELECT "Id", "DeckId", "CardId", "Quantity",
                           ROW_NUMBER() OVER (PARTITION BY "DeckId", "CardId"
                                              ORDER BY CASE WHEN "Section" = 'Main' THEN 0 ELSE 1 END, "Id") AS row_number,
                           SUM("Quantity") OVER (PARTITION BY "DeckId", "CardId") AS total_quantity
                    FROM deck_cards
                )
                UPDATE deck_cards AS target
                SET "Quantity" = ranked.total_quantity
                FROM ranked
                WHERE target."Id" = ranked."Id" AND ranked.row_number = 1;

                WITH ranked AS (
                    SELECT "Id", ROW_NUMBER() OVER (PARTITION BY "DeckId", "CardId"
                                                       ORDER BY CASE WHEN "Section" = 'Main' THEN 0 ELSE 1 END, "Id") AS row_number
                    FROM deck_cards
                )
                DELETE FROM deck_cards AS target
                USING ranked
                WHERE target."Id" = ranked."Id" AND ranked.row_number > 1;
                """);

            migrationBuilder.DropIndex(
                name: "IX_deck_cards_DeckId_CardId_Section",
                table: "deck_cards");

            migrationBuilder.DropColumn(name: "Section", table: "deck_cards");

            migrationBuilder.CreateIndex(
                name: "IX_deck_cards_DeckId_CardId",
                table: "deck_cards",
                columns: new[] { "DeckId", "CardId" },
                unique: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(name: "IX_deck_cards_DeckId_CardId", table: "deck_cards");
            migrationBuilder.AddColumn<string>(
                name: "Section",
                table: "deck_cards",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "Main");
            migrationBuilder.AlterColumn<string>(
                name: "Section",
                table: "deck_cards",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(16)",
                oldMaxLength: 16,
                oldDefaultValue: "Main");
            migrationBuilder.CreateIndex(
                name: "IX_deck_cards_DeckId_CardId_Section",
                table: "deck_cards",
                columns: new[] { "DeckId", "CardId", "Section" },
                unique: true);
        }
    }
}

