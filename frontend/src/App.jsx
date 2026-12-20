import TrafficMap from "./components/TrafficMap";
import { useState, useEffect, useRef } from "react";

import {
  LayoutDashboard,
  Map,
  ChartNoAxesCombined,
  TrafficCone,
  Radio,
  ShieldAlert,
  BrainCircuit,
  Settings,
  Bell,
  Search,
  Menu,
  Activity,
  CarFront,
  Siren,
  Wifi,
  ArrowUpRight,
  Clock,
  Navigation,
  ChevronDown,
  Zap,
  CircleCheck,
  AlertTriangle,
  Gauge,
  RefreshCw,
  X
} from "lucide-react";

import {
  getTrafficData,
  getSensorHealth,
  getTrafficEstimates,
  getSignalPlan,
  searchDestination,
  getRecommendedRoutes,
  getRouteTraffic,
  getCurrentLocationTraffic
} from "./services/api";

import "./App.css";

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard, id: "dashboard-home" },
  { name: "Live Traffic Map", icon: Map, id: "live-map-section" },
  { name: "Analytics", icon: ChartNoAxesCombined, id: "analytics-section" },
  { name: "Signal Management", icon: TrafficCone, id: "signal-section" },
  { name: "Sensor Monitoring", icon: Radio, id: "sensor-section" },
  { name: "Fault Detection", icon: ShieldAlert, id: "fault-section" },
  { name: "Traffic Prediction", icon: BrainCircuit, id: "prediction-section" }
];

