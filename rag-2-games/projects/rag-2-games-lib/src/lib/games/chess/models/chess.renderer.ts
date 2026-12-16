/* eslint-disable max-lines */
import {
  BOARD_SIZE,
  CHESS_COLORS,
  FILES,
  PROMOTION_PIECES,
} from './chess.constants';
import { ISquare, TColor } from './chess.interfaces';
import { findKing } from './chess.attacks';
import { nameToSquare, pieceOfColor } from './chess.utils';
import { Chess } from './chess.class';
import { ChessPanelRenderer } from './chess.panel.renderer';
import { drawPieceGlyph } from './chess.drawing.helper';

const SQUARE_SIZE = 64;
const BOARD_X = 56;
const BOARD_Y = 44;
const BOARD_PIXELS = SQUARE_SIZE * BOARD_SIZE;
const FRAME = 26;

export class ChessRenderer {
  private _panel = new ChessPanelRenderer();

  public render(ctx: CanvasRenderingContext2D, game: Chess): void {
    const { width, height } = ctx.canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = CHESS_COLORS.background;
    ctx.fillRect(0, 0, width, height);

    const isFlipped = game.isBoardFlipped();
    this.drawFrame(ctx, isFlipped);
    this.drawSquares(ctx);
    this.drawHighlights(ctx, game, isFlipped);
    this.drawPieces(ctx, game, isFlipped);
    this.drawMoveHints(ctx, game, isFlipped);
    this.drawCursor(ctx, game, isFlipped);
    this.drawPromotionPicker(ctx, game, isFlipped);
    this.drawGameOver(ctx, game);
    this._panel.render(ctx, game);
  }

  //

  private toView(
    square: ISquare,
    isFlipped: boolean
  ): { x: number; y: number } {
    const r = isFlipped ? BOARD_SIZE - 1 - square.r : square.r;
    const c = isFlipped ? BOARD_SIZE - 1 - square.c : square.c;
    return { x: BOARD_X + c * SQUARE_SIZE, y: BOARD_Y + r * SQUARE_SIZE };
  }

