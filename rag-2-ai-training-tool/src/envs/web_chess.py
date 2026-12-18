import json
import random
import numpy as np

from tornado.ioloop import IOLoop

from src.envs.web_env import WebsocketEnv
from gym.spaces import Box, Discrete
from typing import Dict, List, Optional, Tuple

FILES = 'abcdefgh'
PIECES = 'PNBRQK'
BOARD_SQUARES = 64
PLANES = 12
OBS_SIZE = PLANES * BOARD_SQUARES + 2 * BOARD_SQUARES + 4 + 8 + 2

MATERIAL_REWARD = 0.1
ILLEGAL_MOVE_PENALTY = 0.05
WIN_REWARD = 5.0
MAX_AGENT_MOVES = 300
DECISION_TIMEOUT = 1.0

NOOP_ACTION = {'move': 0, 'action': 0, 'uci': None, 'restart': 0}


def square_index(name: str, flip: bool) -> int:
    index = (int(name[1]) - 1) * 8 + FILES.index(name[0])
    return index ^ 56 if flip else index


def index_to_square(index: int, flip: bool) -> str:
    if flip:
        index ^= 56
    return f'{FILES[index % 8]}{index // 8 + 1}'


def encode_state(state: dict, color: str) -> np.ndarray:
    """Board seen from the agent's side: own pieces in planes 0-5, ranks mirrored for black."""
    flip = color == 'BLACK'
    is_white = color == 'WHITE'
    obs = np.zeros(OBS_SIZE, dtype=np.float32)
    for r, row in enumerate(state['board']):
        for c, piece in enumerate(row):
            if not piece:
                continue
            index = square_index(f'{FILES[c]}{8 - r}', flip)
            plane = PIECES.index(piece.upper()) + (0 if piece.isupper() == is_white else 6)
            obs[plane * BOARD_SQUARES + index] = 1.0

    offset = PLANES * BOARD_SQUARES
    for uci in state['legalMoves']:
        obs[offset + square_index(uci[:2], flip)] = 1.0
        obs[offset + BOARD_SQUARES + square_index(uci[2:4], flip)] = 1.0

    offset += 2 * BOARD_SQUARES
    own, opp = ('white', 'black') if is_white else ('black', 'white')
    rights = state['castlingRights']
    obs[offset:offset + 4] = [
        rights[f'{own}KingSide'], rights[f'{own}QueenSide'],
        rights[f'{opp}KingSide'], rights[f'{opp}QueenSide'],
    ]

    offset += 4
    if state['enPassantSquare']:
        obs[offset + FILES.index(state['enPassantSquare'][0])] = 1.0

    offset += 8
    obs[offset] = float(state['isCheck'])
    obs[offset + 1] = min(state['halfmoveClock'], 100) / 100
    return obs


