from signal_optimizer import generate_signal_plan
from sensor_validator import validate_sensor_data
from fault_detection import detect_sensor_fault
from traffic_prediction import predict_traffic


def control_traffic_signals(sensor_data):

    validation_results = []
    fault_results = []

    healthy_sensors = []
    combined_validations = []

    # Step 1: Validate sensors and detect faults
    for sensor in sensor_data:

        validation = validate_sensor_data(sensor)
        fault = detect_sensor_fault(sensor)

        validation_results.append(validation)
        fault_results.append(fault)

        # Step 2: Combine validation and fault detection
        combined_status = {
            **validation
        }

        if fault["fault_detected"]:
            combined_status["status"] = "FAULTY"
            combined_status["faults"] = fault["faults"]

        combined_validations.append(combined_status)

        # Step 3: Identify reliable sensors
        if combined_status["status"] == "HEALTHY":

            healthy_sensors.append(sensor)

    # Step 4: Predict traffic using healthy sensors only
    predictions = predict_traffic(healthy_sensors)

    # Step 5: Generate signal plans
    signal_plans = generate_signal_plan(
        sensor_data,
        combined_validations
    )

    # Step 6: Return combined results
    return {

        "sensor_validation": validation_results,

        "fault_detection": fault_results,

        "traffic_predictions": predictions,

        "signal_plans": signal_plans,

        "healthy_sensor_count": len(healthy_sensors),

        "faulty_sensor_count": (
            len(sensor_data) - len(healthy_sensors)
        ),

        "total_sensor_count": len(sensor_data)

    }