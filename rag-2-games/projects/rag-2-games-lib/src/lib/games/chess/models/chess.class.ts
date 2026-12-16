/* eslint-disable max-lines */
import { TGameState } from '../../../models/game-state.type';
import { Game } from '../../../models/game.class';
import { IPlayerControlsBinding, Player } from '../../../models/player.class';
import {
  FIFTY_MOVE_RULE_HALFMOVES,
  INITIAL_FEN,
  THREEFOLD_REPETITION_COUNT,
} from './chess.constants';
import {
  ICapturedPieces,
  ICastlingRights,
  IChessMove,
  IChessPosition,
  IPromotionChoice,
  ISquare,
  TColor,
  TEndReason,
  TPiece,
} from './chess.interfaces';
import { moveToSan } from './chess.notation';
import { isInCheck } from './chess.attacks';
import { makeMove } from './chess.executor';
import { generateLegalMoves } from './chess.rules';
import {
  countMaterial,
  createInitialBoard,
  isInsufficientMaterial,
  moveToUci,
  nameToSquare,
  opponentOf,
  pieceColor,
  positionKey,
  positionToFen,
  squareToName,
} from './chess.utils';

export class ChessState implements TGameState, IChessPosition {
  public board: TPiece[][] = createInitialBoard();
  public currentPlayer: TColor = 'WHITE';
  public castlingRights: ICastlingRights = {
    whiteKingSide: true,
    whiteQueenSide: true,
    blackKingSide: true,
    blackQueenSide: true,
  };
  public enPassantSquare: string | null = null;
  public halfmoveClock = 0;
  public fullmoveNumber = 1;
  public fen = INITIAL_FEN;
  public legalMoves: string[] = [];
  public lastMove: string | null = null;
  public moveHistory: string[] = [];
  public capturedPieces: ICapturedPieces = { WHITE: [], BLACK: [] };
  public materialWhite = 39;
  public materialBlack = 39;
  public isCheck = false;
  public isGameOver = false;
  public winner: TColor | null = null;
  public endReason: TEndReason | null = null;
  public gameNumber = 0;
  public cursor: ISquare = { r: 6, c: 4 };
  public selected: string | null = null;
  public possibleMoves: string[] = [];
  public promotionChoice: IPromotionChoice | null = null;
}

export class Chess extends Game {
  public override name = 'chess';
  public override author = 'RAG-2 GEST';
  public override state = new ChessState();
  public isRotationEnabled = false;

  public override outputSpec = `
    output:
      board: (string | null)[8][8]; board[0] is the 8th rank, board[r][0] is the a-file; 'PNBRQK' white, 'pnbrqk' black, null empty;
      currentPlayer: 'WHITE' | 'BLACK';
      fen: string; Forsyth-Edwards Notation of the current position;
      legalMoves: string[]; legal moves of currentPlayer in UCI notation, e.g. 'e2e4', 'e1g1', 'e7e8q'; empty when game is over;
      castlingRights: { whiteKingSide, whiteQueenSide, blackKingSide, blackQueenSide: boolean };
      enPassantSquare: string | null;
      halfmoveClock: int, <0, 100>;
      fullmoveNumber: int, <1, inf>;
      lastMove: string | null; UCI notation;
      moveHistory: string[]; Standard Algebraic Notation;
      capturedPieces: { WHITE: string[], BLACK: string[] }; pieces captured by the given side;
      materialWhite: int, <0, 103>;
      materialBlack: int, <0, 103>;
      isCheck: boolean;
      isGameOver: boolean;
      winner: 'WHITE' | 'BLACK' | null;
      endReason: 'CHECKMATE' | 'STALEMATE' | 'FIFTY_MOVE_RULE' | 'THREEFOLD_REPETITION' | 'INSUFFICIENT_MATERIAL' | null;
      gameNumber: int, <1, inf>;
      cursor: { r: int <0, 7>, c: int <0, 7> };
      selected: string | null;
      possibleMoves: string[];
      promotionChoice: { from: string, to: string, index: int <0, 3> } | null;

    default values:
      fen: '${INITIAL_FEN}';
      currentPlayer: 'WHITE';
      halfmoveClock: 0;
      fullmoveNumber: 1;
      materialWhite: 39;
      materialBlack: 39;
      isCheck: false;
      isGameOver: false;
      winner: null;
      endReason: null;
  `;

  public override players = [
    new Player(
      0,
      true,
      'White',
      { move: 0, action: 0, uci: null, restart: 0 },
      Chess.getKeyboardBindings(),
      Chess.getExpectedDataDescription(),
      Chess.getControlsDescription()
    ),
    new Player(
      1,
      true,
      'Black',
      { move: 0, action: 0, uci: null, restart: 0 },
      Chess.getKeyboardBindings(),
      Chess.getExpectedDataDescription(),
      Chess.getControlsDescription()
    ),
  ];

  private _legalMoves: IChessMove[] = [];
  private _positionCounts = new Map<string, number>();
  private _gameNumber = 0;

  public constructor() {
    super();
    this.refreshPosition();
  }

  public reset(): void {
    this.state = new ChessState();
    this.state.gameNumber = ++this._gameNumber;
    this._positionCounts.clear();
    this.refreshPosition();
  }

  public isBoardFlipped(): boolean {
    return this.isRotationEnabled && this.state.currentPlayer === 'BLACK';
  }

  public getPiece(square: ISquare): TPiece {
    return this.state.board[square.r]?.[square.c] ?? null;
  }

