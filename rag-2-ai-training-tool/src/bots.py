import json
import random
from src.handlers import BaseHandler


class PongBot(BaseHandler):
    def send_prediction(self, data: dict) -> None:
        if data['playerId'] == 0:
            if data['state']['ballY'] < data['state']['leftPaddleY'] + 50:
                move = 1
            else:
                move = -1
        else:
            if data['state']['ballY'] < data['state']['rightPaddleY'] + 50:
                move = 1
            else:
                move = -1
        self.write_message(json.dumps({'move': move, 'start': 1}))


CHESS_NOOP = {'move': 0, 'action': 0, 'uci': None, 'restart': 0}
CHESS_PIECE_VALUES = {'p': 1, 'n': 3, 'b': 3, 'r': 5, 'q': 9, 'k': 0}


class ChessRandomBot(BaseHandler):
    """Plays a random legal move; never restarts the game (the agent does)."""

    def choose_move(self, state: dict) -> str:
        return random.choice(state['legalMoves'])

    def send_prediction(self, data: dict) -> None:
        state = data['state']
        color = 'WHITE' if data['playerId'] == 0 else 'BLACK'
        if state['isGameOver'] or state['currentPlayer'] != color or not state['legalMoves']:
            self.write_message(json.dumps(CHESS_NOOP))
            return
        self.write_message(json.dumps({**CHESS_NOOP, 'uci': self.choose_move(state)}))


class ChessGreedyBot(ChessRandomBot):
    """Takes the most valuable piece it can (no lookahead), otherwise plays randomly."""

    def choose_move(self, state: dict) -> str:
        board = state['board']

        def gain(uci: str) -> int:
            target = board[8 - int(uci[3])]['abcdefgh'.index(uci[2])]
            value = CHESS_PIECE_VALUES[target.lower()] if target else 0
            if len(uci) == 5:
                value += CHESS_PIECE_VALUES[uci[4]] - 1
            return value

        scored = [(gain(uci), uci) for uci in state['legalMoves']]
        best = max(score for score, _ in scored)
        return random.choice([uci for score, uci in scored if score == best])
