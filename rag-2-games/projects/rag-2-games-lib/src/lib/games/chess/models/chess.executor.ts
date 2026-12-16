import { IChessMove, IChessPosition, TColor, TPiece } from './chess.interfaces';
import {
  cloneBoard,
  opponentOf,
  pieceColor,
  pieceOfColor,
  pieceType,
  squareToName,
} from './chess.utils';

export function applyMoveToBoard(
  board: TPiece[][],
  move: IChessMove
): TPiece[][] {
  const next = cloneBoard(board);
  const color = pieceColor(move.piece) as TColor;
  next[move.from.r][move.from.c] = null;
  next[move.to.r][move.to.c] = move.promotion
    ? pieceOfColor(move.promotion, color)
    : move.piece;
  if (move.isEnPassant) {
    next[move.from.r][move.to.c] = null;
  }
  if (move.isCastling) {
    const isKingSide = move.to.c === 6;
    const rookFrom = isKingSide ? 7 : 0;
    const rookTo = isKingSide ? 5 : 3;
    next[move.from.r][rookTo] = next[move.from.r][rookFrom];
    next[move.from.r][rookFrom] = null;
  }
  return next;
}

function updateCastlingRights(
  position: IChessPosition,
  move: IChessMove
): void {
  const rights = position.castlingRights;
  if (move.piece === 'K') {
    rights.whiteKingSide = false;
    rights.whiteQueenSide = false;
  }
  if (move.piece === 'k') {
    rights.blackKingSide = false;
    rights.blackQueenSide = false;
  }
  const touched = [squareToName(move.from), squareToName(move.to)];
  if (touched.includes('h1')) rights.whiteKingSide = false;
  if (touched.includes('a1')) rights.whiteQueenSide = false;
  if (touched.includes('h8')) rights.blackKingSide = false;
  if (touched.includes('a8')) rights.blackQueenSide = false;
}

/** mutates the position by playing a legal move */
export function makeMove(position: IChessPosition, move: IChessMove): void {
  const isPawnMove = pieceType(move.piece) === 'p';
  position.board = applyMoveToBoard(position.board, move);
  updateCastlingRights(position, move);

  const isDoubleStep = isPawnMove && Math.abs(move.to.r - move.from.r) === 2;
  position.enPassantSquare = isDoubleStep
    ? squareToName({ r: (move.from.r + move.to.r) / 2, c: move.from.c })
    : null;

  position.halfmoveClock =
    isPawnMove || move.captured ? 0 : position.halfmoveClock + 1;
  if (position.currentPlayer === 'BLACK') {
    position.fullmoveNumber++;
  }
  position.currentPlayer = opponentOf(position.currentPlayer);
}
