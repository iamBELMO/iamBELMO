"""Pure logic shared by the ROS nodes; all distances are in meters."""
import math

DEMO_DISTANCES = (1.20, 0.85, 0.30, 0.15, 0.50, 0.95)

def valid_distance(value):
    return isinstance(value, (float, int)) and math.isfinite(value) and value >= 0.0

def classify(distance, threshold):
    if not valid_distance(distance) or not valid_distance(threshold):
        return 'DANGER'
    return 'DANGER' if distance <= threshold else 'SAFE'

def motion_allowed(status, age):
    return status == 'SAFE' and 0 <= age <= 2.5

def progress(completed, total):
    return 100.0 * completed / total