class WebsocketChess(WebsocketEnv):
    """
    Action: from_square * 64 + to_square (4096), squares counted from the agent's side.
    Illegal actions are replaced by a legal move and penalized, so the game always progresses.
    """

    def __init__(self):
        super().__init__()
        self.action_space = Discrete(BOARD_SQUARES * BOARD_SQUARES)
        self.observation_space = Box(low=0.0, high=1.0, shape=(OBS_SIZE,), dtype=np.float32)
        self.color = 'WHITE'
        self.action = dict(NOOP_ACTION)
        self._reply_mode = 'noop'
        self._delivered_key: Optional[Tuple] = None
        self._answered_key: Optional[Tuple] = None
        self._last_sent = dict(NOOP_ACTION)
        self._heartbeat = 0
        self._agent_moves = 0
        self._illegal_moves = 0
        self._socket_handler = None
        self._ioloop = None

    # --- websocket thread ---

    def update_observation(self, data: dict) -> None:
        state = data['state']
        self.color = 'WHITE' if data['playerId'] == 0 else 'BLACK'
        key = (state['gameNumber'], state['fen'], state['isGameOver'])
        is_decision_point = state['isGameOver'] or state['currentPlayer'] == self.color

        if not is_decision_point:
            self._reply_mode = 'noop'
        elif key == self._answered_key:
            self._reply_mode = 'repeat'
        else:
            self._reply_mode = 'decide'
            if key != self._delivered_key:
                self._delivered_key = key
                self.state = state
                self.curr_observation = encode_state(state, self.color)
                self.new_obs_event.set()

        if not self.connection_event.is_set():
            self.connection_event.set()

    def register_socket(self, handler) -> None:
        self._socket_handler = handler
        self._ioloop = IOLoop.current() if handler is not None else None

    def _poke(self) -> None:
        """Send the last action again with a changed field, so the browser resumes sending."""
        handler = self._socket_handler
        ioloop = self._ioloop
        if handler is None or ioloop is None:
            return
        self._heartbeat ^= 1
        payload = json.dumps({**self._last_sent, 'heartbeat': self._heartbeat})

        def send() -> None:
            if handler.ws_connection is not None:
                handler.write_message(payload)

        ioloop.add_callback(send)

    def return_prediction(self) -> dict:
        if self._reply_mode == 'repeat':
            self._heartbeat ^= 1
            return {**self._last_sent, 'heartbeat': self._heartbeat}
        if self._reply_mode == 'decide' and self.new_action_event.wait(timeout=DECISION_TIMEOUT):
            self.new_action_event.clear()
            self._answered_key = self._delivered_key
            self._last_sent = dict(self.action)
            return self._last_sent
        # a changing payload makes the browser re-send the state, so the exchange never stalls
        self._heartbeat ^= 1
        return {**NOOP_ACTION, 'heartbeat': self._heartbeat}

    # --- training thread ---

    def _wait_for_observation(self):
        while not self.new_obs_event.wait(1.5):
            self._poke()
        return self.get_observation()

    def reset(self):
        if not self.first_step:
            self._queue_action({**NOOP_ACTION, 'restart': 1})
        observation = self._wait_for_observation()
        while self.state['isGameOver']:
            self._queue_action({**NOOP_ACTION, 'restart': 1})
            observation = self._wait_for_observation()
        self.log_repeated_observation(observation, "reset")
        self._agent_moves = 0
        self._illegal_moves = 0
        return observation

    def step(self, action: int):
        self.first_step = False
        uci, is_illegal = self.decode_action(int(action))
        previous_balance = self.material_balance(self.state)
        self._queue_action({**NOOP_ACTION, 'uci': uci})
        misses = 0
        while not self.new_obs_event.wait(1.5):
            misses += 1
            # the browser stopped sending because nothing in the reply changed
            if misses >= 2 and self.state.get('legalMoves'):
                uci = random.choice(self.state['legalMoves'])
                is_illegal = True
                self._queue_action({**NOOP_ACTION, 'uci': uci})
                misses = 0
            self._poke()
        observation = self.get_observation()
        self.log_repeated_observation(observation, "step")
        self._agent_moves += 1

        state = self.state
        reward = MATERIAL_REWARD * (self.material_balance(state) - previous_balance)
        if is_illegal:
            reward -= ILLEGAL_MOVE_PENALTY
            self._illegal_moves += 1
        done = state['isGameOver'] or self._agent_moves >= MAX_AGENT_MOVES
        if state['isGameOver']:
            reward += self.result_reward(state)
        info = {
            'uci': uci,
            'is_illegal': is_illegal,
            'winner': state['winner'],
            'end_reason': state['endReason'],
            'TimeLimit.truncated': done and not state['isGameOver'],
        }
        if done:
            info['episode_metrics'] = self.episode_metrics(state)
        return observation, reward, done, info

    def episode_metrics(self, state: Dict) -> Dict[str, float]:
        """Per-game summary passed in info['episode_metrics'] when the episode ends."""
        winner = state['winner']
        is_finished = state['isGameOver']
        return {
            'win_rate': float(winner == self.color),
            'draw_rate': float(is_finished and winner is None),
            'loss_rate': float(is_finished and winner is not None and winner != self.color),
            'unfinished_rate': float(not is_finished),
            'illegal_move_rate': self._illegal_moves / max(self._agent_moves, 1),
            'material_balance': float(self.material_balance(state)),
        }

    def decode_action(self, action: int) -> Tuple[str, bool]:
        flip = self.color == 'BLACK'
        legal_moves: List[str] = self.state['legalMoves']
        uci = index_to_square(action // BOARD_SQUARES, flip) + index_to_square(action % BOARD_SQUARES, flip)
        candidates = [m for m in legal_moves if m.startswith(uci)]
        if candidates:
            return (uci + 'q' if uci + 'q' in candidates else candidates[0]), False
        same_piece = [m for m in legal_moves if m.startswith(uci[:2])]
        fallback = same_piece or legal_moves
        if not fallback:
            return '0000', True
        return random.choice(fallback), True

    def action_masks(self) -> np.ndarray:
        legal_moves: List[str] = self.state['legalMoves']
        if not legal_moves:
            # an all-False mask makes the masked distribution undefined (NaN)
            return np.ones(self.action_space.n, dtype=bool)
        flip = self.color == 'BLACK'
        mask = np.zeros(self.action_space.n, dtype=bool)
        for uci in legal_moves:
            mask[square_index(uci[:2], flip) * BOARD_SQUARES + square_index(uci[2:4], flip)] = True
        return mask

    def material_balance(self, state: Dict) -> int:
        balance = state['materialWhite'] - state['materialBlack']
        return balance if self.color == 'WHITE' else -balance

    def result_reward(self, state: Dict) -> float:
        if state['winner'] is None:
            return 0.0
        return WIN_REWARD if state['winner'] == self.color else -WIN_REWARD

    def _queue_action(self, action: dict) -> None:
        self.action = action
        self._last_sent = dict(action)
        self.new_action_event.set()

    def render(self):
        pass

    def close(self):
        pass
