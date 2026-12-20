from math import isfinite
from congestion_classifier import classify_congestion


MIN_GREEN_TIME = 15
MAX_GREEN_TIME = 60
MAX_VEHICLE_CAPACITY = 150

FALLBACK_GREEN_TIME = 30


def optimize_signal(vehicle_count):

    # 1. Validate vehicle count
    if (
        isinstance(vehicle_count, bool)
        or not isinstance(vehicle_count, (int, float))
        or not isfinite(vehicle_count)
        or vehicle_count < 0
    ):
        raise ValueError("Invalid vehicle count")

    # 2. Classify congestion
    congestion_level = classify_congestion(vehicle_count)

    # 3. Calculate traffic priority score
    priority_score = min(
        (vehicle_count / MAX_VEHICLE_CAPACITY) * 100,
        100
    )

    # 4. Determine traffic priority
    if priority_score >= 75:
        priority = "HIGHEST"

    elif priority_score >= 50:
        priority = "HIGH"

    elif priority_score >= 25:
        priority = "MEDIUM"

    else:
        priority = "LOW"

    # 5. Calculate dynamic green signal duration
    green_time = MIN_GREEN_TIME + (
        priority_score / 100
    ) * (MAX_GREEN_TIME - MIN_GREEN_TIME)

    green_time = round(green_time)

    return {
        "green_time": green_time,
        "congestion_level": congestion_level,
        "priority_score": round(priority_score, 2),
        "priority": priority,
        "unit": "seconds"
    }


def generate_signal_plan(sensor_data, validation_results):

    # 1. Validate input lengths
    if len(sensor_data) != len(validation_results):
        raise ValueError(
            "Sensor data and validation results count mismatch"
        )

    signal_plans = []

    # 2. Generate signal plans
    for sensor, validation in zip(
        sensor_data, validation_results
    ):

        intersection = sensor.get("location", "Unknown")

        vehicle_count = sensor.get("vehicle_count")

        # 3. Handle faulty or unreliable sensors
        if (
            validation.get("status") != "HEALTHY"
            or isinstance(vehicle_count, bool)
            or not isinstance(vehicle_count, (int, float))
            or not isfinite(vehicle_count)
            or vehicle_count < 0
        ):

            signal_plans.append({
                "intersection_id": sensor.get("intersection_id"),
                "intersection": intersection,
                "signal_status": "SAFE_FALLBACK",
                "green_time": FALLBACK_GREEN_TIME,
                "unit": "seconds",
                "priority_score": -1,
                "message": (
                    "Unreliable sensor data. "
                    "Using predefined fallback timing."
                )
            })

            continue

        # 4. Optimize signal for healthy sensors
        result = optimize_signal(vehicle_count)

        signal_plans.append({

            "intersection_id": sensor.get("intersection_id"),

            "intersection": intersection,

            "vehicle_count": vehicle_count,

            "congestion_level": result["congestion_level"],

            "priority_score": result["priority_score"],

            "priority": result["priority"],

            "signal_status": "OPTIMIZED",

            "green_time": result["green_time"],

            "unit": result["unit"]
        })

    # 5. Sort according to traffic priority
    signal_plans.sort(
        key=lambda x: x["priority_score"],
        reverse=True
    )

    return signal_plans