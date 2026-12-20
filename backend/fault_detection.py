
from datetime import datetime, timedelta, timezone


def detect_sensor_fault(sensor):

    faults = []

    # 1. Check for missing vehicle count
    vehicle_count = sensor.get("vehicle_count")

    if vehicle_count is None:
        faults.append("MISSING_DATA")

    elif not isinstance(vehicle_count, (int, float)) or isinstance(vehicle_count, bool):
        faults.append("INVALID_VEHICLE_COUNT")

    else:

        # 2. Check for negative vehicle count
        if vehicle_count < 0:
            faults.append("NEGATIVE_VEHICLE_COUNT")

        # 3. Check for unrealistic vehicle count
        elif vehicle_count > 200:
            faults.append("UNREALISTIC_VEHICLE_COUNT")

    # 4. Check sensor communication
    communication_status = sensor.get("communication_status")

    if communication_status == "FAILED":
        faults.append("COMMUNICATION_FAILURE")

    # 5. Check sensor timestamp
    timestamp = sensor.get("timestamp")

    if timestamp is None:
        faults.append("MISSING_TIMESTAMP")

    else:

        try:

            if isinstance(timestamp, str):

                timestamp = timestamp.replace("Z", "+00:00")

                timestamp = datetime.fromisoformat(timestamp)

            if not isinstance(timestamp, datetime):
                raise ValueError("Invalid timestamp format")

            if timestamp.tzinfo is None:
                timestamp = timestamp.replace(tzinfo=timezone.utc)

            current_time = datetime.now(timezone.utc)

            timestamp = timestamp.astimezone(timezone.utc)

            # 6. Check future timestamps
            if timestamp > current_time:
                faults.append("FUTURE_TIMESTAMP")

            # 7. Check outdated readings
            elif current_time - timestamp > timedelta(seconds=60):
                faults.append("OUTDATED_DATA")

        except (ValueError, TypeError, OverflowError):
            faults.append("INVALID_TIMESTAMP")

    # 8. Generate final fault detection result

    if faults:

        return {
            "intersection_id": sensor.get("intersection_id"),
            "fault_detected": True,
            "faults": faults,
            "status": "FAULTY"
        }

    return {
        "intersection_id": sensor.get("intersection_id"),
        "fault_detected": False,
        "faults": [],
        "status": "HEALTHY"
    }
