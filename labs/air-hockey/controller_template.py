from controller_api import Action, Observation

class Controller:
    def act(self, obs: Observation) -> Action:
        # Stationary wiring example. Replace with your own policy and forecast.
        return Action((0., 0.), obs.puck.pos if obs.predict else None)
