"""Neutral brake command. Python math is preloaded. Replace control for your own entry."""


def control(observation):
    return [0.0 for side in observation["side"]]
