import {
  CHESS_COLORS,
  PIECE_GLYPHS,
  PIECE_OUTLINE_GLYPHS,
} from './chess.constants';
import { TPieceSymbol } from './chess.interfaces';
import { pieceColor } from './chess.utils';

const PIECE_FONT =
  '"Segoe UI Symbol", "DejaVu Sans", "Noto Sans Symbols2", serif';

/** solid glyph gives the body, outline glyph on top gives contour and details */
export function drawPieceGlyph(
  ctx: CanvasRenderingContext2D,
  piece: TPieceSymbol,
  cx: number,
  cy: number,
  size: number
): void {
  const isWhite = pieceColor(piece) === 'WHITE';
  const type = piece.toLowerCase();
  const y = cy + size * 0.05;
  ctx.save();
  ctx.font = `${size}px ${PIECE_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.shadowColor = isWhite
    ? 'rgba(0, 0, 0, 0.55)'
    : CHESS_COLORS.blackPieceOutline;
  ctx.shadowBlur = Math.max(2, size / 16);
  ctx.fillStyle = isWhite ? CHESS_COLORS.whitePiece : CHESS_COLORS.blackPiece;
  ctx.fillText(PIECE_GLYPHS[type], cx, y);

  ctx.shadowColor = 'transparent';
  ctx.fillStyle = isWhite
    ? CHESS_COLORS.whitePieceOutline
    : CHESS_COLORS.blackPiece;
  ctx.fillText(PIECE_OUTLINE_GLYPHS[type], cx, y);
  ctx.restore();
}
