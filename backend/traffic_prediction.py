from congestion_classifier import classify_congestion


def predict_traffic(sensor_data):

    predictions = []

    for sensor in sensor_data:

        vehicle_count = sensor.get("vehicle_count")

        # 1. Validate traffic data
        if (
            vehicle_count is None
            or isinstance(vehicle_count, bool)
            or not isinstance(vehicle_count, (int, float))
            or vehicle_count < 0
        ):

            predictions.append({
                "intersection_id": sensor.get("intersection_id"),
                "intersection": sensor.get("location"),
                "prediction_status": "UNAVAILABLE",
                "message": "Invalid or missing traffic data"
            })

            continue

        # 2. Estimate future traffic
        # Assumed growth rate: 10%
        growth_rate = 0.10

        predicted_count = round(
            vehicle_count * (1 + growth_rate)
        )

        # 3. Classify current and predicted congestion
        current_congestion = classify_congestion(
            vehicle_count
        )

        predicted_congestion = classify_congestion(
            predicted_count
        )

        # 4. Generate prediction
        predictions.append({

            "intersection_id": sensor.get("intersection_id"),

            "intersection": sensor.get("location"),

            "current_vehicle_count": vehicle_count,

            "predicted_vehicle_count": predicted_count,

            "growth_rate": "10%",

            "prediction_horizon": "Assumed future scenario",

            "current_congestion": current_congestion,

            "predicted_congestion": predicted_congestion,

            "prediction_status": "SUCCESS"
        })

    return predictions