import os
import requests
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("TOMTOM_API_KEY")

url = "https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/10/json"

params = {
    "point": "12.3052,76.6552",
    "unit": "KMPH",
    "key": api_key
}

try:
    response = requests.get(url, params=params, timeout=20)

    print("Status Code:", response.status_code)

    response.raise_for_status()

    data = response.json()
    traffic = data["flowSegmentData"]

    print("\n--- REAL TOMTOM TRAFFIC DATA ---")
    print("Current Speed:", traffic.get("currentSpeed"), "km/h")
    print("Free Flow Speed:", traffic.get("freeFlowSpeed"), "km/h")
    print("Current Travel Time:", traffic.get("currentTravelTime"), "seconds")
    print("Free Flow Travel Time:", traffic.get("freeFlowTravelTime"), "seconds")
    print("Confidence:", traffic.get("confidence"))
    print("Road Closure:", traffic.get("roadClosure"))

except Exception as error:
    print("Error:", error)