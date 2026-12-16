import { CHESS_COLORS } from './chess.constants';
import { TColor, TPieceSymbol } from './chess.interfaces';
import { Chess } from './chess.class';
import { drawPieceGlyph } from './chess.drawing.helper';

const PANEL_X = 640;
const PANEL_WIDTH = 330;
const MOVE_ROWS = 11;

export class ChessPanelRenderer {
  public render(ctx: CanvasRenderingContext2D, game: Chess): void {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    this.drawHeader(ctx, game);
    this.drawPlayers(ctx, game);
    this.drawMoveHistory(ctx, game.state.moveHistory);
    this.drawControls(ctx);
    ctx.restore();
  }

  //

  private drawHeader(ctx: CanvasRenderingContext2D, game: Chess): void {
    const state = game.state;
    ctx.fillStyle = CHESS_COLORS.panelAccent;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('CHESS', PANEL_X, 64);
    ctx.fillStyle = CHESS_COLORS.panelMuted;
    ctx.font = '16px sans-serif';
    ctx.fillText(
      `Game #${state.gameNumber}  ·  Move ${state.fullmoveNumber}`,
      PANEL_X + 120,
      64
    );

    ctx.font = 'bold 20px sans-serif';
    if (state.isGameOver) {
      ctx.fillStyle = CHESS_COLORS.panelAccent;
      ctx.fillText('Game over', PANEL_X, 100);
      return;
    }
    ctx.fillStyle = CHESS_COLORS.panelText;
    const turn = state.currentPlayer === 'WHITE' ? 'White' : 'Black';
    ctx.fillText(`${turn} to move`, PANEL_X, 100);
    if (state.isCheck) {
      ctx.fillStyle = '#ff5a5a';
      ctx.fillText('CHECK!', PANEL_X + 170, 100);
    }
  }

  private drawPlayers(ctx: CanvasRenderingContext2D, game: Chess): void {
    const state = game.state;
    const advantage = state.materialWhite - state.materialBlack;
    this.drawPlayerRow(ctx, game, 'BLACK', 136, -advantage);
    this.drawPlayerRow(ctx, game, 'WHITE', 186, advantage);
  }

  private drawPlayerRow(
    ctx: CanvasRenderingContext2D,
    game: Chess,
    color: TColor,
    y: number,
    advantage: number
  ): void {
    const player = game.players[color === 'WHITE' ? 0 : 1];
    const isActive =
      !game.state.isGameOver && game.state.currentPlayer === color;
    const icon: TPieceSymbol = color === 'WHITE' ? 'K' : 'k';
    drawPieceGlyph(ctx, icon, PANEL_X + 12, y - 6, 26);

    ctx.fillStyle = isActive
      ? CHESS_COLORS.panelAccent
      : CHESS_COLORS.panelText;
    ctx.font = `${isActive ? 'bold ' : ''}17px sans-serif`;
    ctx.fillText(`${player.name} (${player.playerType})`, PANEL_X + 32, y);
    this.drawCapturedPieces(
      ctx,
      game.state.capturedPieces[color],
      y,
      advantage
    );
  }

  private drawCapturedPieces(
    ctx: CanvasRenderingContext2D,
    pieces: TPieceSymbol[],
    y: number,
    advantage: number
  ): void {
    const captured = [...pieces].sort(
      (a, b) =>
        'qrbnp'.indexOf(a.toLowerCase()) - 'qrbnp'.indexOf(b.toLowerCase())
    );
    captured.forEach((piece, i) => {
      drawPieceGlyph(ctx, piece, PANEL_X + 40 + i * 15, y + 18, 18);
    });
    if (advantage > 0) {
      ctx.fillStyle = CHESS_COLORS.panelMuted;
      ctx.font = '14px sans-serif';
      ctx.fillText(
        `+${advantage}`,
        PANEL_X + 48 + captured.length * 15,
        y + 23
      );
    }
  }

  private drawMoveHistory(
    ctx: CanvasRenderingContext2D,
    history: string[]
  ): void {
    const top = 240;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(PANEL_X - 8, top - 22, PANEL_WIDTH, MOVE_ROWS * 22 + 30);
    ctx.fillStyle = CHESS_COLORS.panelMuted;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('Moves', PANEL_X, top);

    const totalRows = Math.ceil(history.length / 2);
    const firstRow = Math.max(0, totalRows - MOVE_ROWS);
    ctx.font = '15px "Courier New", monospace';
    for (let row = firstRow; row < totalRows; row++) {
      const y = top + 24 + (row - firstRow) * 22;
      ctx.fillStyle = CHESS_COLORS.panelMuted;
      ctx.fillText(`${row + 1}.`, PANEL_X, y);
      ctx.fillStyle = CHESS_COLORS.panelText;
      ctx.fillText(history[row * 2] ?? '', PANEL_X + 50, y);
      ctx.fillText(history[row * 2 + 1] ?? '', PANEL_X + 150, y);
    }
  }

  private drawControls(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = CHESS_COLORS.panelMuted;
    ctx.font = '13px sans-serif';
    ctx.fillText('[W/A/S/D] / [ARROWS] - move cursor', PANEL_X, 538);
    ctx.fillText('[SPACE] / [ENTER] - select / confirm', PANEL_X, 556);
    ctx.fillText('[ESC] - cancel selection', PANEL_X, 574);
  }
}
