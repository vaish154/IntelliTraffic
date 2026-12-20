import { useEffect } from "react";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap
} from "react-leaflet";

import L from "leaflet";

import "leaflet/dist/leaflet.css";


// USER LOCATION ICON

const userLocationIcon = L.divIcon({
  className: "user-location-marker",
  html: `
    <div style="
      width:18px;
      height:18px;
      background:#2563eb;
      border:4px solid white;
      border-radius:50%;
      box-shadow:0 0 15px #2563eb;
    "></div>
  `,
  iconSize: [26, 26],
  iconAnchor: [13, 13]
});


// DESTINATION ICON

const destinationIcon = L.divIcon({
  className: "destination-marker",
  html: `
    <div style="
      width:20px;
      height:20px;
      background:#dc2626;
      border:4px solid white;
      border-radius:50%;
      box-shadow:0 0 15px #dc2626;
    "></div>
  `,
  iconSize: [28, 28],
  iconAnchor: [14, 14]
});


// MAP MOVEMENT

function RouteFitter({
  currentLocation,
  recommendedRoutes,
  selectedRouteIndex
}) {

  const map = useMap();

  useEffect(() => {

    const selectedRoute =
      recommendedRoutes?.[selectedRouteIndex];

    if (selectedRoute) {

      const points = selectedRoute.legs?.flatMap(
        leg => (leg.points || []).map(point => [
          point.latitude,
          point.longitude
        ])
      ) || [];

      if (points.length > 0) {

        map.fitBounds(points, {
          padding: [50, 50],
          maxZoom: 16
        });

        return;
      }
    }

    if (currentLocation) {

      map.flyTo(
        [
          currentLocation.latitude,
          currentLocation.longitude
        ],
        15
      );

    }

  }, [
    currentLocation,
    recommendedRoutes,
    selectedRouteIndex,
    map
  ]);

  return null;
}


// MAIN MAP COMPONENT

function TrafficMap({
  currentLocation,
  recommendedRoutes = [],
  selectedRouteIndex = 0,
  emergencyMode,
  onSelectedRoutePointsChange
}) {

  const selectedRoute =
    recommendedRoutes[selectedRouteIndex];


  // EXTRACT ROUTE COORDINATES

  const getRouteCoordinates = (route) => {

    return route?.legs?.flatMap(
      leg => (leg.points || []).map(point => [
        point.latitude,
        point.longitude
      ])
    ) || [];

  };


  // SELECTED ROUTE COORDINATES

  const selectedCoordinates =
    getRouteCoordinates(selectedRoute);


  // SEND SELECTED ROUTE TO APP.JSX

  useEffect(() => {

    const routePoints = selectedCoordinates.map(
      point => ({
        latitude: point[0],
        longitude: point[1]
      })
    );

    if (onSelectedRoutePointsChange) {

      onSelectedRoutePointsChange(routePoints);

    }

  }, [
    selectedRoute,
    selectedRouteIndex,
    onSelectedRoutePointsChange
  ]);


  // DESTINATION COORDINATES

  const destinationPosition =
    selectedCoordinates.length > 0
      ? selectedCoordinates[selectedCoordinates.length - 1]
      : null;


  const routeColors = [
    "#16a34a",
    "#2563eb",
    "#f97316"
  ];


  return (

    <div className="traffic-map-container">

      <div style={{
        padding: "12px",
        display: "flex",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "10px"
      }}>

        <div>

          <strong>Dynamic Traffic Route Map</strong>

          <p style={{
            fontSize: "12px",
            margin: "4px 0"
          }}>

            {recommendedRoutes.length > 0
              ? `${recommendedRoutes.length} routes calculated`
              : "Search for a destination to calculate routes"}

          </p>

        </div>

        <span style={{
          color: "#16a34a",
          fontSize: "12px"
        }}>

          ● ROUTE MONITORING

        </span>

      </div>


      {/* MAP */}

      <MapContainer

        center={[20.5937, 78.9629]}

        zoom={5}

        style={{
          height: "430px",
          width: "100%",
          borderRadius: "12px"
        }}

      >

        <TileLayer

          attribution='&copy; OpenStreetMap contributors'

          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"

        />


        {/* AUTOMATIC MAP MOVEMENT */}

        <RouteFitter

          currentLocation={currentLocation}

          recommendedRoutes={recommendedRoutes}

          selectedRouteIndex={selectedRouteIndex}

        />


        {/* USER CURRENT LOCATION */}

        {currentLocation && (

          <Marker

            position={[
              currentLocation.latitude,
              currentLocation.longitude
            ]}

            icon={userLocationIcon}

          >

            <Popup>

              <strong>Your Current Location</strong>

            </Popup>

          </Marker>

        )}


        {/* DESTINATION MARKER */}

        {destinationPosition && (

          <Marker

            position={destinationPosition}

            icon={destinationIcon}

          >

            <Popup>

              <strong>Destination</strong>

            </Popup>

          </Marker>

        )}


        {/* DYNAMIC ROUTES */}

        {recommendedRoutes.map((route, index) => {

          const coordinates =
            getRouteCoordinates(route);

          if (coordinates.length === 0) {
            return null;
          }

          const isSelected =
            index === selectedRouteIndex;

          return (

            <Polyline

              key={`route-${index}`}

              positions={coordinates}

              pathOptions={{

                color: emergencyMode
                  ? (isSelected ? "#16a34a" : "#94a3b8")
                  : routeColors[index] || "#64748b",

                weight: isSelected ? 8 : 5,

                opacity: isSelected ? 1 : 0.65

              }}

            />

          );

        })}

      </MapContainer>


      {/* MAP LEGEND */}

      <div className="map-legend">

        <strong>Map Legend</strong>

        <span>🔵 Your Current Location</span>

        <span>🔴 Destination</span>

        <span>🟢 Recommended Route</span>

        <span>🔵 Alternative Route</span>

      </div>

    </div>

  );

}


export default TrafficMap;