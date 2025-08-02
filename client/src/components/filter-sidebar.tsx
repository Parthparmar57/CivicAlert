import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { MapIcon, List } from "lucide-react";

interface FilterSidebarProps {
  filters: {
    radius: number;
    status: string[];
    category: string[];
  };
  onFilterChange: (filters: Partial<FilterSidebarProps["filters"]>) => void;
  viewMode: "map" | "list";
  onViewModeChange: (mode: "map" | "list") => void;
  issueStats: {
    total: number;
    byStatus: Record<string, number>;
    byCategory: Record<string, number>;
  };
}

export default function FilterSidebar({ 
  filters, 
  onFilterChange, 
  viewMode, 
  onViewModeChange,
  issueStats 
}: FilterSidebarProps) {
  const statusOptions = [
    { value: "reported", label: "Reported", color: "bg-status-reported" },
    { value: "in_progress", label: "In Progress", color: "bg-status-progress" },
    { value: "resolved", label: "Resolved", color: "bg-status-resolved" },
  ];

  const categoryOptions = [
    { value: "roads", icon: "🛣️", label: "Roads" },
    { value: "lighting", icon: "💡", label: "Lighting" },
    { value: "water", icon: "💧", label: "Water Supply" },
    { value: "cleanliness", icon: "🗑️", label: "Cleanliness" },
    { value: "safety", icon: "🛡️", label: "Public Safety" },
    { value: "obstructions", icon: "⚠️", label: "Obstructions" },
  ];

  const handleStatusChange = (status: string, checked: boolean) => {
    const newStatus = checked 
      ? [...filters.status, status]
      : filters.status.filter(s => s !== status);
    onFilterChange({ status: newStatus });
  };

  const handleCategoryChange = (category: string, checked: boolean) => {
    const newCategory = checked 
      ? [...filters.category, category]
      : filters.category.filter(c => c !== category);
    onFilterChange({ category: newCategory });
  };

  const clearAllFilters = () => {
    onFilterChange({ status: [], category: [] });
  };

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Filters</h3>
        
        {/* View Toggle */}
        <div className="mb-6">
          <label className="text-sm font-medium text-slate-700 mb-2 block">View Mode</label>
          <div className="flex bg-slate-100 rounded-lg p-1">
            <button
              onClick={() => onViewModeChange("map")}
              className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                viewMode === "map"
                  ? "bg-white text-civic-blue shadow-sm"
                  : "text-slate-600"
              }`}
            >
              <MapIcon className="h-4 w-4 mr-2 inline" />
              Map
            </button>
            <button
              onClick={() => onViewModeChange("list")}
              className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                viewMode === "list"
                  ? "bg-white text-civic-blue shadow-sm"
                  : "text-slate-600"
              }`}
            >
              <List className="h-4 w-4 mr-2 inline" />
              List
            </button>
          </div>
        </div>

        {/* Distance Filter */}
        <div className="mb-6">
          <label className="text-sm font-medium text-slate-700 mb-2 block">Distance</label>
          <Select 
            value={filters.radius.toString()} 
            onValueChange={(value) => onFilterChange({ radius: parseInt(value) })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1 km radius</SelectItem>
              <SelectItem value="3">3 km radius</SelectItem>
              <SelectItem value="5">5 km radius</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Status Filter */}
        <div className="mb-6">
          <label className="text-sm font-medium text-slate-700 mb-2 block">Status</label>
          <div className="space-y-2">
            <label className="flex items-center">
              <Checkbox
                checked={filters.status.length === 0}
                onCheckedChange={(checked) => {
                  if (checked) {
                    onFilterChange({ status: [] });
                  }
                }}
              />
              <span className="ml-2 text-sm text-slate-600">All Status</span>
            </label>
            {statusOptions.map((option) => (
              <label key={option.value} className="flex items-center">
                <Checkbox
                  checked={filters.status.includes(option.value)}
                  onCheckedChange={(checked) => 
                    handleStatusChange(option.value, checked as boolean)
                  }
                />
                <span className="ml-2 text-sm text-slate-600">{option.label}</span>
                <span className={`ml-auto ${option.color} text-white text-xs px-2 py-1 rounded-full`}>
                  {issueStats.byStatus[option.value] || 0}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Category Filter */}
        <div className="mb-6">
          <label className="text-sm font-medium text-slate-700 mb-2 block">Categories</label>
          <div className="space-y-2">
            <label className="flex items-center">
              <Checkbox
                checked={filters.category.length === 0}
                onCheckedChange={(checked) => {
                  if (checked) {
                    onFilterChange({ category: [] });
                  }
                }}
              />
              <span className="ml-2 text-sm text-slate-600">All Categories</span>
            </label>
            {categoryOptions.map((option) => (
              <label key={option.value} className="flex items-center">
                <Checkbox
                  checked={filters.category.includes(option.value)}
                  onCheckedChange={(checked) => 
                    handleCategoryChange(option.value, checked as boolean)
                  }
                />
                <span className="ml-2 mr-2 text-slate-400">{option.icon}</span>
                <span className="text-sm text-slate-600">{option.label}</span>
                <span className="ml-auto text-xs text-slate-500">
                  {issueStats.byCategory[option.value] || 0}
                </span>
              </label>
            ))}
          </div>
        </div>

        <Button 
          variant="outline" 
          className="w-full" 
          onClick={clearAllFilters}
        >
          Clear All Filters
        </Button>
      </CardContent>
    </Card>
  );
}
