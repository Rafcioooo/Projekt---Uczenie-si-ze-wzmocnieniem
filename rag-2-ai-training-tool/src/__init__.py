import torch as th
from sb3_contrib.common.maskable.distributions import MaskableCategorical
from torch.distributions.utils import logits_to_probs

from gym.envs.registration import register


def _apply_masking_without_strict_check(self, masks) -> None:
    """The stock check rejects a valid 4096-way softmax when rounding misses 1 by ~1e-6."""
    if masks is not None:
        device = self.logits.device
        self.masks = th.as_tensor(masks, dtype=th.bool, device=device).reshape(self.logits.shape)
        huge_neg = th.tensor(-1e8, dtype=self.logits.dtype, device=device)
        logits = th.where(self.masks, self._original_logits, huge_neg)
    else:
        self.masks = None
        logits = self._original_logits
    logits = th.nan_to_num(logits, nan=0.0, posinf=1e8, neginf=-1e8)
    super(MaskableCategorical, self).__init__(logits=logits, validate_args=False)
    self.probs = logits_to_probs(self.logits)


MaskableCategorical.apply_masking = _apply_masking_without_strict_check

register(
    id='WebsocketPong-v0',
    entry_point='src.envs.web_pong:WebsocketPong',
)

register(
    id='WebsocketFlappyBird-v0',
    entry_point='src.envs.web_flappy_bird:WebsocketFlappyBird',
)

register(
    id='WebsocketHappyJump-v0',
    entry_point='src.envs.web_happy_jump:WebsocketHappyJump',
)

register(
    id='WebsocketChess-v0',
    entry_point='src.envs.web_chess:WebsocketChess',
)