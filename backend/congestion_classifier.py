def classify_congestion(vehicle_count):

    if vehicle_count < 0:
        return "INVALID"

    elif vehicle_count <= 10:
        return "LOW"

    elif vehicle_count <= 25:
        return "MODERATE"

    elif vehicle_count <= 40:
        return "HIGH"

    else:
        return "SEVERE"


def get_congestion_details(vehicle_count):

    level = classify_congestion(vehicle_count)

    descriptions = {
        "LOW": "Free Flow",
        "MODERATE": "Normal Traffic",
        "HIGH": "Heavy Traffic",
        "SEVERE": "Severe Congestion",
        "INVALID": "Invalid Vehicle Count"
    }

    return {
        "vehicle_count": vehicle_count,
        "congestion_level": level,
        "description": descriptions[level]
    }