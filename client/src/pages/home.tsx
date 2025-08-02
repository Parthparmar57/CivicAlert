import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import MapView from "@/components/map-view";
import FilterSidebar from "@/components/filter-sidebar";
import IssueCard from "@/components/issue-card";
import ReportModal from "@/components/report-modal";
import IssueDetailModal from "@/components/issue-detail-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useGeolocation } from "@/hooks/use-geolocation";
import { MapPin, List, Loader2, RefreshCw } from "lucide-react";
import type { IssueWithReporter } from "@shared/schema";

export default function Home() {
  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<IssueWithReporter | null>(null);
  const [filters, setFilters] = useState({
    radius: 3,
    status: [] as string[],
    category: [] as string[],
  });
  const [sortBy, setSortBy] = useState("date");

  const { location, loading: locationLoading, error: locationError, getCurrentLocation } = useGeolocation();

  const { data: issues = [], isLoading, refetch } = useQuery({
    queryKey: ['/api/issues', location?.latitude, location?.longitude, filters.radius, filters.status, filters.category],
    enabled: !!location,
    staleTime: 30000, // 30 seconds
  });

  const { data: supportedIssues = [] } = useQuery({
    queryKey: ['/api/user/supported-issues'],
  });

  const handleFilterChange = (newFilters: Partial<typeof filters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  const sortedIssues = [...issues].sort((a, b) => {
    switch (sortBy) {
      case "distance":
        // Would need distance calculation here
        return 0;
      case "priority":
        return b.supporters - a.supporters;
      case "date":
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  if (locationLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-civic-blue" />
            <p className="text-slate-600">Getting your location...</p>
          </div>
        </div>
      </div>
    );
  }

  if (locationError) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Card>
          <CardContent className="pt-6 text-center">
            <MapPin className="h-8 w-8 mx-auto mb-4 text-alert-red" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Location Access Required</h3>
            <p className="text-slate-600 mb-4">
              CivicTrack needs your location to show nearby issues. Please enable location access or enter your location manually.
            </p>
            <Button onClick={getCurrentLocation} className="bg-civic-blue hover:bg-blue-700">
              <MapPin className="h-4 w-4 mr-2" />
              Enable Location
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Filter Sidebar */}
          <div className="lg:col-span-1">
            <FilterSidebar
              filters={filters}
              onFilterChange={handleFilterChange}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              issueStats={{
                total: issues.length,
                byStatus: issues.reduce((acc, issue) => {
                  acc[issue.status] = (acc[issue.status] || 0) + 1;
                  return acc;
                }, {} as Record<string, number>),
                byCategory: issues.reduce((acc, issue) => {
                  acc[issue.category] = (acc[issue.category] || 0) + 1;
                  return acc;
                }, {} as Record<string, number>),
              }}
            />
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {viewMode === "map" ? (
              /* Map View */
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 mb-6">
                <div className="p-4 border-b border-slate-200">
                  <div className="flex justify-between items-center">
                    <h2 className="text-lg font-semibold text-slate-900">Local Issues Map</h2>
                    <div className="flex items-center space-x-2 text-sm text-slate-600">
                      <span>Showing {issues.length} issues within {filters.radius}km</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => refetch()}
                        disabled={isLoading}
                      >
                        <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                      </Button>
                    </div>
                  </div>
                </div>
                
                <div className="h-96">
                  <MapView
                    center={location ? [location.latitude, location.longitude] : [37.7749, -122.4194]}
                    issues={issues}
                    onIssueClick={setSelectedIssue}
                    radius={filters.radius}
                  />
                </div>
              </div>
            ) : null}

            {/* Recent Issues List */}
            <div className="bg-white rounded-lg shadow-sm border border-slate-200">
              <div className="p-4 border-b border-slate-200">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold text-slate-900">
                    {viewMode === "map" ? "Recent Issues" : "All Issues"}
                  </h2>
                  <div className="flex items-center space-x-2">
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className="w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="date">Sort by Date</SelectItem>
                        <SelectItem value="distance">Sort by Distance</SelectItem>
                        <SelectItem value="priority">Sort by Priority</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              
              <div className="divide-y divide-slate-200">
                {isLoading ? (
                  <div className="p-8 text-center">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-civic-blue" />
                    <p className="text-slate-600">Loading issues...</p>
                  </div>
                ) : sortedIssues.length === 0 ? (
                  <div className="p-8 text-center">
                    <List className="h-8 w-8 mx-auto mb-4 text-slate-400" />
                    <h3 className="text-lg font-medium text-slate-900 mb-2">No Issues Found</h3>
                    <p className="text-slate-600">
                      No issues reported in your area yet. Be the first to report an issue!
                    </p>
                  </div>
                ) : (
                  sortedIssues.map((issue) => (
                    <IssueCard
                      key={issue.id}
                      issue={issue}
                      onClick={() => setSelectedIssue(issue)}
                      isSupported={supportedIssues.includes(issue.id)}
                      userLocation={location}
                    />
                  ))
                )}
              </div>
              
              {sortedIssues.length > 0 && (
                <div className="p-4 border-t border-slate-200">
                  <Button variant="ghost" className="w-full text-civic-blue hover:text-blue-700">
                    Load More Issues
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <ReportModal
        open={showReportModal}
        onOpenChange={setShowReportModal}
        userLocation={location}
      />

      <IssueDetailModal
        issue={selectedIssue}
        open={!!selectedIssue}
        onOpenChange={(open) => !open && setSelectedIssue(null)}
        isSupported={selectedIssue ? supportedIssues.includes(selectedIssue.id) : false}
        userLocation={location}
      />
    </>
  );
}