  private fillSquare(
    ctx: CanvasRenderingContext2D,
    square: ISquare | null,
    isFlipped: boolean,
    color: string
  ): void {
    if (!square) return;
    const { x, y } = this.toView(square, isFlipped);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, SQUARE_SIZE, SQUARE_SIZE);
  }

  private drawFrame(ctx: CanvasRenderingContext2D, isFlipped: boolean): void {
    ctx.fillStyle = CHESS_COLORS.frame;
    ctx.fillRect(
      BOARD_X - FRAME,
      BOARD_Y - FRAME,
      BOARD_PIXELS + FRAME * 2,
      BOARD_PIXELS + FRAME * 2
    );
    ctx.fillStyle = CHESS_COLORS.notation;
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < BOARD_SIZE; i++) {
      const file = FILES[isFlipped ? BOARD_SIZE - 1 - i : i];
      const rank = (isFlipped ? i + 1 : BOARD_SIZE - i).toString();
      const offset = i * SQUARE_SIZE + SQUARE_SIZE / 2;
      ctx.fillText(file, BOARD_X + offset, BOARD_Y + BOARD_PIXELS + FRAME / 2);
      ctx.fillText(file, BOARD_X + offset, BOARD_Y - FRAME / 2);
      ctx.fillText(rank, BOARD_X - FRAME / 2, BOARD_Y + offset);
      ctx.fillText(rank, BOARD_X + BOARD_PIXELS + FRAME / 2, BOARD_Y + offset);
    }
  }

  private drawSquares(ctx: CanvasRenderingContext2D): void {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        ctx.fillStyle =
          (r + c) % 2 === 0
            ? CHESS_COLORS.lightSquare
            : CHESS_COLORS.darkSquare;
        ctx.fillRect(
          BOARD_X + c * SQUARE_SIZE,
          BOARD_Y + r * SQUARE_SIZE,
          SQUARE_SIZE,
          SQUARE_SIZE
        );
      }
    }
  }

  private drawHighlights(
    ctx: CanvasRenderingContext2D,
    game: Chess,
    isFlipped: boolean
  ): void {
    const state = game.state;
    if (state.lastMove) {
      const color = CHESS_COLORS.lastMove;
      this.fillSquare(
        ctx,
        nameToSquare(state.lastMove.slice(0, 2)),
        isFlipped,
        color
      );
      this.fillSquare(
        ctx,
        nameToSquare(state.lastMove.slice(2, 4)),
        isFlipped,
        color
      );
    }
    if (state.selected) {
      this.fillSquare(
        ctx,
        nameToSquare(state.selected),
        isFlipped,
        CHESS_COLORS.selected
      );
    }
    if (state.isCheck) {
      const king = findKing(state.board, state.currentPlayer);
      if (!king) return;
      const { x, y } = this.toView(king, isFlipped);
      const half = SQUARE_SIZE / 2;
      const gradient = ctx.createRadialGradient(
        x + half,
        y + half,
        4,
        x + half,
        y + half,
        half
      );
      gradient.addColorStop(0, CHESS_COLORS.check);
      gradient.addColorStop(1, 'rgba(230, 30, 30, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, SQUARE_SIZE, SQUARE_SIZE);
    }
  }

  private drawPieces(
    ctx: CanvasRenderingContext2D,
    game: Chess,
    isFlipped: boolean
  ): void {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const piece = game.state.board[r][c];
        if (!piece) continue;
        const { x, y } = this.toView({ r, c }, isFlipped);
        const half = SQUARE_SIZE / 2;
        drawPieceGlyph(ctx, piece, x + half, y + half, SQUARE_SIZE * 0.78);
      }
    }
  }

  private drawMoveHints(
    ctx: CanvasRenderingContext2D,
    game: Chess,
    isFlipped: boolean
  ): void {
    ctx.save();
    for (const name of game.state.possibleMoves) {
      const square = nameToSquare(name);
      if (!square) continue;
      const { x, y } = this.toView(square, isFlipped);
      const half = SQUARE_SIZE / 2;
      ctx.beginPath();
      if (game.getPiece(square)) {
        ctx.strokeStyle = CHESS_COLORS.legalMove;
        ctx.lineWidth = 5;
        ctx.arc(x + half, y + half, half - 4, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = CHESS_COLORS.legalMove;
        ctx.arc(x + half, y + half, SQUARE_SIZE * 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawCursor(
    ctx: CanvasRenderingContext2D,
    game: Chess,
    isFlipped: boolean
  ): void {
    if (game.state.isGameOver) return;
    const { x, y } = this.toView(game.state.cursor, isFlipped);
    ctx.strokeStyle = CHESS_COLORS.cursor;
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 2, y + 2, SQUARE_SIZE - 4, SQUARE_SIZE - 4);
  }

  private drawPromotionPicker(
    ctx: CanvasRenderingContext2D,
    game: Chess,
    isFlipped: boolean
  ): void {
    const choice = game.state.promotionChoice;
    const target = choice ? nameToSquare(choice.to) : null;
    if (!choice || !target) return;
    const color: TColor = game.state.currentPlayer;
    const width = SQUARE_SIZE * PROMOTION_PIECES.length;
    const view = this.toView(target, isFlipped);
    const x = Math.min(
      Math.max(view.x - SQUARE_SIZE * 1.5, BOARD_X),
      BOARD_X + BOARD_PIXELS - width
    );
    const y =
      view.y < BOARD_Y + SQUARE_SIZE
        ? view.y + SQUARE_SIZE
        : view.y - SQUARE_SIZE;

    ctx.fillStyle = 'rgba(20, 20, 30, 0.92)';
    ctx.fillRect(x - 4, y - 4, width + 8, SQUARE_SIZE + 8);
    PROMOTION_PIECES.forEach((type, i) => {
      const cellX = x + i * SQUARE_SIZE;
      ctx.fillStyle = i === choice.index ? CHESS_COLORS.panelAccent : '#55576e';
      ctx.fillRect(cellX + 2, y + 2, SQUARE_SIZE - 4, SQUARE_SIZE - 4);
      const piece = pieceOfColor(type, color);
      drawPieceGlyph(
        ctx,
        piece,
        cellX + SQUARE_SIZE / 2,
        y + SQUARE_SIZE / 2,
        SQUARE_SIZE * 0.7
      );
    });
  }

  private drawGameOver(ctx: CanvasRenderingContext2D, game: Chess): void {
    const state = game.state;
    if (!state.isGameOver) return;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(BOARD_X, BOARD_Y, BOARD_PIXELS, BOARD_PIXELS);
    const cx = BOARD_X + BOARD_PIXELS / 2;
    const cy = BOARD_Y + BOARD_PIXELS / 2;
    const title = state.winner
      ? `${state.winner === 'WHITE' ? 'White' : 'Black'} wins!`
      : 'Draw';
    const reason = (state.endReason ?? '').toLowerCase().replace(/_/g, ' ');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(title, cx, cy - 40);
    ctx.font = '24px sans-serif';
    ctx.fillStyle = CHESS_COLORS.panelAccent;
    ctx.fillText(reason, cx, cy + 4);
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px sans-serif';
    ctx.fillText('Press any key to restart', cx, cy + 48);
  }
}
