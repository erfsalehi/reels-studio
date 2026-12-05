"""Delivery format. Mirrors src/schema/constants.ts: change both together."""

FPS = 30
WIDTH = 1080
HEIGHT = 1920

# Area that stays clear of platform UI, in pixels on the 1080x1920 frame (y grows downward).
SAFE = {"x0": 90, "x1": 990, "y0": 250, "y1": 1420}
