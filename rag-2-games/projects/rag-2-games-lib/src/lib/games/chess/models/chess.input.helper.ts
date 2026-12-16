import { TExchangeData } from '../../../models/exchange-data.type';
import { BOARD_SIZE, PROMOTION_PIECES } from './chess.constants';
import { squareToName } from './chess.utils';
import { Chess } from './chess.class';

const CURSOR_STEPS: Record<number, { r: number; c: number }> = {
  1: { r: 0, c: -1 },
  2: { r: 0, c: 1 },
  3: { r: -1, c: 0 },
  4: { r: 1, c: 0 },
};

const RESTART_INPUT_DELAY_MS = 800;

export class ChessInputHelper {
  private _gameOverSince: number | null = null;

  /** returns true when the game should be restarted */
  public handleInput(game: Chess): boolean {
    if (this.consumeRestartRequest(game)) return true;

    const input = this.getCurrentTurnInput(game);
    const move = this.consumeNumber(input, 'move');
    const action = this.consumeNumber(input, 'action');
    const uci = input['uci'];
    input['uci'] = null;
    this.clearIdlePlayersInput(game);

    if (game.state.isGameOver) {
      return this.handleGameOverInput(move !== 0 || action !== 0);
    }
    this._gameOverSince = null;

    if (typeof uci === 'string' && uci.length >= 4) {
      game.tryMoveUci(uci);
    } else if (game.state.promotionChoice) {
      this.handlePromotionInput(game, move, action);
    } else {
      this.handleBoardInput(game, move, action);
    }
    return false;
  }

  public clearAllInput(game: Chess): void {
    for (const player of game.players) {
      player.inputData['move'] = 0;
      player.inputData['action'] = 0;
      player.inputData['uci'] = null;
      player.inputData['restart'] = 0;
    }
    this._gameOverSince = null;
  }

  //

  /** a fresh game is never restarted, so duplicated socket requests are harmless */
  private consumeRestartRequest(game: Chess): boolean {
    let isRequested = false;
    for (const player of game.players) {
      if (player.isActive && player.inputData['restart'] === 1) {
        player.inputData['restart'] = 0;
        isRequested = true;
      }
    }
    const isFreshGame =
      game.state.moveHistory.length === 0 && !game.state.isGameOver;
    return isRequested && !isFreshGame;
  }

  private getCurrentTurnInput(game: Chess): TExchangeData {
    const index = game.state.currentPlayer === 'WHITE' ? 0 : 1;
    return game.players[index]?.inputData ?? {};
  }

  private clearIdlePlayersInput(game: Chess): void {
    const currentIndex = game.state.currentPlayer === 'WHITE' ? 0 : 1;
    game.players.forEach((player, index) => {
      if (index === currentIndex) return;
      player.inputData['move'] = 0;
      player.inputData['action'] = 0;
      player.inputData['uci'] = null;
    });
  }

  private consumeNumber(input: TExchangeData, key: string): number {
    const value = Number(input[key]) || 0;
    if (value !== 0) input[key] = 0;
    return value;
  }

  private handleGameOverInput(hasInput: boolean): boolean {
    const now = performance.now();
    if (this._gameOverSince === null) {
      this._gameOverSince = now;
      return false;
    }
    return hasInput && now - this._gameOverSince > RESTART_INPUT_DELAY_MS;
  }

  private handleBoardInput(game: Chess, move: number, action: number): void {
    if (move !== 0) {
      this.moveCursor(game, move);
    }
    if (action === 1) {
      this.selectOrConfirm(game);
    } else if (action === 3) {
      game.clearSelection();
    }
  }

  private moveCursor(game: Chess, move: number): void {
    const step = CURSOR_STEPS[move];
    if (!step) return;
    const sign = game.isBoardFlipped() ? -1 : 1;
    const cursor = game.state.cursor;
    const r = cursor.r + step.r * sign;
    const c = cursor.c + step.c * sign;
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return;
    game.state.cursor = { r, c };
  }

  private selectOrConfirm(game: Chess): void {
    const state = game.state;
    const target = squareToName(state.cursor);

    if (state.selected && state.possibleMoves.includes(target)) {
      const moves = game.findMoves(state.selected, target);
      if (moves.length > 1) {
        state.promotionChoice = { from: state.selected, to: target, index: 0 };
      } else if (moves.length === 1) {
        game.executeMove(moves[0]);
      }
      return;
    }
    if (state.selected === target) {
      game.clearSelection();
      return;
    }
    game.selectSquare(target);
  }

  private handlePromotionInput(
    game: Chess,
    move: number,
    action: number
  ): void {
    const choice = game.state.promotionChoice;
    if (!choice) return;
    const count = PROMOTION_PIECES.length;
    if (move === 1 || move === 3) {
      choice.index = (choice.index + count - 1) % count;
    } else if (move === 2 || move === 4) {
      choice.index = (choice.index + 1) % count;
    }
    if (action === 1) {
      game.tryMoveUci(choice.from + choice.to + PROMOTION_PIECES[choice.index]);
    } else if (action === 3) {
      game.state.promotionChoice = null;
    }
  }
}