  public getLegalMoves(): IChessMove[] {
    return this._legalMoves;
  }

  public findMoves(from: string, to: string): IChessMove[] {
    return this._legalMoves.filter(
      m => squareToName(m.from) === from && squareToName(m.to) === to
    );
  }

  public selectSquare(name: string): void {
    const square = nameToSquare(name);
    const piece = square ? this.getPiece(square) : null;
    if (!piece || pieceColor(piece) !== this.state.currentPlayer) {
      this.clearSelection();
      return;
    }
    this.state.selected = name;
    this.state.possibleMoves = [
      ...new Set(
        this._legalMoves
          .filter(m => squareToName(m.from) === name)
          .map(m => squareToName(m.to))
      ),
    ];
  }

  public clearSelection(): void {
    this.state.selected = null;
    this.state.possibleMoves = [];
    this.state.promotionChoice = null;
  }

  /** plays a move given in UCI notation; missing promotion piece defaults to queen */
  public tryMoveUci(uci: string): boolean {
    if (this.state.isGameOver || typeof uci !== 'string') return false;
    const normalized = uci.trim().toLowerCase();
    const candidates = this.findMoves(
      normalized.slice(0, 2),
      normalized.slice(2, 4)
    );
    const promotion = normalized[4] ?? 'q';
    const move = candidates.find(
      m => m.promotion === null || m.promotion === promotion
    );
    if (!move) return false;
    this.executeMove(move);
    return true;
  }

  public executeMove(move: IChessMove): void {
    const san = moveToSan(move, this._legalMoves);
    const mover = this.state.currentPlayer;
    makeMove(this.state, move);
    if (move.captured) {
      this.state.capturedPieces[mover].push(move.captured);
    }
    this.state.lastMove = moveToUci(move);
    this.clearSelection();
    this.refreshPosition();

    const suffix =
      this.state.endReason === 'CHECKMATE'
        ? '#'
        : this.state.isCheck
          ? '+'
          : '';
    this.state.moveHistory.push(san + suffix);
  }

  //

  private refreshPosition(): void {
    const state = this.state;
    this._legalMoves = generateLegalMoves(state);
    state.legalMoves = this._legalMoves.map(moveToUci);
    state.fen = positionToFen(state);
    state.isCheck = isInCheck(state.board, state.currentPlayer);
    state.materialWhite = countMaterial(state.board, 'WHITE');
    state.materialBlack = countMaterial(state.board, 'BLACK');

    const key = positionKey(state);
    this._positionCounts.set(key, (this._positionCounts.get(key) ?? 0) + 1);
    this.updateGameOver(this._positionCounts.get(key) ?? 0);
  }

  private updateGameOver(repetitions: number): void {
    const state = this.state;
    if (this._legalMoves.length === 0) {
      this.finishGame(
        state.isCheck ? 'CHECKMATE' : 'STALEMATE',
        state.isCheck ? opponentOf(state.currentPlayer) : null
      );
    } else if (isInsufficientMaterial(state.board)) {
      this.finishGame('INSUFFICIENT_MATERIAL', null);
    } else if (state.halfmoveClock >= FIFTY_MOVE_RULE_HALFMOVES) {
      this.finishGame('FIFTY_MOVE_RULE', null);
    } else if (repetitions >= THREEFOLD_REPETITION_COUNT) {
      this.finishGame('THREEFOLD_REPETITION', null);
    }
  }

  private finishGame(reason: TEndReason, winner: TColor | null): void {
    this.state.isGameOver = true;
    this.state.endReason = reason;
    this.state.winner = winner;
    this.state.legalMoves = [];
    this._legalMoves = [];
  }

  private static getKeyboardBindings(): Record<string, IPlayerControlsBinding> {
    const bindings: Record<string, IPlayerControlsBinding> = {};
    const moveKeys: [string, number][] = [
      ['a', 1],
      ['d', 2],
      ['w', 3],
      ['s', 4],
      ['A', 1],
      ['D', 2],
      ['W', 3],
      ['S', 4],
      ['ArrowLeft', 1],
      ['ArrowRight', 2],
      ['ArrowUp', 3],
      ['ArrowDown', 4],
    ];
    for (const [key, value] of moveKeys) {
      bindings[key] = {
        variableName: 'move',
        pressedValue: value,
        releasedValue: 0,
      };
    }
    bindings[' '] = {
      variableName: 'action',
      pressedValue: 1,
      releasedValue: 0,
    };
    bindings['Enter'] = {
      variableName: 'action',
      pressedValue: 1,
      releasedValue: 0,
    };
    bindings['Escape'] = {
      variableName: 'action',
      pressedValue: 3,
      releasedValue: 0,
    };
    return bindings;
  }

  private static getExpectedDataDescription(): string {
    return (
      '<uci>: string | null, move in UCI notation (e.g. "e2e4", "e7e8q"; promotion piece q/r/b/n, default q), must be one of state.legalMoves; ' +
      '<restart>: value of {0, 1}, 1: start a new game; ' +
      '<move>: value of {0, 1, 2, 3, 4}, cursor 1: left, 2: right, 3: up, 4: down; ' +
      '<action>: value of {0, 1, 3}, 1: select/confirm, 3: cancel'
    );
  }

  private static getControlsDescription(): Record<string, string> {
    return {
      cursor: '[W/A/S/D] or [ARROWS]',
      select: '[SPACE] or [ENTER]',
      cancel: '[ESC]',
    };
  }
}
