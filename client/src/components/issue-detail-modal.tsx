import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { Heart, MapPin, User, Flag, Share, Navigation, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { calculateDistance } from "@/lib/distance";
import type { IssueWithReporter } from "@shared/schema";

interface IssueDetailModalProps {
  issue: IssueWithReporter | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSupported: boolean;
  userLocation: { latitude: number; longitude: number } | null;
}

export default function IssueDetailModal({ 
  issue, 
  open, 
  onOpenChange, 
  isSupported,
  userLocation 
}: IssueDetailModalProps) {
  const { toast } = useToast();

  const supportMutation = useMutation({
    mutationFn: () => 
      isSupported 
        ? apiRequest('DELETE', `/api/issues/${issue?.id}/support`)
        : apiRequest('POST', `/api/issues/${issue?.id}/support`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/issues'] });
      queryClient.invalidateQueries({ queryKey: ['/api/user/supported-issues'] });
      toast({
        title: isSupported ? "Support Removed" : "Issue Supported",
        description: isSupported 
          ? "You no longer support this issue." 
          : "Thank you for supporting this issue!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update your support. Please try again.",
        variant: "destructive",
      });
    },
  });

  const flagMutation = useMutation({
    mutationFn: (reason?: string) => 
      apiRequest('POST', `/api/issues/${issue?.id}/flag`, { reason }),
    onSuccess: () => {
      toast({
        title: "Issue Flagged",
        description: "Thank you for helping keep our community safe. This issue has been flagged for review.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to flag the issue. Please try again.",
        variant: "destructive",
      });
    },
  });

  if (!issue) return null;

  const distance = userLocation 
    ? calculateDistance(
        userLocation.latitude, 
        userLocation.longitude, 
        issue.latitude, 
        issue.longitude
      )
    : null;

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

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: issue.title,
        text: issue.description || '',
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast({
        title: "Link Copied",
        description: "Issue link has been copied to your clipboard.",
      });
    }
  };

  const handleDirections = () => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${issue.latitude},${issue.longitude}`;
    window.open(url, '_blank');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <DialogTitle className="text-xl">{issue.title}</DialogTitle>
                <Badge className={`${getStatusColor(issue.status)} text-white`}>
                  {issue.status.replace('_', ' ')}
                </Badge>
              </div>
              <div className="flex items-center space-x-4 text-sm text-slate-600">
                <span className="flex items-center space-x-1">
                  <span>{getCategoryIcon(issue.category)}</span>
                  <span className="capitalize">
                    {issue.category === 'safety' ? 'Public Safety' : issue.category}
                  </span>
                </span>
                <span className="flex items-center space-x-1">
                  <MapPin className="h-4 w-4" />
                  <span>{issue.address}</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Clock className="h-4 w-4" />
                  <span>Reported {formatDistanceToNow(new Date(issue.createdAt), { addSuffix: true })}</span>
                </span>
              </div>
            </div>
          </div>
        </DialogHeader>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Photos */}
          <div>
            <h3 className="text-lg font-medium text-slate-900 mb-3">Photos</h3>
            {issue.photos && issue.photos.length > 0 ? (
              <div className="space-y-3">
                <img 
                  src={issue.photos[0]} 
                  alt={issue.title}
                  className="w-full h-48 object-cover rounded-lg"
                />
                {issue.photos.slice(1).map((photo, index) => (
                  <img 
                    key={index}
                    src={photo} 
                    alt={`${issue.title} ${index + 2}`}
                    className="w-full h-24 object-cover rounded-lg"
                  />
                ))}
              </div>
            ) : (
              <div className="w-full h-48 bg-slate-100 rounded-lg flex items-center justify-center">
                <span className="text-4xl">{getCategoryIcon(issue.category)}</span>
              </div>
            )}
          </div>
          
          {/* Details */}
          <div>
            <h3 className="text-lg font-medium text-slate-900 mb-3">Details</h3>
            <div className="space-y-4">
              {issue.description && (
                <div>
                  <h4 className="text-sm font-medium text-slate-700">Description</h4>
                  <p className="text-sm text-slate-600 mt-1">{issue.description}</p>
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium text-slate-700">Reported By</h4>
                  <p className="text-sm text-slate-600 mt-1">
                    {issue.isAnonymous ? 'Anonymous' : issue.reporter?.username || 'Unknown'}
                  </p>
                </div>
                {distance && (
                  <div>
                    <h4 className="text-sm font-medium text-slate-700">Distance</h4>
                    <p className="text-sm text-slate-600 mt-1">{distance.toFixed(1)} km away</p>
                  </div>
                )}
              </div>
              
              <div>
                <h4 className="text-sm font-medium text-slate-700">Support</h4>
                <div className="flex items-center space-x-4 mt-2">
                  <button 
                    onClick={() => supportMutation.mutate()}
                    disabled={supportMutation.isPending}
                    className="flex items-center space-x-1 text-sm text-slate-600 hover:text-civic-blue transition-colors"
                  >
                    <Heart className={`h-4 w-4 ${isSupported ? 'fill-red-500 text-red-500' : ''}`} />
                    <span>{issue.supporters} supporters</span>
                  </button>
                  <button 
                    onClick={() => flagMutation.mutate()}
                    disabled={flagMutation.isPending}
                    className="flex items-center space-x-1 text-sm text-slate-600 hover:text-alert-red transition-colors"
                  >
                    <Flag className="h-4 w-4" />
                    <span>Flag as inappropriate</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Status History */}
        <div className="mt-8 border-t border-slate-200 pt-6">
          <h3 className="text-lg font-medium text-slate-900 mb-4">Status History</h3>
          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <div className={`w-2 h-2 rounded-full mt-2 ${
                issue.status === 'reported' ? 'bg-status-reported' : 'bg-slate-300'
              }`} />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-slate-900">Issue Reported</h4>
                  <span className="text-xs text-slate-500">
                    {formatDistanceToNow(new Date(issue.createdAt), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1">Initial report submitted by community member</p>
              </div>
            </div>
            
            <div className={`flex items-start space-x-3 ${
              issue.status === 'in_progress' ? '' : 'opacity-50'
            }`}>
              <div className={`w-2 h-2 rounded-full mt-2 ${
                issue.status === 'in_progress' ? 'bg-status-progress' : 'bg-slate-300'
              }`} />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-slate-900">Under Review</h4>
                  <span className="text-xs text-slate-500">
                    {issue.status === 'in_progress' ? 'In Progress' : 'Pending'}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1">Municipal team will assess the issue</p>
              </div>
            </div>
            
            <div className={`flex items-start space-x-3 ${
              issue.status === 'resolved' ? '' : 'opacity-30'
            }`}>
              <div className={`w-2 h-2 rounded-full mt-2 ${
                issue.status === 'resolved' ? 'bg-status-resolved' : 'bg-slate-300'
              }`} />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-slate-900">Resolved</h4>
                  <span className="text-xs text-slate-500">
                    {issue.status === 'resolved' ? 'Complete' : 'Pending'}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1">Issue fixed and marked as complete</p>
              </div>
            </div>
          </div>
        </div>
        
        {/* Actions */}
        <div className="mt-6 pt-6 border-t border-slate-200">
          <div className="flex space-x-3">
            <Button 
              onClick={() => supportMutation.mutate()}
              disabled={supportMutation.isPending}
              className="bg-civic-blue hover:bg-blue-700"
            >
              <Heart className={`h-4 w-4 mr-2 ${isSupported ? 'fill-current' : ''}`} />
              {isSupported ? 'Remove Support' : 'Support This Issue'}
            </Button>
            <Button 
              variant="outline" 
              onClick={handleShare}
            >
              <Share className="h-4 w-4 mr-2" />
              Share
            </Button>
            <Button 
              variant="outline" 
              onClick={handleDirections}
            >
              <Navigation className="h-4 w-4 mr-2" />
              Get Directions
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
