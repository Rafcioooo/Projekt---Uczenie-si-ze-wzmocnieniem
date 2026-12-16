export type TColor = 'WHITE' | 'BLACK';

export type TPieceSymbol =
  | 'P'
  | 'N'
  | 'B'
  | 'R'
  | 'Q'
  | 'K'
  | 'p'
  | 'n'
  | 'b'
  | 'r'
  | 'q'
  | 'k';

export type TPiece = TPieceSymbol | null;

export type TPromotionPiece = 'q' | 'r' | 'b' | 'n';

export type TEndReason =
  | 'CHECKMATE'
  | 'STALEMATE'
  | 'FIFTY_MOVE_RULE'
  | 'THREEFOLD_REPETITION'
  | 'INSUFFICIENT_MATERIAL';

/** r: 0 = 8th rank (top of the board), c: 0 = file a */
export interface ISquare {
  r: number;
  c: number;
}

export interface ICastlingRights {
  whiteKingSide: boolean;
  whiteQueenSide: boolean;
  blackKingSide: boolean;
  blackQueenSide: boolean;
}

export interface IChessPosition {
  board: TPiece[][];
  currentPlayer: TColor;
  castlingRights: ICastlingRights;
  enPassantSquare: string | null;
  halfmoveClock: number;
  fullmoveNumber: number;
}

export interface IChessMove {
  from: ISquare;
  to: ISquare;
  piece: TPieceSymbol;
  captured: TPiece;
  promotion: TPromotionPiece | null;
  isEnPassant: boolean;
  isCastling: boolean;
}

export interface IPromotionChoice {
  from: string;
  to: string;
  index: number;
}

export interface ICapturedPieces {
  WHITE: TPieceSymbol[];
  BLACK: TPieceSymbol[];
}
