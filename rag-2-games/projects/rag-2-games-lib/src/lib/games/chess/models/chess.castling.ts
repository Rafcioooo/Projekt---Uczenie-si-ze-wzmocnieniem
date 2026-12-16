import { isSquareAttacked } from './chess.attacks';
import { IChessMove, IChessPosition } from './chess.interfaces';
import { createMove, opponentOf, pieceOfColor } from './chess.utils';

/** king must not be in check, pass through or land on an attacked square */
export function generateCastlingMoves(position: IChessPosition): IChessMove[] {
  const color = position.currentPlayer;
  const board = position.board;
  const row = color === 'WHITE' ? 7 : 0;
  const king = pieceOfColor('k', color);
  const rook = pieceOfColor('r', color);
  const enemy = opponentOf(color);
  const rights = position.castlingRights;
  const sides = [
    {
      isAllowed:
        color === 'WHITE' ? rights.whiteKingSide : rights.blackKingSide,
      rookCol: 7,
      emptyCols: [5, 6],
      safeCols: [4, 5, 6],
      kingTo: 6,
    },
    {
      isAllowed:
        color === 'WHITE' ? rights.whiteQueenSide : rights.blackQueenSide,
      rookCol: 0,
      emptyCols: [1, 2, 3],
      safeCols: [4, 3, 2],
      kingTo: 2,
    },
  ];
  if (board[row][4] !== king) return [];

  return sides
    .filter(
      side =>
        side.isAllowed &&
        board[row][side.rookCol] === rook &&
        side.emptyCols.every(c => !board[row][c]) &&
        side.safeCols.every(c => !isSquareAttacked(board, { r: row, c }, enemy))
    )
    .map(side => ({
      ...createMove({ r: row, c: 4 }, { r: row, c: side.kingTo }, king, null),
      isCastling: true,
    }));
}
