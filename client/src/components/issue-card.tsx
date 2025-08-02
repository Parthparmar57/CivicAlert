import { Badge } from "@/components/ui/badge";
import { Heart, MapPin, User, Flag } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { calculateDistance } from "@/lib/distance";
import type { IssueWithReporter } from "@shared/schema";

interface IssueCardProps {
  issue: IssueWithReporter;
  onClick: () => void;
  isSupported: boolean;
  userLocation: { latitude: number; longitude: number } | null;
  showReporter?: boolean;
}

export default function IssueCard({ 
  issue, 
  onClick, 
  isSupported, 
  userLocation,
  showReporter = true 
}: IssueCardProps) {
  const distance = userLocation 
    ? calculateDistance(
        userLocation.latitude, 
        userLocation.longitude, 
        issue.latitude, 
        issue.longitude
      )
    : null;

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'reported':
        return 'secondary';
      case 'in_progress':
        return 'default';
      case 'resolved':
        return 'outline';
      default:
        return 'secondary';
    }
  };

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

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'roads':
        return '🛣️';
      case 'lighting':
        return '💡';
      case 'water':
        return '💧';
      case 'cleanliness':
        return '🗑️';
      case 'safety':
        return '🛡️';
      case 'obstructions':
        return '⚠️';
      default:
        return '📋';
    }
  };

  return (
    <div 
      className="p-4 hover:bg-slate-50 cursor-pointer transition-colors"
      onClick={onClick}
    >
      <div className="flex items-start space-x-4">
        {/* Issue Photo */}
        {issue.photos && issue.photos.length > 0 ? (
          <img 
            src={issue.photos[0]} 
            alt={issue.title}
            className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
          />
        ) : (
          <div className="w-16 h-16 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
            <span className="text-2xl">{getCategoryIcon(issue.category)}</span>
          </div>
        )}
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-medium text-slate-900 truncate">
                {issue.title}
              </h3>
              <Badge 
                variant={getStatusVariant(issue.status)}
                className={`${getStatusColor(issue.status)} text-white text-xs`}
              >
                {issue.status.replace('_', ' ')}
              </Badge>
            </div>
            <span className="text-xs text-slate-500 flex-shrink-0">
              {formatDistanceToNow(new Date(issue.createdAt), { addSuffix: true })}
            </span>
          </div>
          
          {issue.description && (
            <p className="text-sm text-slate-600 mb-2 line-clamp-2">
              {issue.description}
            </p>
          )}
          
          <div className="flex items-center space-x-4 text-xs text-slate-500">
            <span className="flex items-center space-x-1">
              <span>{getCategoryIcon(issue.category)}</span>
              <span className="capitalize">
                {issue.category === 'safety' ? 'Public Safety' : issue.category}
              </span>
            </span>
            
            {distance && (
              <span className="flex items-center space-x-1">
                <MapPin className="h-3 w-3" />
                <span>{distance.toFixed(1)} km away</span>
              </span>
            )}
            
            {showReporter && (
              <span className="flex items-center space-x-1">
                <User className="h-3 w-3" />
                <span>
                  {issue.isAnonymous ? 'Anonymous' : issue.reporter?.username || 'Unknown'}
                </span>
              </span>
            )}
            
            <span className="flex items-center space-x-1">
              <Heart className={`h-3 w-3 ${isSupported ? 'fill-red-500 text-red-500' : ''}`} />
              <span>{issue.supporters} supporters</span>
            </span>

            {issue.flagCount > 0 && (
              <span className="flex items-center space-x-1 text-alert-red">
                <Flag className="h-3 w-3" />
                <span>{issue.flagCount} flags</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
