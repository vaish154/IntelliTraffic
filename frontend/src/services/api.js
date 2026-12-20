const API_BASE_URL = "http://127.0.0.1:8000";

// GENERIC API REQUEST
const fetchAPI = async (endpoint) => {
  const response = await fetch(`${API_BASE_URL}${endpoint}`);

  if (!response.ok) {
    throw new Error(`API request failed: ${endpoint}`);
  }

  return await response.json();
};

// TRAFFIC MONITORING
export const getTrafficData = () => fetchAPI("/traffic");

// SENSOR HEALTH
export const getSensorHealth = () => fetchAPI("/traffic/health");

// TRAFFIC ESTIMATION
export const getTrafficEstimates = () => fetchAPI("/traffic/estimates");

// SIGNAL PLANNING
export const getSignalPlan = () => fetchAPI("/traffic/signal-plan");

// COMPLETE TRAFFIC CONTROL
export const getTrafficControl = () => fetchAPI("/traffic/control");

// DESTINATION SEARCH
export const searchDestination = async (destination) => {
  const response = await fetch(
    `${API_BASE_URL}/api/destination/search?destination=${encodeURIComponent(destination)}`
  );

  if (!response.ok) {
    throw new Error("Destination search failed.");
  }

  return await response.json();
};

// DYNAMIC ROUTE RECOMMENDATION
export const getRecommendedRoutes = async (origin, destination) => {
  const params = new URLSearchParams({
    start_latitude: origin.latitude,
    start_longitude: origin.longitude,
    destination_latitude: destination.latitude,
    destination_longitude: destination.longitude
  });

  const response = await fetch(
    `${API_BASE_URL}/api/routes/recommend?${params}`
  );

  if (!response.ok) {
    throw new Error("Route calculation failed.");
  }

  return await response.json();
};
// ROUTE-SPECIFIC REAL-TIME TRAFFIC

export const getRouteTraffic = async (routePoints) => {

    const response = await fetch(
        `${API_BASE_URL}/api/routes/traffic`,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                route_points: routePoints
            })
        }
    );

    if (!response.ok) {
        throw new Error("Route traffic request failed.");
    }

    return await response.json();
};
// CURRENT LOCATION REAL-TIME TRAFFIC

export const getCurrentLocationTraffic = async (latitude, longitude) => {

  const params = new URLSearchParams({
    latitude: latitude,
    longitude: longitude
  });

  const response = await fetch(
    `${API_BASE_URL}/api/real-traffic?${params}`
  );

  if (!response.ok) {
    throw new Error("Unable to fetch current location traffic.");
  }

  return await response.json();
};