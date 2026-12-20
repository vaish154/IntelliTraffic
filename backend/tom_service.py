import os
import requests
from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("TOMTOM_API_KEY")


# ==========================================
# 1. REAL-TIME TRAFFIC DATA
# ==========================================

def get_real_traffic(latitude, longitude):

    if not API_KEY:
        return {"error": "TomTom API key not configured"}

    url = (
        "https://api.tomtom.com/traffic/services/4/"
        "flowSegmentData/absolute/10/json"
    )

    params = {
        "point": f"{latitude},{longitude}",
        "unit": "KMPH",
        "key": API_KEY
    }

    try:
        response = requests.get(
            url,
            params=params,
            timeout=20
        )

        response.raise_for_status()

        data = response.json()
        traffic = data["flowSegmentData"]

        return {
            "current_speed": traffic.get("currentSpeed"),
            "free_flow_speed": traffic.get("freeFlowSpeed"),
            "current_travel_time": traffic.get("currentTravelTime"),
            "free_flow_travel_time": traffic.get("freeFlowTravelTime"),
            "confidence": traffic.get("confidence"),
            "road_closure": traffic.get("roadClosure"),
            "coordinates": traffic.get("coordinates", {}).get(
                "coordinate", []
            )
        }

    except requests.exceptions.RequestException as error:
        return {"error": str(error)}

    except (KeyError, ValueError) as error:
        return {"error": str(error)}


# ==========================================
# 2. DESTINATION SEARCH
# ==========================================

def search_destination(destination):

    if not API_KEY:
        return {"error": "TomTom API key not configured"}

    url = (
        "https://api.tomtom.com/search/2/geocode/"
        f"{destination}.json"
    )

    params = {
        "key": API_KEY,
        "countrySet": "IN",
        "limit": 1
    }

    try:
        response = requests.get(
            url,
            params=params,
            timeout=20
        )

        response.raise_for_status()

        data = response.json()

        results = data.get("results", [])

        if not results:
            return {"error": "Destination not found"}

        position = results[0]["position"]

        return {
            "latitude": position["lat"],
            "longitude": position["lon"],
            "address": results[0].get(
                "address", {}
            ).get("freeformAddress", destination)
        }

    except requests.exceptions.RequestException as error:
        return {"error": str(error)}


# ==========================================
# 3. TRAFFIC-AWARE ROUTE RECOMMENDATION
# ==========================================

def get_recommended_routes(
    start_latitude,
    start_longitude,
    destination_latitude,
    destination_longitude
):

    if not API_KEY:
        return {"error": "TomTom API key not configured"}

    locations = (
        f"{start_latitude},{start_longitude}:"
        f"{destination_latitude},{destination_longitude}"
    )

    url = (
        "https://api.tomtom.com/routing/1/"
        f"calculateRoute/{locations}/json"
    )

    params = {
        "key": API_KEY,
        "traffic": "true",
        "routeType": "fastest",
        "travelMode": "car",
        "maxAlternatives": 2,
        "computeTravelTimeFor": "all"
    }

    try:
        response = requests.get(
            url,
            params=params,
            timeout=30
        )

        response.raise_for_status()

        return response.json()

    except requests.exceptions.RequestException as error:
        return {"error": str(error)}


# ==========================================
# 4. ROUTE-SPECIFIC REAL-TIME TRAFFIC
# ==========================================

def get_route_traffic(route_points):

    if not API_KEY:
        return {"error": "TomTom API key not configured"}

    if not isinstance(route_points, list) or len(route_points) < 2:
        return {"error": "Invalid route coordinates"}

    # Select up to 8 evenly distributed route points

    total_points = len(route_points)

    sample_count = min(8, total_points)

    indexes = [
        round(i * (total_points - 1) / (sample_count - 1))
        for i in range(sample_count)
    ]

    traffic_results = []

    for index, point in enumerate(indexes):

        coordinate = route_points[point]

        latitude = coordinate.get(
            "latitude",
            coordinate.get("lat")
        )

        longitude = coordinate.get(
            "longitude",
            coordinate.get("lon")
        )

        if latitude is None or longitude is None:
            continue

        traffic = get_real_traffic(
            latitude,
            longitude
        )

        if "error" in traffic:

            traffic_results.append({
                "route_point": index + 1,
                "latitude": latitude,
                "longitude": longitude,
                "traffic_status": "UNAVAILABLE",
                "message": traffic["error"]
            })

            continue

        current_speed = traffic.get("current_speed")
        free_flow_speed = traffic.get("free_flow_speed")

        if (
            current_speed is None
            or free_flow_speed is None
            or free_flow_speed <= 0
        ):

            congestion_level = "UNKNOWN"
            speed_ratio = None

        else:

            speed_ratio = current_speed / free_flow_speed

            if speed_ratio >= 0.8:
                congestion_level = "LOW"

            elif speed_ratio >= 0.5:
                congestion_level = "MODERATE"

            else:
                congestion_level = "HIGH"

        traffic_results.append({

            "route_point": index + 1,

            "latitude": latitude,

            "longitude": longitude,

            "current_speed": current_speed,

            "free_flow_speed": free_flow_speed,

            "speed_ratio": (
                round(speed_ratio, 2)
                if speed_ratio is not None else None
            ),

            "congestion_level": congestion_level,

            "road_closure": traffic.get("road_closure"),

            "confidence": traffic.get("confidence"),

            "source": "TomTom Real-Time Traffic API"

        })

    return {
        "success": True,
        "total_points_checked": len(traffic_results),
        "traffic_points": traffic_results
    }