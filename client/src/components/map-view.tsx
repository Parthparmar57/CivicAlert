import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { IssueWithReporter } from "@shared/schema";

// Fix for default markers in production
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface MapViewProps {
  center: [number, number];
  issues: IssueWithReporter[];
  onIssueClick: (issue: IssueWithReporter) => void;
  radius: number;
}

export default function MapView({ center, issues, onIssueClick, radius }: MapViewProps) {
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialize map
    mapRef.current = L.map(containerRef.current).setView(center, 13);

    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(mapRef.current);

    // Initialize layers
    markersRef.current = L.layerGroup().addTo(mapRef.current);
    
    // Add user location marker
    userMarkerRef.current = L.marker(center, {
      icon: L.divIcon({
        className: 'custom-marker',
        html: '<div class="user-location-pin"></div>',
        iconSize: [16, 16],
        iconAnchor: [8, 8]
      })
    }).addTo(mapRef.current);

    // Add radius circle
    radiusCircleRef.current = L.circle(center, {
      radius: radius * 1000, // Convert km to meters
      fillColor: 'hsl(217, 91%, 60%)',
      fillOpacity: 0.1,
      color: 'hsl(217, 91%, 60%)',
      weight: 2,
      dashArray: '5, 5'
    }).addTo(mapRef.current);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update center when location changes
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView(center, 13);
      
      if (userMarkerRef.current) {
        userMarkerRef.current.setLatLng(center);
      }
      
      if (radiusCircleRef.current) {
        radiusCircleRef.current.setLatLng(center);
      }
    }
  }, [center]);

  // Update radius circle
  useEffect(() => {
    if (radiusCircleRef.current) {
      radiusCircleRef.current.setRadius(radius * 1000);
    }
  }, [radius]);

  // Update issue markers
  useEffect(() => {
    if (!markersRef.current) return;

    markersRef.current.clearLayers();

    issues.forEach((issue) => {
      const statusColor = getStatusColor(issue.status);
      const categoryIcon = getCategoryIcon(issue.category);

      const marker = L.marker([issue.latitude, issue.longitude], {
        icon: L.divIcon({
          className: 'custom-marker',
          html: `<div class="issue-pin ${statusColor}" data-issue-id="${issue.id}">
                   <i class="fas ${categoryIcon}"></i>
                 </div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        })
      });

      marker.on('click', () => onIssueClick(issue));

      marker.bindPopup(`
        <div class="p-2">
          <h4 class="font-semibold text-sm mb-1">${issue.title}</h4>
          <p class="text-xs text-slate-600 mb-2">${issue.description || 'No description'}</p>
          <div class="flex items-center justify-between text-xs">
            <span class="capitalize">${issue.category}</span>
            <span class="capitalize ${getStatusTextColor(issue.status)}">${issue.status.replace('_', ' ')}</span>
          </div>
        </div>
      `);

      markersRef.current?.addLayer(marker);
    });
  }, [issues, onIssueClick]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'reported':
        return 'bg-status-reported';
      case 'in_progress':
        return 'bg-status-progress';
      case 'resolved':
        return 'bg-status-resolved';
      default:
        return 'bg-slate-500';
    }
  };

  const getStatusTextColor = (status: string) => {
    switch (status) {
      case 'reported':
        return 'text-status-reported';
      case 'in_progress':
        return 'text-status-progress';
      case 'resolved':
        return 'text-status-resolved';
      default:
        return 'text-slate-500';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'roads':
        return 'fa-road';
      case 'lighting':
        return 'fa-lightbulb';
      case 'water':
        return 'fa-tint';
      case 'cleanliness':
        return 'fa-trash';
      case 'safety':
        return 'fa-shield-alt';
      case 'obstructions':
        return 'fa-exclamation-triangle';
      default:
        return 'fa-map-marker';
    }
  };

  return (
    <div ref={containerRef} className="w-full h-full rounded-lg" />
  );
}
