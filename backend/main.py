from tom_service import (
    get_real_traffic,
    search_destination,
    get_recommended_routes,
     get_route_traffic
)

from fastapi import HTTPException
from pydantic import BaseModel
import requests
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from congestion_classifier import get_congestion_details
from signal_optimizer import generate_signal_plan
from signal_control import control_traffic_signals
from traffic_estimator import estimate_traffic
from traffic_monitor import get_traffic_data, get_traffic_data_with_faults
from sensor_validator import validate_sensor_data
from fault_detection import detect_sensor_fault
class RouteTrafficRequest(BaseModel):
    route_points: list[dict]


app = FastAPI(
    title="IntelliTraffic API",
    description="Intelligent Traffic Monitoring and Management System",
    version="1.0"
)
@app.get("/api/real-traffic")
def real_traffic(
    latitude: float = 12.3052,
    longitude: float = 76.6552
):
    traffic = get_real_traffic(latitude, longitude)

    return {
        "source": "TomTom Real-Time Traffic API",
        "location": {
            "latitude": latitude,
            "longitude": longitude
        },
        "traffic_data": traffic
    }
@app.get("/api/real-traffic/all")
def all_real_traffic():

    locations = [
        {
            "intersection_id": 1,
            "location": "Mysore Palace Junction",
            "latitude": 12.3052,
            "longitude": 76.6552
        }
    ]

    results = []

    for location in locations:

        traffic = get_real_traffic(
            location["latitude"],
            location["longitude"]
        )

        results.append({
            "intersection_id": location["intersection_id"],
            "location": location["location"],
            "latitude": location["latitude"],
            "longitude": location["longitude"],
            "traffic_data": traffic
        })

    return {
        "source": "TomTom Real-Time Traffic API",
        "total_locations": len(results),
        "results": results
    }
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# DESTINATION SEARCH API

@app.get("/api/destination/search")
def destination_search(destination: str):

    result = search_destination(destination)

    if "error" in result:
        return {
            "success": False,
            "message": result["error"]
        }

    return {
        "success": True,
        "destination": result
    }
# SMART ROUTE RECOMMENDATION API

@app.get("/api/routes/recommend")
def recommend_routes(
    start_latitude: float,
    start_longitude: float,
    destination_latitude: float,
    destination_longitude: float
):

    result = get_recommended_routes(
        start_latitude,
        start_longitude,
        destination_latitude,
        destination_longitude
    )

    if "error" in result:
        return {
            "success": False,
            "message": result["error"]
        }

    routes = result.get("routes", [])

    return {
        "success": True,
        "total_routes": len(routes),
        "recommended_route": routes[0] if routes else None,
        "alternative_routes": routes[1:],
        "all_routes": routes
    }
@app.get("/")
def home():

    return {
        "message": "Welcome to IntelliTraffic!",
        "status": "System Running"
    }
@app.post("/api/routes/traffic")
def route_traffic(request: RouteTrafficRequest):

    result = get_route_traffic(request.route_points)

    if "error" in result:
        raise HTTPException(
            status_code=400,
            detail=result["error"]
        )

    return result

# 1. Traffic Monitoring
@app.get("/traffic")
def traffic():

    return get_traffic_data()


# 2. Sensor Health Monitoring
@app.get("/traffic/health")
def traffic_health():

    sensors = get_traffic_data()

    results = []

    for sensor in sensors:

        validation = validate_sensor_data(sensor)
        fault = detect_sensor_fault(sensor)

        status = (
            "HEALTHY"
            if validation["status"] == "HEALTHY"
            and not fault["fault_detected"]
            else "FAULTY"
        )

        results.append({
            "intersection_id": sensor["intersection_id"],
            "location": sensor["location"],
            "vehicle_count": sensor["vehicle_count"],
            "sensor_status": status,
            "validation": validation,
            "fault_detection": fault
        })

    return results


# 3. Traffic Estimation
@app.get("/traffic/estimates")
def traffic_estimates():

    sensors = get_traffic_data()

    validation_results = []

    for sensor in sensors:

        validation = validate_sensor_data(sensor)
        fault = detect_sensor_fault(sensor)

        if fault["fault_detected"]:
            validation["status"] = "FAULTY"

        validation_results.append(validation)

    return estimate_traffic(sensors, validation_results)


# 4. Signal Planning
@app.get("/traffic/signal-plan")
def traffic_signal_plan():

    sensors = get_traffic_data()

    result = control_traffic_signals(sensors)

    return {
        "success": True,
        "congestion_analysis": [
            get_congestion_details(sensor["vehicle_count"])
            if validation["status"] == "HEALTHY"
            else {
                "vehicle_count": sensor["vehicle_count"],
                "congestion_level": "UNKNOWN",
                "description": "Sensor data unavailable or unreliable"
            }
            for sensor, validation in zip(
                sensors,
                result["sensor_validation"]
            )
        ],
        "signal_plan": result["signal_plans"]
    }


# 5. Individual Congestion Classification
@app.get("/traffic/congestion/{vehicle_count}")
def classify_traffic(vehicle_count: int):

    result = get_congestion_details(vehicle_count)

    return {
        "success": True,
        "traffic_analysis": result
    }


# 6. Complete Traffic Control
@app.get("/traffic/control")
def traffic_control():

    sensors = get_traffic_data_with_faults()

    result = control_traffic_signals(sensors)

    return {
        "success": True,
        "system": "IntelliTraffic",
        "control_results": result
    }