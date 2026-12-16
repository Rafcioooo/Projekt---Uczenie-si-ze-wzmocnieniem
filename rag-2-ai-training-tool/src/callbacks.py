import numpy as np

from collections import defaultdict, deque
from stable_baselines3.common.callbacks import BaseCallback


class EpisodeMetricsCallback(BaseCallback):
    """Logs the mean of info['episode_metrics'] over recent episodes as custom/<name> in TensorBoard."""

    def __init__(self, window: int = 100):
        super().__init__()
        self.window = window
        self.metrics = defaultdict(lambda: deque(maxlen=self.window))

    def _on_step(self) -> bool:
        for info, done in zip(self.locals.get("infos", []), self.locals.get("dones", [])):
            if done and "episode_metrics" in info:
                for name, value in info["episode_metrics"].items():
                    self.metrics[name].append(value)
        return True

    def _on_rollout_end(self) -> None:
        for name, values in self.metrics.items():
            self.logger.record(f"custom/{name}", float(np.mean(values)))
