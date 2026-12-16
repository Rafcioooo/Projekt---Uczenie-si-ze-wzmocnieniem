import { BACK_RANK, BOARD_SIZE, FILES, PIECE_VALUES } from './chess.constants';
import {
  IChessMove,
  IChessPosition,
  ISquare,
  TColor,
  TPiece,
  TPieceSymbol,
} from './chess.interfaces';

export function isOnBoard(r: number, c: number): boolean {
  return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;
}

export function squareToName(square: ISquare): string {
  return `${FILES[square.c]}${BOARD_SIZE - square.r}`;
}

export function nameToSquare(name: string): ISquare | null {
  if (!/^[a-h][1-8]$/.test(name)) return null;
  return { r: BOARD_SIZE - Number(name[1]), c: FILES.indexOf(name[0]) };
}

export function pieceColor(piece: TPiece): TColor | null {
  if (!piece) return null;
  return piece === piece.toUpperCase() ? 'WHITE' : 'BLACK';
}

export function pieceType(piece: TPieceSymbol): string {
  return piece.toLowerCase();
}

export function pieceOfColor(type: string, color: TColor): TPieceSymbol {
  return (
    color === 'WHITE' ? type.toUpperCase() : type.toLowerCase()
  ) as TPieceSymbol;
}

export function opponentOf(color: TColor): TColor {
  return color === 'WHITE' ? 'BLACK' : 'WHITE';
}

export function createInitialBoard(): TPiece[][] {
  const board: TPiece[][] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    board.push(new Array<TPiece>(BOARD_SIZE).fill(null));
  }
  for (let c = 0; c < BOARD_SIZE; c++) {
    board[0][c] = BACK_RANK[c];
    board[1][c] = 'p';
    board[6][c] = 'P';
    board[7][c] = (BACK_RANK[c] as string).toUpperCase() as TPieceSymbol;
  }
  return board;
}

export function createMove(
  from: ISquare,
  to: ISquare,
  piece: TPieceSymbol,
  captured: TPiece
): IChessMove {
  return {
    from,
    to,
    piece,
    captured,
    promotion: null,
    isEnPassant: false,
    isCastling: false,
  };
}

export function cloneBoard(board: TPiece[][]): TPiece[][] {
  return board.map(row => [...row]);
}

export function moveToUci(move: IChessMove): string {
  return `${squareToName(move.from)}${squareToName(move.to)}${move.promotion ?? ''}`;
}

export function boardToFen(board: TPiece[][]): string {
  return board
    .map(row => {
      let line = '';
      let empty = 0;
      for (const piece of row) {
        if (!piece) {
          empty++;
          continue;
        }
        line += (empty > 0 ? empty.toString() : '') + piece;
        empty = 0;
      }
      return line + (empty > 0 ? empty.toString() : '');
    })
    .join('/');
}

export function castlingToFen(position: IChessPosition): string {
  const rights = position.castlingRights;
  const fen =
    (rights.whiteKingSide ? 'K' : '') +
    (rights.whiteQueenSide ? 'Q' : '') +
    (rights.blackKingSide ? 'k' : '') +
    (rights.blackQueenSide ? 'q' : '');
  return fen || '-';
}

/** position identity used for threefold repetition (FEN without move clocks) */
export function positionKey(position: IChessPosition): string {
  return [
    boardToFen(position.board),
    position.currentPlayer === 'WHITE' ? 'w' : 'b',
    castlingToFen(position),
    position.enPassantSquare ?? '-',
  ].join(' ');
}

export function positionToFen(position: IChessPosition): string {
  return `${positionKey(position)} ${position.halfmoveClock} ${position.fullmoveNumber}`;
}

export function countMaterial(board: TPiece[][], color: TColor): number {
  let sum = 0;
  for (const row of board) {
    for (const piece of row) {
      if (piece && pieceColor(piece) === color) {
        sum += PIECE_VALUES[pieceType(piece)];
      }
    }
  }
  return sum;
}

function collectNonKingPieces(
  board: TPiece[][]
): { type: string; squareColor: number }[] {
  const pieces: { type: string; squareColor: number }[] = [];
  board.forEach((row, r) =>
    row.forEach((piece, c) => {
      if (piece && pieceType(piece) !== 'k') {
        pieces.push({ type: pieceType(piece), squareColor: (r + c) % 2 });
      }
    })
  );
  return pieces;
}

/** K vs K, K+minor vs K, or only bishops standing on one square color */
export function isInsufficientMaterial(board: TPiece[][]): boolean {
  const pieces = collectNonKingPieces(board);
  if (pieces.some(p => p.type !== 'b' && p.type !== 'n')) return false;
  if (pieces.length <= 1) return true;
  return pieces.every(
    p => p.type === 'b' && p.squareColor === pieces[0].squareColor
  );
}
