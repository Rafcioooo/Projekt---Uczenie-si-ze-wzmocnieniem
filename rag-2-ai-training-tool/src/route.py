import gym

from typing import List, Tuple, Type
from src.handlers import AiHandler
from src.bots import PongBot, ChessGreedyBot, ChessRandomBot


EXTRA_ROUTES = {
    "WebsocketPong-v0": (r"/ws/bot/", PongBot),
    "WebsocketChess-v0": [
        (r"/ws/bot/", ChessGreedyBot),
        (r"/ws/bot/random/", ChessRandomBot),
    ],
}


def get_routes(env: gym.Env) -> List[Tuple[str, Type, dict]]:
    # always hand the raw WebsocketEnv to handlers (not Monitor / VecEnv wrappers)
    raw_env = env.unwrapped
    routes = [(r"/ws/agent/", AiHandler, dict(env=raw_env))]
    env_name = raw_env.spec.id if raw_env.spec is not None else env.spec.id
    if env_name in EXTRA_ROUTES:
        extra_routes = EXTRA_ROUTES[env_name]
        routes.extend(extra_routes if isinstance(extra_routes, list) else [extra_routes])
    return routes
