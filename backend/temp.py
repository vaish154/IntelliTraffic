from congestion_classifier import get_congestion_details
from fault_detection import detect_sensor_fault
from traffic_estimator import estimate_traffic

from datetime import datetime, timezone, timedelta
# TEST 1: Congestion Classification

print("\n--- CONGESTION CLASSIFICATION ---")

print(get_congestion_details(8))
print(get_congestion_details(20))
print(get_congestion_details(35))
print(get_congestion_details(50))


# TEST 2: Sensor Fault Detection

print("\n--- SENSOR FAULT DETECTION ---")

test_sensors = [

    {
        "intersection_id": 1,
        "vehicle_count": 48,
        "communication_status": "CONNECTED",
        "timestamp": datetime.now(timezone.utc).isoformat()
    },

    {
        "intersection_id": 2,
        "vehicle_count": -10,
        "communication_status": "CONNECTED",
        "timestamp": datetime.now(timezone.utc).isoformat()
    },

    {
        "intersection_id": 3,
        "vehicle_count": 50,
        "communication_status": "FAILED",
        "timestamp": datetime.now(timezone.utc).isoformat()
    },

    {
        "intersection_id": 4,
        "vehicle_count": 60,
        "communication_status": "CONNECTED",
        "timestamp": (
            datetime.now(timezone.utc) - timedelta(minutes=5)
        ).isoformat()
    }
]

for sensor in test_sensors:

    result = detect_sensor_fault(sensor)

    print(result)
    # TEST 3: TRAFFIC ESTIMATION

print("\n--- TRAFFIC ESTIMATION ---")

sensor_data = [
    {
        "intersection_id": 1,
        "location": "Mysore Palace Junction",
        "vehicle_count": 48,
        "timestamp": datetime.now(timezone.utc).isoformat()
    },
    {
        "intersection_id": 2,
        "location": "Kuvempunagar Junction",
        "vehicle_count": 77,
        "timestamp": datetime.now(timezone.utc).isoformat()
    },
    {
        "intersection_id": 3,
        "location": "Vijayanagar Junction",
        "vehicle_count": -10,
        "timestamp": datetime.now(timezone.utc).isoformat()
    },
    {
        "intersection_id": 4,
        "location": "Hebbal Junction",
        "vehicle_count": 116,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
]

validation_results = [
    detect_sensor_fault(sensor)
    for sensor in sensor_data
]

estimation = estimate_traffic(
    sensor_data,
    validation_results
)

print(estimation)