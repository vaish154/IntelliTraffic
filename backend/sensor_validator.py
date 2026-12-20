
from datetime import datetime, timezone, timedelta


MAX_VEHICLE_COUNT = 200
MAX_SENSOR_DELAY = 60


def validate_sensor_data(reading):

    # 1. Check whether sensor data is missing
    if reading is None:
        return {
            "status": "FAILED",
            "reason": "Sensor data is missing"
        }

    # 2. Check sensor communication
    if reading.get("communication_status") == "FAILED":
        return {
            "status": "FAILED",
            "reason": "Sensor communication failure"
        }

    # 3. Check vehicle count
    vehicle_count = reading.get("vehicle_count")

    if vehicle_count is None:
        return {
            "status": "FAILED",
            "reason": "Vehicle count is missing"
        }

    # 4. Check abnormal vehicle counts
    if (
        not isinstance(vehicle_count, (int, float))
        or isinstance(vehicle_count, bool)
        or not 0 <= vehicle_count <= MAX_VEHICLE_COUNT
    ):
        return {
            "status": "ABNORMAL",
            "reason": "Invalid vehicle count"
        }

    # 5. Check sensor timestamp
    timestamp = reading.get("timestamp")

    if timestamp is None:
        return {
            "status": "FAILED",
            "reason": "Timestamp is missing"
        }

    try:

        if isinstance(timestamp, str):
            timestamp = timestamp.replace("Z", "+00:00")
            sensor_time = datetime.fromisoformat(timestamp)

        elif isinstance(timestamp, datetime):
            sensor_time = timestamp

        else:
            raise ValueError("Invalid timestamp")

        if sensor_time.tzinfo is None:
            sensor_time = sensor_time.replace(
                tzinfo=timezone.utc
            )

        current_time = datetime.now(timezone.utc)

        sensor_time = sensor_time.astimezone(timezone.utc)

        # 6. Check future timestamp
        if sensor_time > current_time:
            return {
                "status": "ABNORMAL",
                "reason": "Invalid future timestamp"
            }

        # 7. Check outdated sensor reading
        delay = (
            current_time - sensor_time
        ).total_seconds()

        if delay > MAX_SENSOR_DELAY:
            return {
                "status": "DELAYED",
                "reason": "Sensor reading is outdated"
            }

    except (ValueError, TypeError, OverflowError):
        return {
            "status": "ABNORMAL",
            "reason": "Invalid timestamp format"
        }

    # 8. Sensor is functioning normally
    return {
        "status": "HEALTHY",
        "reason": "Sensor is functioning normally"
    }
