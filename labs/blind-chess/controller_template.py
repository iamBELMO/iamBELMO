"""Submit one UTF-8 file. The runner calls choose once per decision."""


def choose(observation):
    # Return a dict containing just the move string under the key "move".
    # observation["history"] contains this side's earlier views and moves.
    raise NotImplementedError("Independent competitor implementation required")
