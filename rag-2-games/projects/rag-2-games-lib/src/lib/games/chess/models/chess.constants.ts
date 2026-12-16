import { ISquare, TPiece, TPromotionPiece } from './chess.interfaces';

export const BOARD_SIZE = 8;
export const FILES = 'abcdefgh';

export const INITIAL_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const FIFTY_MOVE_RULE_HALFMOVES = 100;
export const THREEFOLD_REPETITION_COUNT = 3;

export const PROMOTION_PIECES: TPromotionPiece[] = ['q', 'r', 'b', 'n'];

export const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export const KNIGHT_OFFSETS: ISquare[] = [
  { r: -2, c: -1 },
  { r: -2, c: 1 },
  { r: -1, c: -2 },
  { r: -1, c: 2 },
  { r: 1, c: -2 },
  { r: 1, c: 2 },
  { r: 2, c: -1 },
  { r: 2, c: 1 },
];

export const KING_OFFSETS: ISquare[] = [
  { r: -1, c: -1 },
  { r: -1, c: 0 },
  { r: -1, c: 1 },
  { r: 0, c: -1 },
  { r: 0, c: 1 },
  { r: 1, c: -1 },
  { r: 1, c: 0 },
  { r: 1, c: 1 },
];

export const ROOK_DIRECTIONS: ISquare[] = [
  { r: -1, c: 0 },
  { r: 1, c: 0 },
  { r: 0, c: -1 },
  { r: 0, c: 1 },
];

export const BISHOP_DIRECTIONS: ISquare[] = [
  { r: -1, c: -1 },
  { r: -1, c: 1 },
  { r: 1, c: -1 },
  { r: 1, c: 1 },
];

export const QUEEN_DIRECTIONS: ISquare[] = [
  ...ROOK_DIRECTIONS,
  ...BISHOP_DIRECTIONS,
];

export const BACK_RANK: TPiece[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

/** text variation selector (U+FE0E) prevents the pawn glyph from rendering as an emoji */
export const PIECE_GLYPHS: Record<string, string> = {
  k: '\u265A\uFE0E',
  q: '\u265B\uFE0E',
  r: '\u265C\uFE0E',
  b: '\u265D\uFE0E',
  n: '\u265E\uFE0E',
  p: '\u265F\uFE0E',
};

export const PIECE_OUTLINE_GLYPHS: Record<string, string> = {
  k: '\u2654\uFE0E',
  q: '\u2655\uFE0E',
  r: '\u2656\uFE0E',
  b: '\u2657\uFE0E',
  n: '\u2658\uFE0E',
  p: '\u2659\uFE0E',
};

export const CHESS_COLORS = {
  background: '#2b2d42',
  frame: '#4a3b2f',
  lightSquare: '#f0d9b5',
  darkSquare: '#b58863',
  notation: '#f0d9b5',
  lastMove: 'rgba(205, 210, 106, 0.55)',
  selected: 'rgba(255, 230, 0, 0.45)',
  legalMove: 'rgba(30, 30, 30, 0.35)',
  check: 'rgba(230, 30, 30, 0.75)',
  cursor: 'rgba(59, 130, 246, 0.95)',
  whitePiece: '#fdfdfd',
  whitePieceOutline: '#1d1d1d',
  blackPiece: '#1d1d1d',
  blackPieceOutline: '#d8d8d8',
  panelText: '#ece8e1',
  panelAccent: '#e8a33d',
  panelMuted: '#9a9cb0',
};
