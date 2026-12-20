
from statistics import median
from tom_service import get_real_traffic


def classify_traffic(current_speed, free_flow_speed):

    if current_speed is None or free_flow_speed is None:
        return "UNKNOWN"

    if free_flow_speed <= 0:
        return "UNKNOWN"

    ratio = current_speed / free_flow_speed

    if ratio >= 0.8:
        return "LOW"

    elif ratio >= 0.5:
        return "MODERATE"

    return "HIGH"


def estimate_traffic(sensor_data, validation_results):

    healthy_readings = []

    for sensor, validation in zip(sensor_data, validation_results):

        if validation["status"] == "HEALTHY":
            healthy_readings.append(sensor["vehicle_count"])

    # Preserve existing sensor-based estimation

    if len(healthy_readings) >= 2:

        estimated_count = round(median(healthy_readings))

        results = []

        for sensor, validation in zip(sensor_data, validation_results):

            if validation["status"] == "HEALTHY":

                results.append({
                    "intersection": sensor["location"],
                    "traffic_count": sensor["vehicle_count"],
                    "data_source": "Actual Sensor Data",
                    "status": "RELIABLE"
                })

            else:

                results.append({
                    "intersection": sensor["location"],
                    "traffic_count": estimated_count,
                    "data_source": "Estimated Data",
                    "status": "LOW_CONFIDENCE"
                })

        return {
            "status": "ESTIMATION_COMPLETED",
            "baseline_estimate": estimated_count,
            "reliable_sensor_count": len(healthy_readings),
            "results": results
        }

    # Fallback: use TomTom real-time traffic

    tomtom_results = []

    locations = [
        {
            "location": "Mysore Palace Junction",
            "latitude": 12.3052,
            "longitude": 76.6552
        }
    ]

    for location in locations:

        traffic = get_real_traffic(
            location["latitude"],
            location["longitude"]
        )

        if "error" in traffic:

            tomtom_results.append({
                "intersection": location["location"],
                "status": "UNAVAILABLE",
                "message": traffic["error"],
                "data_source": "TomTom"
            })

            continue

        current_speed = traffic.get("current_speed")
        free_flow_speed = traffic.get("free_flow_speed")

        congestion = classify_traffic(
            current_speed,
            free_flow_speed
        )

        tomtom_results.append({

            "intersection": location["location"],

            "current_speed": current_speed,

            "free_flow_speed": free_flow_speed,

            "congestion_level": congestion,

            "confidence": traffic.get("confidence"),

            "data_source": "TomTom Real-Time Traffic API",

            "status": (
                "RELIABLE"
                if congestion != "UNKNOWN"
                else "LOW_CONFIDENCE"
            )
        })

    available = any(
        item["status"] == "RELIABLE"
        for item in tomtom_results
    )

    return {
        "status": (
            "TRAFFIC_ASSESSMENT_COMPLETED"
            if available
            else "LOW_CONFIDENCE"
        ),
        "message": (
            "Traffic conditions assessed using TomTom data"
            if available
            else "Traffic data unavailable"
        ),
        "data_source": "TomTom Real-Time Traffic API",
        "reliable_sensor_count": len(healthy_readings),
        "results": tomtom_results
    }
