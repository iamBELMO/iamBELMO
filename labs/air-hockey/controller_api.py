"""BELMO 1.0 • Python 3.12 • SI units. All vectors are (longitudinal, lateral)."""
from typing import NamedTuple, Protocol

Vec = tuple[float, float]

class Body(NamedTuple):
    pos: Vec
    vel: Vec

class Constants(NamedTuple):
    length: float = 2.4
    width: float = 1.2
    goal: float = .38
    puck: float = .032
    paddle: float = .048
    speed: float = 3.
    accel: float = 18.
    puck_speed: float = 8.
    drag: float = .09
    wall: float = .98
    restitution: float = .96
    hz: int = 240
    control_hz: int = 60
    substeps: int = 8
    horizon: float = .25
    tolerance: float = .08
    duration: int = 90
    target: int = 5

C = Constants()
BOUNDS = (-C.length/2+C.paddle, -C.paddle, -C.width/2+C.paddle, C.width/2-C.paddle)

class Sample(NamedTuple):
    time: float
    puck: Body
    own: Body
    opponent: Body

class Observation(NamedTuple):
    puck: Body
    own: Body
    opponent: Body
    score: tuple[int, int]
    time: float
    bounds: tuple[float, float, float, float]
    constants: Constants
    history: tuple[Sample, ...]
    predict: bool
    rally: int
    impacts: tuple[int, int]

class Action(NamedTuple):
    velocity: Vec
    prediction: Vec | None = None

class ControllerAPI(Protocol):
    def act(self, obs: Observation) -> Action: ...
