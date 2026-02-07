'use client';

import L from "leaflet";
import { MapContainer, TileLayer, LayersControl, GeoJSON } from "react-leaflet";
import type { GeoJSON as GeoJSONType } from "geojson";
import { useEffect, useState } from "react";

const { Overlay } = LayersControl;

type Props = {
  density: number;
};

export default function Map({ density }: Props) {
  const center: [number, number] = [49.2827, -123.1207];

  const [parcels, setParcels] = useState<GeoJSONType | null>(null);
  const [pipes, setPipes] = useState<GeoJSONType | null>(null);
  const [schools, setSchools] = useState<GeoJSONType | null>(null);
  const [transit, setTransit] = useState<GeoJSONType | null>(null);

  useEffect(() => {
    async function loadData() {
      const parcelsRes: Response = await fetch("/data/mock-parcels.geojson");
      const pipesRes: Response = await fetch("/data/mock-pipes.geojson");
      const schoolsRes: Response = await fetch("/data/mock-schools.geojson");
      const transitRes: Response = await fetch("/data/mock-transit.geojson");

      const parcelsJson: unknown = await parcelsRes.json();
      const pipesJson: unknown = await pipesRes.json();
      const schoolsJson: unknown = await schoolsRes.json();
      const transitJson: unknown = await transitRes.json();

      setParcels(parcelsJson as GeoJSONType);
      setPipes(pipesJson as GeoJSONType);
      setSchools(schoolsJson as GeoJSONType);
      setTransit(transitJson as GeoJSONType);
    }

    loadData();
  }, []);

  // This component will re-render when density changes
  const ParcelLayer = () => {
    if (!parcels) return null;

    // Calculate fiscal impact - NOW IT CAPTURES THE CURRENT DENSITY
    const calculateFiscalImpact = (feature: any) => {
      const lotSize = feature.properties.lot_size_m2;
      const pipeAge = feature.properties.pipe_age || 30;
      const schoolDistance = feature.properties.school_distance_m || 500;
      
      // REVENUE
      const buildableArea = lotSize * 0.7;
      const totalUnits = Math.floor((buildableArea * density) / 80);
      const revenuePerUnit = 3500;
      const totalRevenue = totalUnits * revenuePerUnit;
      
      // COSTS
      let pipeCost = 0;
      if (pipeAge > 50) {
        const replacementCost = 150000;
        pipeCost = replacementCost / 50 / Math.max(totalUnits, 1);
      } else {
        pipeCost = 50;
      }
      
      let schoolCost = 0;
      const childrenPerUnit = 0.3;
      const totalChildren = totalUnits * childrenPerUnit;
      if (totalChildren > 10 && schoolDistance > 800) {
        schoolCost = 200000 / Math.max(totalUnits, 1);
      }
      
      let electricalCost = 0;
      if (density >= 8 && totalUnits > 50) {
        const transformerCost = 250000;
        electricalCost = transformerCost / 30 / Math.max(totalUnits, 1);
      } else {
        electricalCost = 100;
      }
      
      let transitCost = 200;
      if (feature.properties.near_transit) {
        transitCost = 100;
      }
      
      const totalCosts = (pipeCost + schoolCost + electricalCost + transitCost) * totalUnits;
      const netImpact = totalRevenue - totalCosts;
      
      return {
        totalUnits,
        totalRevenue,
        pipeCost: pipeCost * totalUnits,
        schoolCost: schoolCost * totalUnits,
        electricalCost: electricalCost * totalUnits,
        transitCost: transitCost * totalUnits,
        totalCosts,
        netImpact
      };
    };

    const parcelStyle = (feature: any) => {
      const { netImpact } = calculateFiscalImpact(feature);
      
      let fillColor;
      if (netImpact > 10000) fillColor = "#1a9850";
      else if (netImpact > 0) fillColor = "#66bd63";
      else if (netImpact > -5000) fillColor = "#fdae61";
      else fillColor = "#d73027";
      
      return {
        color: "#555555",
        weight: 1,
        fillColor,
        fillOpacity: 0.7
      };
    };

    const onEachParcel = (feature: any, layer: L.Layer) => {
      const calc = calculateFiscalImpact(feature);
      
      const popupContent = `
        <div style="min-width: 200px">
          <strong>Parcel ${feature.properties.parcel_id}</strong><br/>
          <small>Lot Size: ${feature.properties.lot_size_m2} m²</small><br/>
          <small>Density: ${density} stories</small>
          <hr style="margin: 8px 0"/>
          <strong>Units:</strong> ${calc.totalUnits}<br/>
          <hr style="margin: 8px 0"/>
          <strong style="color: green">Revenue:</strong> $${calc.totalRevenue.toLocaleString()}/yr<br/>
          <hr style="margin: 8px 0"/>
          <strong style="color: red">Costs:</strong><br/>
          <small>
          • Pipes: $${calc.pipeCost.toLocaleString()}/yr<br/>
          • Schools: $${calc.schoolCost.toLocaleString()}/yr<br/>
          • Electrical: $${calc.electricalCost.toLocaleString()}/yr<br/>
          • Transit: $${calc.transitCost.toLocaleString()}/yr<br/>
          </small>
          <strong>Total: $${calc.totalCosts.toLocaleString()}/yr</strong>
          <hr style="margin: 8px 0"/>
          <strong style="color: ${calc.netImpact > 0 ? 'green' : 'red'}">
            Net Impact: $${calc.netImpact.toLocaleString()}/yr
          </strong>
        </div>
      `;
      
      layer.bindPopup(popupContent);
    };

    return (
      <GeoJSON
        data={parcels}
        style={parcelStyle}
        onEachFeature={onEachParcel}
      />
    );
  };

  return (
    <MapContainer
      center={center}
      zoom={15}
      style={{ height: "100%", width: "100%" }}
      key={density}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />

      <LayersControl position="topright">
        <Overlay checked name="Parcels (cost shading)">
          <ParcelLayer />
        </Overlay>

        <Overlay name="Water & Sewer Pipes">
          {pipes && (
            <GeoJSON
              data={pipes}
              style={(feature) => ({
                color:
                  feature?.properties &&
                  (feature.properties as any).system === "Water"
                    ? "#33a02c"
                    : "#b2df8a",
                weight: 3
              })}
            />
          )}
        </Overlay>

        <Overlay name="Schools & Daycares">
          {schools && (
            <GeoJSON
              data={schools}
              pointToLayer={(_feature, latlng) =>
                L.circleMarker(latlng, {
                  radius: 6,
                  color: "#ff7f00",
                  fillColor: "#fdbf6f",
                  fillOpacity: 0.9
                })
              }
            />
          )}
        </Overlay>

        <Overlay name="Transit">
          {transit && (
            <GeoJSON
              data={transit}
              style={(feature) => ({
                color:
                  feature?.properties &&
                  (feature.properties as any).type === "Stop"
                    ? "#6a3d9a"
                    : "#cab2d6",
                weight: 3
              })}
              pointToLayer={(_feature, latlng) =>
                L.circleMarker(latlng, {
                  radius: 5,
                  color: "#6a3d9a",
                  fillColor: "#cab2d6",
                  fillOpacity: 0.9
                })
              }
            />
          )}
        </Overlay>
      </LayersControl>
    </MapContainer>
  );
}
