import json

from tornado.websocket import WebSocketHandler
from gym import Wrapper
from src.envs.web_env import WebsocketEnv
from abc import abstractmethod
from typing import Union, final
from inspect import iscoroutinefunction


class BaseHandler(WebSocketHandler):

    def check_origin(self, origin):
        return True

    def open(self):
        pass

    def on_close(self):
        pass

    @abstractmethod
    def send_prediction(self, data: dict) -> None:
        raise NotImplementedError

    @final
    async def on_message(self, message):
        data = json.loads(message)
        if iscoroutinefunction(self.send_prediction):
            await self.send_prediction(data)
        else:
            self.send_prediction(data)


class AiHandler(BaseHandler):

    def initialize(self, env: Union[WebsocketEnv, Wrapper]):
        self.env = env.unwrapped if isinstance(env, Wrapper) else env

    def open(self):
        # unblock train/evaluate as soon as the browser connects (before the first state)
        if not self.env.connection_event.is_set():
            self.env.connection_event.set()
        if hasattr(self.env, 'register_socket'):
            self.env.register_socket(self)

    def on_close(self):
        if hasattr(self.env, 'register_socket'):
            self.env.register_socket(None)

    async def send_prediction(self, data: dict) -> None:
        self.env.update_observation(data)
        action = self.env.return_prediction()
        await self.write_message(json.dumps(action))