function App() {
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [trafficData, setTrafficData] = useState([]);
  const [sensorData, setSensorData] = useState([]);
  const [estimates, setEstimates] = useState([]);
  const [signalData, setSignalData] = useState([]);

  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [autoRefresh, setAutoRefresh] = useState(true);
  const [soundAlerts, setSoundAlerts] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const [currentLocation, setCurrentLocation] = useState(null);
  const [currentLocationTraffic, setCurrentLocationTraffic] = useState(null);

const [locationTrafficLoading, setLocationTrafficLoading] = useState(false);

const [locationTrafficError, setLocationTrafficError] = useState("");
  const [locationStatus, setLocationStatus] = useState("");
  const [destination, setDestination] = useState("");

  const [recommendedRoutes, setRecommendedRoutes] = useState([]);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState("");
  // ROUTE-SPECIFIC TRAFFIC MANAGEMENT

const [selectedRoutePoints, setSelectedRoutePoints] = useState([]);

const [routeTrafficData, setRouteTrafficData] = useState(null);

const [routeTrafficLoading, setRouteTrafficLoading] = useState(false);

const [routeTrafficError, setRouteTrafficError] = useState("");
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [emergencyMode, setEmergencyMode] = useState(false);

  const destinationInputRef = useRef(null);

  // FETCH DASHBOARD DATA

  const fetchDashboardData = async () => {
    try {
      const [traffic, sensors, predictions, signals] =
        await Promise.all([
          getTrafficData(),
          getSensorHealth(),
          getTrafficEstimates(),
          getSignalPlan()
        ]);

      setTrafficData(Array.isArray(traffic) ? traffic : []);
      setSensorData(Array.isArray(sensors) ? sensors : []);

      setEstimates(predictions);
      setSignalData(signals);

      setApiError("");
      setLastUpdated(new Date());

    } catch (error) {
      console.error("Dashboard API Error:", error);
      setApiError("Unable to connect to IntelliTraffic backend.");
    } finally {
      setLoading(false);
    }
  };

  // AUTOMATIC REFRESH

  useEffect(() => {
    fetchDashboardData();

    if (!autoRefresh) return;

    const interval = setInterval(fetchDashboardData, 5000);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  // CURRENT LOCATION

  const detectCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus("Geolocation is not supported.");
      return;
    }

    setLocationStatus("Detecting your location...");

    navigator.geolocation.getCurrentPosition(
      position => {
        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };

        setCurrentLocation(location);
        setLocationStatus("Current location detected successfully.");
      },
      error => {
        if (error.code === error.PERMISSION_DENIED) {
          setLocationStatus("Location permission denied.");
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          setLocationStatus("Location information unavailable.");
        } else {
          setLocationStatus("Unable to detect location.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }
    );
  };
// FETCH REAL-TIME TRAFFIC FOR DETECTED LOCATION

useEffect(() => {

  if (!currentLocation) {
    setCurrentLocationTraffic(null);
    return;
  }

  let cancelled = false;

  const fetchLocationTraffic = async () => {

    try {

      setLocationTrafficLoading(true);
      setLocationTrafficError("");

      const result = await getCurrentLocationTraffic(
        currentLocation.latitude,
        currentLocation.longitude
      );

      if (!cancelled) {
        setCurrentLocationTraffic(result);
      }

    } catch (error) {

      if (!cancelled) {
        setLocationTrafficError(error.message);
        setCurrentLocationTraffic(null);
      }

    } finally {

      if (!cancelled) {
        setLocationTrafficLoading(false);
      }

    }

  };

  fetchLocationTraffic();

  return () => {
    cancelled = true;
  };

}, [currentLocation]);
  // DESTINATION AND ROUTE SEARCH

  const handleFindRoute = async () => {
    if (!currentLocation) {
      setRouteError("Please detect your current location first.");
      return;
    }

    if (!destination.trim()) {
      setRouteError("Please enter your destination.");
      return;
    }

    try {
      setRouteLoading(true);
      setRouteError("");
      setRecommendedRoutes([]);
      setEmergencyMode(false);

      const destinationResult = await searchDestination(destination);

      if (!destinationResult.success) {
        throw new Error(
          destinationResult.message || "Destination not found."
        );
      }

      const routeResult = await getRecommendedRoutes(
        currentLocation,
        destinationResult.destination
      );

      if (!routeResult.success || !routeResult.all_routes?.length) {
        throw new Error("No suitable routes found.");
      }

      const sortedRoutes = [...routeResult.all_routes].sort(
        (a, b) =>
          (a.summary?.travelTimeInSeconds ?? Infinity) -
          (b.summary?.travelTimeInSeconds ?? Infinity)
      );

      setRecommendedRoutes(sortedRoutes);
      setSelectedRouteIndex(0);

    } catch (error) {
      setRouteError(error.message || "Unable to calculate routes.");
    } finally {
      setRouteLoading(false);
    }
  };
// FETCH TRAFFIC FOR SELECTED ROUTE

useEffect(() => {

  if (selectedRoutePoints.length < 2) {
    setRouteTrafficData(null);
    setRouteTrafficError("");
    return;
  }

  let cancelled = false;

  const fetchRouteTraffic = async () => {

    try {

      setRouteTrafficLoading(true);
      setRouteTrafficError("");
      setRouteTrafficData(null);

      const result = await getRouteTraffic(
        selectedRoutePoints
      );

      if (!cancelled) {

        setRouteTrafficData(result);

      }

    } catch (error) {

      if (!cancelled) {

        console.error("Route Traffic Error:", error);

        setRouteTrafficError(
          error.message || "Unable to fetch route traffic."
        );

      }

    } finally {

      if (!cancelled) {
        setRouteTrafficLoading(false);
      }

    }

  };

  fetchRouteTraffic();

  return () => {
    cancelled = true;
  };

}, [selectedRoutePoints]);
  // DASHBOARD STATISTICS

  const totalVehicles = trafficData.reduce(
    (total, sensor) => total + Number(sensor.vehicle_count || 0),
    0
  );

  const totalIntersections = trafficData.length;

  const healthySensors = sensorData.filter(
    sensor => sensor.sensor_status === "HEALTHY"
  ).length;

  const faultySensors = sensorData.filter(
    sensor => sensor.sensor_status !== "HEALTHY"
  );

  const sensorHealth = sensorData.length
    ? Math.round((healthySensors / sensorData.length) * 100)
    : 0;

  const congestedRoads = trafficData.filter(
    sensor => Number(sensor.vehicle_count) >= 100
  ).length;

  const activeSignals = signalData?.signal_plan?.length || 0;

  // TRAFFIC CLASSIFICATION

  const getTrafficLevel = count => {
    if (count >= 150) return "critical";
    if (count >= 100) return "heavy";
    if (count >= 50) return "moderate";
    return "normal";
  };

  const trafficCounts = {
    normal: trafficData.filter(
      s => getTrafficLevel(Number(s.vehicle_count)) === "normal"
    ).length,

    moderate: trafficData.filter(
      s => getTrafficLevel(Number(s.vehicle_count)) === "moderate"
    ).length,

    heavy: trafficData.filter(
      s => getTrafficLevel(Number(s.vehicle_count)) === "heavy"
    ).length,

    critical: trafficData.filter(
      s => getTrafficLevel(Number(s.vehicle_count)) === "critical"
    ).length
  };

  // SYSTEM NOTIFICATIONS
  // These are generated from actual backend status, not fabricated events.

  const notifications = [];

  if (apiError) {
    notifications.push({
      id: "backend",
      title: "Backend Connection Error",
      message: apiError
    });
  }

  faultySensors.forEach((sensor, index) => {
    notifications.push({
      id: `sensor-${index}`,
      title: "Sensor Health Warning",
      message: `${sensor.location || `Sensor ${index + 1}`} reports ${sensor.sensor_status}.`
    });
  });

  if (!apiError && faultySensors.length === 0) {
    notifications.push({
      id: "system",
      title: "System Status",
      message: "No sensor faults are currently reported by the backend."
    });
  }

  // NAVIGATION

  const handleNavigation = item => {
    setActiveNav(item.name);
    setMobileSidebarOpen(false);

    document.getElementById(item.id)?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  };

  // DASHBOARD CARDS

  const trafficCards = [
    {
      title: "Total Vehicles",
      value: loading ? "..." : totalVehicles.toLocaleString(),
      subtitle: "Vehicles monitored",
      icon: CarFront,
      color: "cyan",
      status: "LIVE"
    },
    {
      title: "Intersections Monitored",
      value: loading ? "..." : totalIntersections,
      subtitle: "Locations reporting data",
      icon: TrafficCone,
      color: "green",
      status: "ACTIVE"
    },
    {
      title: "Congested Roads",
      value: loading ? "..." : congestedRoads,
      subtitle: "Require attention",
      icon: AlertTriangle,
      color: "orange",
      status: "WARNING"
    },
    {
      title: "Sensor Health",
      value: loading ? "..." : `${sensorHealth}%`,
      subtitle: "Sensor reliability",
      icon: Activity,
      color: "purple",
      status: "MONITORING"
    }
  ];
  
// USER-FRIENDLY TRAFFIC PREDICTION

const predictionResult = estimates?.results?.[0];

const predictionLevel =
  predictionResult?.congestion_level || "UNKNOWN";

const predictionSpeed = predictionResult?.current_speed;

const predictionConfidence = predictionResult?.confidence;

const predictionInfo = {
  LOW: {
    label: "Smooth Traffic",
    color: "#22c55e",
    icon: "🟢",
    message: "Traffic is flowing smoothly. Normal travel is recommended.",
    action: "You can proceed with your journey."
  },
  MODERATE: {
    label: "Moderate Traffic",
    color: "#eab308",
    icon: "🟡",
    message: "Some traffic buildup has been detected.",
    action: "Allow some additional travel time."
  },
  HIGH: {
    label: "Heavy Traffic",
    color: "#f97316",
    icon: "🟠",
    message: "Traffic congestion is affecting road movement.",
    action: "Consider checking alternative routes."
  },
  UNKNOWN: {
    label: "Traffic Information Unavailable",
    color: "#94a3b8",
    icon: "⚪",
    message: "Reliable traffic information is currently unavailable.",
    action: "Try refreshing the traffic information."
  }
};

const currentPrediction =
  predictionInfo[predictionLevel] || predictionInfo.UNKNOWN;


  return (
    <div className="app-container">

      {/* SIDEBAR */}

      <aside className={`sidebar ${mobileSidebarOpen ? "sidebar-open" : ""}`}>

        <div className="brand">
          <div className="brand-icon">
            <Navigation size={25} />
          </div>

          <div>
            <h2>Intelli<span>Traffic</span></h2>
            <p>SMART CITY SYSTEM</p>
          </div>

          <button
            className="mobile-menu"
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="nav-label">MAIN MENU</div>

        <nav className="navigation">
          {navigation.map(item => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activeNav === item.name ? "active" : ""
                }`}
                onClick={() => handleNavigation(item)}
                type="button"
              >
                <Icon size={19} />
                <span>{item.name}</span>

                {item.name === "Fault Detection" && faultySensors.length > 0 && (
                  <span className="nav-alert">
                    {faultySensors.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">

          <div className="system-card">
            <div className="system-icon">
              <Wifi size={18} />
            </div>

            <div>
              <h4>System Status</h4>
              <p>
                <span className="online-dot"></span>
                {apiError ? "Disconnected" : "Operational"}
              </p>
            </div>
          </div>

          <button
            className="nav-item"
            type="button"
            onClick={() => setShowSettings(true)}
          >
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <div className="profile">
            <div className="profile-avatar">IT</div>
            <div>
              <h4>Traffic Admin</h4>
              <p>System Administrator</p>
            </div>
          </div>

        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">

        {/* TOPBAR */}

        <header className="topbar">

          <div className="breadcrumb">
            <button
              className="mobile-menu"
              onClick={() => setMobileSidebarOpen(true)}
              type="button"
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <span>IntelliTraffic</span>
            <span className="separator">/</span>
            <strong>{activeNav}</strong>
          </div>

          <div className="topbar-right">

            <div className="live-status">
              <span className="online-dot"></span>
              {apiError ? "BACKEND OFFLINE" : "SYSTEM ONLINE"}
            </div>

            <button
              className="icon-button"
              type="button"
              title="Search destination"
              onClick={() => {
                destinationInputRef.current?.focus();
                destinationInputRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "center"
                });
              }}
            >
              <Search size={19} />
            </button>

            <button
              className="icon-button notification"
              type="button"
              title="Notifications"
              onClick={() => setShowNotifications(!showNotifications)}
            >
              <Bell size={19} />
              {notifications.length > 0 && <span></span>}
            </button>

            <button
              className="icon-button"
              type="button"
              title="Refresh dashboard"
              onClick={fetchDashboardData}
            >
              <RefreshCw size={17} />
            </button>

            <div className="date-display">
              <Clock size={16} />
              <span>
                {lastUpdated
                  ? lastUpdated.toLocaleTimeString()
                  : "Connecting..."}
              </span>
            </div>

          </div>
        </header>

        {/* NOTIFICATIONS */}

        {showNotifications && (
          <div className="notification-panel">

            <div className="notification-heading">
              <h3>System Notifications</h3>

              <button
                type="button"
                onClick={() => setShowNotifications(false)}
              >
                <X size={17} />
              </button>
            </div>

            {notifications.map(notification => (
              <div className="notification-item" key={notification.id}>
                <strong>{notification.title}</strong>
                <p>{notification.message}</p>
              </div>
            ))}

          </div>
        )}

        {/* DASHBOARD BODY */}

        <div className="dashboard-body">

          {apiError && (
            <div className="api-error">
              ⚠️ {apiError}
            </div>
          )}

          {/* WELCOME */}

          <section className="welcome-section" id="dashboard-home">

            <div>
              <div className="eyebrow">
                <span></span>
                INTELLIGENT TRAFFIC MANAGEMENT
              </div>

              <h1>Traffic Command Center</h1>

              <p>
                Monitor, analyze and optimize urban traffic
                through intelligent automation.
              </p>
            </div>

            <button
              className="location-button"
              onClick={detectCurrentLocation}
              type="button"
            >
              <Navigation size={17} />
              {currentLocation
                ? "Location Detected"
                : "Use My Current Location"}
              <ChevronDown size={16} />
            </button>

          </section>

          {locationStatus && (
            <p className="location-status">
              {locationStatus}
            </p>
          )}

          {/* ROUTE SEARCH */}

          <section className="route-search-section">

            <input
              ref={destinationInputRef}
              type="text"
              placeholder="Enter your destination..."
              value={destination}
              onChange={e => setDestination(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") handleFindRoute();
              }}
            />

            <button
              className="location-button"
              type="button"
              onClick={handleFindRoute}
              disabled={routeLoading}
            >
              <Navigation size={17} />
              {routeLoading ? "Finding Route..." : "Find Route"}
            </button>

            <button
              type="button"
              className="emergency-button"
              disabled={!recommendedRoutes.length}
              onClick={() => {
                setEmergencyMode(!emergencyMode);
                setSelectedRouteIndex(0);
              }}
            >
              <Siren size={17} />
              {emergencyMode ? "Emergency Mode Active" : "Emergency Mode"}
            </button>

          </section>

          {routeError && (
            <p className="route-error">{routeError}</p>
          )}

          {/* ROUTE RESULTS */}

          {recommendedRoutes.length > 0 && (
            <section className="route-results">

              <h2>Recommended Traffic Routes</h2>

              {recommendedRoutes.map((route, index) => {
                const summary = route.summary || {};

                return (
                  <button
                    type="button"
                    key={index}
                    className={`route-card ${
                      selectedRouteIndex === index ? "selected" : ""
                    }`}
                    onClick={() => setSelectedRouteIndex(index)}
                  >
                    <h3>
                      {index === 0
                        ? "⭐ Fastest Available Route"
                        : `Alternative Route ${index}`}
                    </h3>

                    <p>
                      Distance:{" "}
                      {summary.lengthInMeters != null
                        ? `${(summary.lengthInMeters / 1000).toFixed(2)} km`
                        : "Unknown"}
                    </p>

                    <p>
                      Estimated Time:{" "}
                      {summary.travelTimeInSeconds != null
                        ? `${Math.ceil(summary.travelTimeInSeconds / 60)} minutes`
                        : "Unknown"}
                    </p>

                    <p>
                      Traffic Delay:{" "}
                      {summary.trafficDelayInSeconds != null
                        ? `${Math.ceil(summary.trafficDelayInSeconds / 60)} minutes`
                        : "Unknown"}
                    </p>
                  </button>
                );
              })}

            </section>
          )}

          {/* STATISTICS */}

          <section className="stats-grid" id="analytics-section">

            {trafficCards.map(card => {
              const Icon = card.icon;

              return (
                <div className="stat-card" key={card.title}>

                  <div className="stat-top">
                    <div className={`stat-icon ${card.color}`}>
                      <Icon size={21} />
                    </div>

                    <span className={`status-tag ${card.color}`}>
                      {card.status}
                    </span>
                  </div>

                  <p className="stat-title">{card.title}</p>

                  <div className="stat-value-row">
                    <h2>{card.value}</h2>
                    <ArrowUpRight size={19} />
                  </div>

                  <p className="stat-subtitle">{card.subtitle}</p>

                </div>
              );
            })}

          </section>

          {/* MAP AND TRAFFIC CONDITIONS */}

          <section className="monitoring-section">

            <div className="map-panel" id="live-map-section">

              <div className="panel-header">
                <div>
                  <h2>Live Traffic Overview</h2>
                  <p>Dynamic route monitoring</p>
                </div>

                <div className="map-live">
                  <span className="online-dot"></span>
                  LIVE
                </div>
              </div>

              <div className="real-map">
                <TrafficMap
                  currentLocation={currentLocation}
                  recommendedRoutes={recommendedRoutes}
                  selectedRouteIndex={selectedRouteIndex}
                  emergencyMode={emergencyMode}
                   onSelectedRoutePointsChange={setSelectedRoutePoints}
                />
              </div>

            </div>

            <div className="traffic-panel">

              <div className="panel-header">
                <div>
                  <h2>Traffic Conditions</h2>
                  <p>Backend traffic monitoring data</p>
                </div>

                <Gauge size={21} className="panel-icon" />
              </div>

              {[
                {
                  name: "Normal Traffic",
                  description: "Roads flowing smoothly",
                  count: trafficCounts.normal,
                  icon: CircleCheck,
                  type: "normal"
                },
                {
                  name: "Moderate Traffic",
                  description: "Some traffic buildup",
                  count: trafficCounts.moderate,
                  icon: Activity,
                  type: "moderate"
                },
                {
                  name: "Heavy Traffic",
                  description: "High vehicle density",
                  count: trafficCounts.heavy,
                  icon: AlertTriangle,
                  type: "heavy"
                },
                {
                  name: "Critical Congestion",
                  description: "Immediate attention",
                  count: trafficCounts.critical,
                  icon: Siren,
                  type: "critical"
                }
              ].map(condition => {
                const Icon = condition.icon;

                return (
                  <div className="traffic-condition" key={condition.type}>

                    <div className={`condition-icon ${condition.type}`}>
                      <Icon size={19} />
                    </div>

                    <div className="condition-details">
                      <h4>{condition.name}</h4>
                      <p>{condition.description}</p>
                    </div>

                    <span className="condition-count">
                      {condition.count}
                    </span>

                  </div>
                );
              })}

              <div className="traffic-summary">
                <div className="summary-icon">
                  <Zap size={18} />
                </div>

                <div>
                  <h4>Intelligent Monitoring</h4>
                  <p>
                    {loading
                      ? "Fetching traffic information..."
                      : `${totalIntersections} intersections reporting data.`}
                  </p>
                </div>
              </div>

            </div>

          </section>

          {/* SIGNAL MANAGEMENT AND SENSOR MONITORING */}

          <section className="bottom-grid">

  {/* SIGNAL MANAGEMENT */}

  <div className="bottom-card" id="signal-section">

    <div className="panel-header">
      <div>
        <h2>Signal Management</h2>
        <p>Traffic signal monitoring overview</p>
      </div>

      <TrafficCone size={21} className="panel-icon" />
    </div>

    <div className="signal-plan-list">

  {/* ROUTE TRAFFIC LOADING */}

  {routeTrafficLoading && (

    <p className="no-signal-data">
      Fetching real-time traffic along your selected route...
    </p>

  )}

  {/* ROUTE TRAFFIC ERROR */}

  {!routeTrafficLoading && routeTrafficError && (

    <p className="no-signal-data">
      {routeTrafficError}
    </p>

  )}

  {/* ROUTE TRAFFIC RESULTS */}

  {!routeTrafficLoading &&
   !routeTrafficError &&
   routeTrafficData?.traffic_points?.length > 0 && (

    <>
      <p style={{
        fontSize: "12px",
        marginBottom: "15px",
        color: "#16a34a"
      }}>
        Real-time traffic along your selected route ·
        TomTom Traffic API
      </p>

      {routeTrafficData.traffic_points.map((point, index) => (

        <div
          className="signal-plan-item"
          key={`${point.latitude}-${point.longitude}-${index}`}
        >

          <div className="signal-plan-heading">

            <h3>
              Route Traffic Point {point.route_point}
            </h3>

            <span className="signal-optimized">
              {point.traffic_status || point.congestion_level}
            </span>

          </div>

          <div className="signal-details-grid">

            <div>
              <span>Current Speed</span>
              <strong>
                {point.current_speed != null
                  ? `${point.current_speed} km/h`
                  : "Unavailable"}
              </strong>
            </div>

            <div>
              <span>Free Flow Speed</span>
              <strong>
                {point.free_flow_speed != null
                  ? `${point.free_flow_speed} km/h`
                  : "Unavailable"}
              </strong>
            </div>

            <div>
              <span>Congestion</span>
              <strong>
                {point.congestion_level || "UNKNOWN"}
              </strong>
            </div>

            <div>
              <span>Road Closure</span>
              <strong>
                {point.road_closure === true
                  ? "Yes"
                  : point.road_closure === false
                    ? "No"
                    : "Unknown"}
              </strong>
            </div>

            <div>
              <span>Latitude</span>
              <strong>{point.latitude}</strong>
            </div>

            <div>
              <span>Longitude</span>
              <strong>{point.longitude}</strong>
            </div>

          </div>

          <span className="healthy-label">
            <CircleCheck size={14} />
            TomTom traffic information retrieved
          </span>

        </div>

      ))}

    </>

  )}

  {/* NO ROUTE SELECTED */}

  {!routeTrafficLoading &&
   !routeTrafficError &&
   !routeTrafficData &&
   selectedRoutePoints.length < 2 && (

    <p className="no-signal-data">
      Detect your location and search for a destination
      to view route-specific traffic information.
    </p>

  )}

  {/* NO TRAFFIC RESULTS */}

  {!routeTrafficLoading &&
   !routeTrafficError &&
   routeTrafficData &&
   routeTrafficData.traffic_points?.length === 0 && (

    <p className="no-signal-data">
      No traffic information is currently available for this route.
    </p>

  )}

</div>

  </div>


  {/* SENSOR MONITORING */}

  <div className="bottom-card" id="sensor-section">

    <div className="panel-header">
      <div>
        <h2>Sensor Network</h2>
        <p>Connected monitoring devices</p>
      </div>

      <Radio size={21} className="panel-icon" />
    </div>

    <div className="sensor-overview">

      <div className="sensor-percentage">
        {loading ? "..." : `${sensorHealth}%`}
      </div>

      <div>
        <h3>Sensor Reliability</h3>

        <p>
          {healthySensors} of {sensorData.length} sensors healthy
        </p>

        <span className="healthy-label">
          <CircleCheck size={14} />
          Sensor monitoring
        </span>
      </div>

    </div>

  </div>

</section>

          {/* FAULT DETECTION */}

          <section
            className="bottom-card"
            id="fault-section"
            style={{ marginTop: "20px" }}
          >

            <div className="panel-header">
              <div>
                <h2>Fault Detection</h2>
                <p>Sensor health and fault information</p>
              </div>

              <ShieldAlert size={21} className="panel-icon" />
            </div>

            {sensorData.length === 0 ? (
              <p>
                {loading
                  ? "Loading sensor information..."
                  : "No sensor information available."}
              </p>
            ) : faultySensors.length === 0 ? (
              <p className="healthy-label">
                <CircleCheck size={16} />
                No sensor faults reported by the backend.
              </p>
            ) : (
              faultySensors.map((sensor, index) => (
                <div className="traffic-condition" key={index}>

                  <div className="condition-icon critical">
                    <AlertTriangle size={19} />
                  </div>

                  <div className="condition-details">
                    <h4>
                      {sensor.location || `Sensor ${index + 1}`}
                    </h4>

                    <p>Sensor status: {sensor.sensor_status}</p>
                  </div>

                  <span className="condition-count">
                    FAULT
                  </span>

                </div>
              ))
            )}

          </section>

          {/* INTERSECTION MONITORING */}

<section className="bottom-card" style={{ marginTop: "20px" }}>

  <div className="panel-header">
    <div>
      <h2>Intersection Monitoring</h2>
      <p>Real-time traffic at your current location</p>
    </div>

    <Activity size={21} className="panel-icon" />
  </div>

  {!currentLocation && (
    <p>
      Detect your current location to monitor nearby traffic.
    </p>
  )}

  {locationTrafficLoading && (
    <p>Fetching real-time traffic information...</p>
  )}

  {locationTrafficError && (
    <p>{locationTrafficError}</p>
  )}

  {!locationTrafficLoading &&
   !locationTrafficError &&
   currentLocationTraffic && (

    <div className="traffic-condition">

      <div className="condition-icon moderate">
        <CarFront size={19} />
      </div>

      <div className="condition-details">

        <h4>Your Current Location</h4>

        <p>
          Latitude: {currentLocation.latitude.toFixed(5)}
        </p>

        <p>
          Longitude: {currentLocation.longitude.toFixed(5)}
        </p>

        <p>
          Current Speed: {
            currentLocationTraffic.traffic_data?.current_speed ?? "Unavailable"
          } km/h
        </p>

        <p>
          Free Flow Speed: {
            currentLocationTraffic.traffic_data?.free_flow_speed ?? "Unavailable"
          } km/h
        </p>

      </div>

      <span className="condition-count">
        LIVE
      </span>

    </div>

  )}

</section>

          ```jsx
{/* TRAFFIC PREDICTION */}

<section
  className="bottom-card"
  id="prediction-section"
  style={{ marginTop: "20px" }}
>

  <div className="panel-header">
    <div>
      <h2>Traffic Prediction & Insights</h2>
      <p>Understand current road conditions before travelling</p>
    </div>

    <BrainCircuit size={21} className="panel-icon" />
  </div>

  {loading ? (

    <p>Analysing traffic conditions...</p>

  ) : predictionResult ? (

    <div style={{ padding: "15px 0" }}>

      {/* MAIN TRAFFIC STATUS */}

      <div style={{
        padding: "22px",
        borderRadius: "12px",
        background: "rgba(255,255,255,0.04)",
        borderLeft: `5px solid ${currentPrediction.color}`,
        marginBottom: "20px"
      }}>

        <span style={{ fontSize: "14px", color: "#94a3b8" }}>
          CURRENT TRAFFIC CONDITION
        </span>

        <h2 style={{
          color: currentPrediction.color,
          marginTop: "10px",
          fontSize: "25px"
        }}>
          {currentPrediction.icon} {currentPrediction.label}
        </h2>

        <p style={{ marginTop: "10px", lineHeight: "1.6" }}>
          {currentPrediction.message}
        </p>

      </div>

      {/* TRAFFIC INFORMATION */}

      <div className="signal-details-grid">

        <div>
          <span>Location</span>
          <strong>
            {predictionResult.intersection || "Monitored Junction"}
          </strong>
        </div>

        <div>
          <span>Current Speed</span>
          <strong>
            {predictionSpeed != null
              ? `${predictionSpeed} km/h`
              : "Unavailable"}
          </strong>
        </div>

        <div>
          <span>Normal Road Speed</span>
          <strong>
            {predictionResult.free_flow_speed != null
              ? `${predictionResult.free_flow_speed} km/h`
              : "Unavailable"}
          </strong>
        </div>

        <div>
          <span>Data Source</span>
          <strong>TomTom Live Traffic</strong>
        </div>

      </div>

      {/* COMMUTER RECOMMENDATION */}

      <div className="traffic-summary" style={{ marginTop: "20px" }}>

        <div className="summary-icon">
          <Navigation size={18} />
        </div>

        <div>
          <h4>Our Recommendation</h4>

          <p>{currentPrediction.action}</p>
        </div>

      </div>

      {/* DATA RELIABILITY */}

      <p style={{
        fontSize: "12px",
        color: "#94a3b8",
        marginTop: "15px"
      }}>
        Data confidence: {
          predictionConfidence != null
            ? `${Math.round(predictionConfidence * 100)}%`
            : "Not available"
        }
        {" · "}
        Source: TomTom Real-Time Traffic API
      </p>

      <p style={{
        fontSize: "12px",
        color: "#94a3b8",
        marginTop: "8px"
      }}>
        This assessment describes current traffic conditions.
        Future traffic forecasting requires historical traffic data.
      </p>

    </div>

  ) : (

    <p>No traffic information is currently available.</p>

  )}

</section>


          {/* FOOTER */}

          <footer className="dashboard-footer">
            <span>INTELLITRAFFIC © 2026</span>
            <span>
              Intelligent Traffic Monitoring & Management System
            </span>
          </footer>

        </div>
      </main>

      {/* SETTINGS MODAL */}

      {showSettings && (
        <div
          className="modal-overlay"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="settings-modal"
            onClick={e => e.stopPropagation()}
          >

            <div className="settings-heading">
              <h2>System Settings</h2>

              <button
                type="button"
                onClick={() => setShowSettings(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="settings-option">
              <div>
                <h4>Automatic Data Refresh</h4>
                <p>Refresh dashboard data every five seconds.</p>
              </div>

              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={e => setAutoRefresh(e.target.checked)}
              />
            </div>

            <div className="settings-option">
              <div>
                <h4>Sound Alerts Preference</h4>
                <p>Store your sound alert preference.</p>
              </div>

              <input
                type="checkbox"
                checked={soundAlerts}
                onChange={e => setSoundAlerts(e.target.checked)}
              />
            </div>

            <button
              className="location-button"
              type="button"
              onClick={() => {
                setShowSettings(false);
                fetchDashboardData();
              }}
            >
              Save and Refresh
            </button>

          </div>
        </div>
      )}

      {/* MOBILE SIDEBAR BACKDROP */}

      {mobileSidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

    </div>
  );
}

export default App;