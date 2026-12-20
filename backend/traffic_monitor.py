import random
from datetime import datetime, timezone, timedelta

from traffic_history import record_traffic_data


# Initial vehicle counts
traffic_data = [
    {
        "intersection_id": 1,
        "location": "Mysore Palace Junction",
        "vehicle_count": 45
    },
    {
        "intersection_id": 2,
        "location": "Kuvempunagar Junction",
        "vehicle_count": 85
    },
    {
        "intersection_id": 3,
        "location": "Vijayanagar Junction",
        "vehicle_count": 20
    },
    {
        "intersection_id": 4,
        "location": "Hebbal Junction",
        "vehicle_count": 110
    }
]



def get_traffic_data():

    updated_data = []

    for sensor in traffic_data:

        reading = sensor.copy()

        # Generate traffic variation around original count
        change = random.randint(-3, 3)

        reading["vehicle_count"] = max(
            0,
            min(200, sensor["vehicle_count"] + change)
        )

        reading["timestamp"] = datetime.now(
            timezone.utc
        ).isoformat()
    record_traffic_data(
    reading["intersection_id"],
    reading["vehicle_count"]
)

    updated_data.append(reading)

    return updated_data


def get_traffic_data_with_faults():

    sensors = get_traffic_data()

    # Simulate communication failure
    sensors[1]["communication_status"] = "FAILED"

    # Simulate outdated sensor reading
    sensors[2]["timestamp"] = (
        datetime.now(timezone.utc) - timedelta(minutes=6)
    ).isoformat()

    return sensors