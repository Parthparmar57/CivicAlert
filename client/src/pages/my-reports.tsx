import { useQuery } from "@tanstack/react-query";
import IssueCard from "@/components/issue-card";
import IssueDetailModal from "@/components/issue-detail-modal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, FileText, Clock, CheckCircle, AlertCircle } from "lucide-react";
import { useState } from "react";
import { useGeolocation } from "@/hooks/use-geolocation";
import type { IssueWithReporter } from "@shared/schema";

export default function MyReports() {
  const [selectedIssue, setSelectedIssue] = useState<IssueWithReporter | null>(null);
  const { location } = useGeolocation();

  const { data: issues = [], isLoading } = useQuery({
    queryKey: ['/api/user/issues'],
  });

  const { data: supportedIssues = [] } = useQuery({
    queryKey: ['/api/user/supported-issues'],
  });

  const statusCounts = issues.reduce((acc, issue) => {
    acc[issue.status] = (acc[issue.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'reported':
        return <AlertCircle className="h-5 w-5 text-status-reported" />;
      case 'in_progress':
        return <Clock className="h-5 w-5 text-status-progress" />;
      case 'resolved':
        return <CheckCircle className="h-5 w-5 text-status-resolved" />;
      default:
        return <FileText className="h-5 w-5 text-slate-400" />;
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

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-civic-blue" />
            <p className="text-slate-600">Loading your reports...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900 mb-2">My Reports</h1>
          <p className="text-slate-600">Track the status of issues you've reported to the community.</p>
        </div>

        {/* Status Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Reports</CardTitle>
              <FileText className="h-4 w-4 text-slate-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{issues.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Reported</CardTitle>
              {getStatusIcon('reported')}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{statusCounts.reported || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">In Progress</CardTitle>
              {getStatusIcon('in_progress')}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{statusCounts.in_progress || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Resolved</CardTitle>
              {getStatusIcon('resolved')}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{statusCounts.resolved || 0}</div>
            </CardContent>
          </Card>
        </div>

        {/* Issues List */}
        <Card>
          <CardHeader>
            <CardTitle>Your Reported Issues</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {issues.length === 0 ? (
              <div className="p-8 text-center">
                <FileText className="h-12 w-12 mx-auto mb-4 text-slate-400" />
                <h3 className="text-lg font-medium text-slate-900 mb-2">No Reports Yet</h3>
                <p className="text-slate-600">
                  You haven't reported any issues yet. Start by reporting an issue in your neighborhood.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {issues.map((issue) => (
                  <IssueCard
                    key={issue.id}
                    issue={issue}
                    onClick={() => setSelectedIssue(issue)}
                    isSupported={supportedIssues.includes(issue.id)}
                    userLocation={location}
                    showReporter={false}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Issue Detail Modal */}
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
