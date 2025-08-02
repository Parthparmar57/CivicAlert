import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Flag, ClipboardList, CheckCircle, AlertTriangle } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import type { IssueWithReporter } from "@shared/schema";

export default function Admin() {
  const { toast } = useToast();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['/api/admin/stats'],
  });

  const { data: flaggedIssues = [], isLoading: flaggedLoading } = useQuery({
    queryKey: ['/api/admin/issues/flagged'],
  });

  const hideIssueMutation = useMutation({
    mutationFn: (issueId: string) => apiRequest('PATCH', `/api/admin/issues/${issueId}/hide`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/issues/flagged'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      toast({
        title: "Issue Hidden",
        description: "The flagged issue has been hidden from public view.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to hide the issue. Please try again.",
        variant: "destructive",
      });
    },
  });

  const getCategoryIcon = (category: string) => {
    const iconMap: Record<string, string> = {
      roads: "🛣️",
      lighting: "💡",
      water: "💧",
      cleanliness: "🗑️",
      safety: "🛡️",
      obstructions: "⚠️",
    };
    return iconMap[category] || "📋";
  };

  const getStatusBadgeVariant = (status: string) => {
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

  if (statsLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-civic-blue" />
            <p className="text-slate-600">Loading admin dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="border-l-4 border-civic-blue pl-4 mb-8">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Admin Dashboard</h1>
        <p className="text-slate-600">Manage reports, view analytics, and moderate content</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Issues</CardTitle>
            <ClipboardList className="h-4 w-4 text-civic-blue" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.total || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Flagged Reports</CardTitle>
            <Flag className="h-4 w-4 text-status-progress" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.flagged || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resolved Today</CardTitle>
            <CheckCircle className="h-4 w-4 text-status-resolved" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.resolvedToday || 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Issues by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(stats?.byCategory || {}).map(([category, count]) => (
                <div key={category} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-lg">{getCategoryIcon(category)}</span>
                    <span className="text-sm font-medium capitalize">
                      {category === 'safety' ? 'Public Safety' : category}
                    </span>
                  </div>
                  <span className="text-sm text-slate-600">{count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Issues by Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(stats?.byStatus || {}).map(([status, count]) => (
                <div key={status} className="flex items-center justify-between">
                  <Badge variant={getStatusBadgeVariant(status)} className="capitalize">
                    {status.replace('_', ' ')}
                  </Badge>
                  <span className="text-sm text-slate-600">{count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Flagged Reports Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Flag className="h-5 w-5 text-status-progress" />
            <span>Flagged Reports Pending Review</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {flaggedLoading ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="h-6 w-6 animate-spin text-civic-blue" />
            </div>
          ) : flaggedIssues.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle className="h-12 w-12 mx-auto mb-4 text-status-resolved" />
              <h3 className="text-lg font-medium text-slate-900 mb-2">No Flagged Reports</h3>
              <p className="text-slate-600">All reports have been reviewed. Great job!</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Issue</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Flags</TableHead>
                  <TableHead>Reported</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {flaggedIssues.map((issue: IssueWithReporter) => (
                  <TableRow key={issue.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium text-slate-900">{issue.title}</div>
                        <div className="text-sm text-slate-500">ID: #{issue.id.slice(0, 8)}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <span>{getCategoryIcon(issue.category)}</span>
                        <span className="capitalize">
                          {issue.category === 'safety' ? 'Public Safety' : issue.category}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="destructive" className="bg-alert-red">
                        {issue.flagCount} flags
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {formatDistanceToNow(new Date(issue.createdAt), { addSuffix: true })}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-status-resolved hover:text-green-700"
                          disabled
                        >
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-alert-red hover:text-red-700"
                          onClick={() => hideIssueMutation.mutate(issue.id)}
                          disabled={hideIssueMutation.isPending}
                        >
                          {hideIssueMutation.isPending ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            "Hide"
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
