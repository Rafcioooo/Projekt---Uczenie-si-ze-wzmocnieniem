import {
  BISHOP_DIRECTIONS,
  BOARD_SIZE,
  KING_OFFSETS,
  KNIGHT_OFFSETS,
  PROMOTION_PIECES,
  QUEEN_DIRECTIONS,
  ROOK_DIRECTIONS,
} from './chess.constants';
import { isInCheck } from './chess.attacks';
import { generateCastlingMoves } from './chess.castling';
import { applyMoveToBoard } from './chess.executor';
import {
  IChessMove,
  IChessPosition,
  ISquare,
  TPiece,
  TPieceSymbol,
} from './chess.interfaces';
import {
  createMove,
  isOnBoard,
  pieceColor,
  pieceType,
  squareToName,
} from './chess.utils';

function addPawnMove(moves: IChessMove[], move: IChessMove): void {
  if (move.to.r !== 0 && move.to.r !== BOARD_SIZE - 1) {
    moves.push(move);
    return;
  }
  for (const promotion of PROMOTION_PIECES) {
    moves.push({ ...move, promotion });
  }
}

function generatePawnPushes(
  board: TPiece[][],
  from: ISquare,
  piece: TPieceSymbol,
  dir: number
): IChessMove[] {
  const moves: IChessMove[] = [];
  const one = { r: from.r + dir, c: from.c };
  if (!isOnBoard(one.r, one.c) || board[one.r][one.c]) return moves;

  addPawnMove(moves, createMove(from, one, piece, null));
  const startRow = dir === -1 ? 6 : 1;
  const two = { r: from.r + 2 * dir, c: from.c };
  if (from.r === startRow && !board[two.r][two.c]) {
    moves.push(createMove(from, two, piece, null));
  }
  return moves;
}

function generatePawnMoves(
  position: IChessPosition,
  from: ISquare,
  piece: TPieceSymbol
): IChessMove[] {
  const board = position.board;
  const color = position.currentPlayer;
  const dir = color === 'WHITE' ? -1 : 1;
  const moves = generatePawnPushes(board, from, piece, dir);

  for (const dc of [-1, 1]) {
    const to = { r: from.r + dir, c: from.c + dc };
    if (!isOnBoard(to.r, to.c)) continue;
    const target = board[to.r][to.c];
    if (target && pieceColor(target) !== color) {
      addPawnMove(moves, createMove(from, to, piece, target));
    } else if (!target && position.enPassantSquare === squareToName(to)) {
      const captured = board[from.r][to.c];
      moves.push({
        ...createMove(from, to, piece, captured),
        isEnPassant: true,
      });
    }
  }
  return moves;
}

function generateStepperMoves(
  board: TPiece[][],
  from: ISquare,
  piece: TPieceSymbol,
  offsets: ISquare[]
): IChessMove[] {
  const color = pieceColor(piece);
  const moves: IChessMove[] = [];
  for (const o of offsets) {
    const to = { r: from.r + o.r, c: from.c + o.c };
    if (!isOnBoard(to.r, to.c)) continue;
    const target = board[to.r][to.c];
    if (!target || pieceColor(target) !== color) {
      moves.push(createMove(from, to, piece, target));
    }
  }
  return moves;
}

function generateSliderMoves(
  board: TPiece[][],
  from: ISquare,
  piece: TPieceSymbol,
  directions: ISquare[]
): IChessMove[] {
  const color = pieceColor(piece);
  const moves: IChessMove[] = [];
  for (const d of directions) {
    let to = { r: from.r + d.r, c: from.c + d.c };
    while (isOnBoard(to.r, to.c)) {
      const target = board[to.r][to.c];
      if (target && pieceColor(target) === color) break;
      moves.push(createMove(from, to, piece, target));
      if (target) break;
      to = { r: to.r + d.r, c: to.c + d.c };
    }
  }
  return moves;
}

function generatePieceMoves(
  position: IChessPosition,
  from: ISquare,
  piece: TPieceSymbol
): IChessMove[] {
  const board = position.board;
  switch (pieceType(piece)) {
    case 'p':
      return generatePawnMoves(position, from, piece);
    case 'n':
      return generateStepperMoves(board, from, piece, KNIGHT_OFFSETS);
    case 'k':
      return generateStepperMoves(board, from, piece, KING_OFFSETS);
    case 'b':
      return generateSliderMoves(board, from, piece, BISHOP_DIRECTIONS);
    case 'r':
      return generateSliderMoves(board, from, piece, ROOK_DIRECTIONS);
    default:
      return generateSliderMoves(board, from, piece, QUEEN_DIRECTIONS);
  }
}

export function generateLegalMoves(position: IChessPosition): IChessMove[] {
  const color = position.currentPlayer;
  const pseudoMoves: IChessMove[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const piece = position.board[r][c];
      if (piece && pieceColor(piece) === color) {
        pseudoMoves.push(...generatePieceMoves(position, { r, c }, piece));
      }
    }
  }
  const legalMoves = pseudoMoves.filter(
    move => !isInCheck(applyMoveToBoard(position.board, move), color)
  );
  return [...legalMoves, ...generateCastlingMoves(position)];
}
