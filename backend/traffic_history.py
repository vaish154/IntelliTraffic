from collections import defaultdict

traffic_history = defaultdict(list)

MAX_HISTORY = 10


def record_traffic_data(intersection_id, vehicle_count):

    if intersection_id is None:
        return

    if (
        not isinstance(vehicle_count, (int, float))
        or isinstance(vehicle_count, bool)
        or vehicle_count < 0
    ):
        return

    history = traffic_history[intersection_id]

    history.append(vehicle_count)

    if len(history) > MAX_HISTORY:
        history.pop(0)


def get_traffic_history(intersection_id):

    return traffic_history.get(intersection_id, []).copy()