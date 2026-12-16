import { IChessMove } from './chess.interfaces';
import { pieceType, squareToName } from './chess.utils';

function getDisambiguation(move: IChessMove, legalMoves: IChessMove[]): string {
  const rivals = legalMoves.filter(
    m =>
      m.piece === move.piece &&
      m.to.r === move.to.r &&
      m.to.c === move.to.c &&
      (m.from.r !== move.from.r || m.from.c !== move.from.c)
  );
  if (rivals.length === 0) return '';

  const fromName = squareToName(move.from);
  if (rivals.every(m => m.from.c !== move.from.c)) return fromName[0];
  if (rivals.every(m => m.from.r !== move.from.r)) return fromName[1];
  return fromName;
}

/** Standard Algebraic Notation without the check/mate suffix */
export function moveToSan(move: IChessMove, legalMoves: IChessMove[]): string {
  if (move.isCastling) {
    return move.to.c === 6 ? 'O-O' : 'O-O-O';
  }
  const destination = squareToName(move.to);
  const isCapture = !!move.captured;

  if (pieceType(move.piece) === 'p') {
    const prefix = isCapture ? `${squareToName(move.from)[0]}x` : '';
    const promotion = move.promotion ? `=${move.promotion.toUpperCase()}` : '';
    return `${prefix}${destination}${promotion}`;
  }

  return (
    move.piece.toUpperCase() +
    getDisambiguation(move, legalMoves) +
    (isCapture ? 'x' : '') +
    destination
  );
}
