import {
  BISHOP_DIRECTIONS,
  BOARD_SIZE,
  KING_OFFSETS,
  KNIGHT_OFFSETS,
  ROOK_DIRECTIONS,
} from './chess.constants';
import { ISquare, TColor, TPiece, TPieceSymbol } from './chess.interfaces';
import { isOnBoard, opponentOf, pieceOfColor } from './chess.utils';

function isAttackedByStepper(
  board: TPiece[][],
  target: ISquare,
  offsets: ISquare[],
  attacker: TPieceSymbol
): boolean {
  return offsets.some(
    o => board[target.r + o.r]?.[target.c + o.c] === attacker
  );
}

function isAttackedBySlider(
  board: TPiece[][],
  target: ISquare,
  directions: ISquare[],
  attackers: TPieceSymbol[]
): boolean {
  for (const d of directions) {
    let r = target.r + d.r;
    let c = target.c + d.c;
    while (isOnBoard(r, c) && !board[r][c]) {
      r += d.r;
      c += d.c;
    }
    const piece = isOnBoard(r, c) ? board[r][c] : null;
    if (piece && attackers.includes(piece)) return true;
  }
  return false;
}

export function isSquareAttacked(
  board: TPiece[][],
  target: ISquare,
  by: TColor
): boolean {
  const pawnRowOffset = by === 'WHITE' ? 1 : -1;
  const pawnOffsets = [
    { r: pawnRowOffset, c: -1 },
    { r: pawnRowOffset, c: 1 },
  ];
  const queen = pieceOfColor('q', by);
  return (
    isAttackedByStepper(board, target, pawnOffsets, pieceOfColor('p', by)) ||
    isAttackedByStepper(board, target, KNIGHT_OFFSETS, pieceOfColor('n', by)) ||
    isAttackedByStepper(board, target, KING_OFFSETS, pieceOfColor('k', by)) ||
    isAttackedBySlider(board, target, ROOK_DIRECTIONS, [
      pieceOfColor('r', by),
      queen,
    ]) ||
    isAttackedBySlider(board, target, BISHOP_DIRECTIONS, [
      pieceOfColor('b', by),
      queen,
    ])
  );
}

export function findKing(board: TPiece[][], color: TColor): ISquare | null {
  const king = pieceOfColor('k', color);
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] === king) return { r, c };
    }
  }
  return null;
}

export function isInCheck(board: TPiece[][], color: TColor): boolean {
  const king = findKing(board, color);
  return !!king && isSquareAttacked(board, king, opponentOf(color));
}
