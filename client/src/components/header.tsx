import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MapPin, Plus } from "lucide-react";
import { useState } from "react";
import ReportModal from "./report-modal";
import { useGeolocation } from "@/hooks/use-geolocation";

export default function Header() {
  const [location] = useLocation();
  const [showReportModal, setShowReportModal] = useState(false);
  const { location: userLocation } = useGeolocation();

  const isActive = (path: string) => location === path;

  return (
    <>
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Link href="/">
                  <h1 className="text-xl font-bold text-civic-blue cursor-pointer">
                    <i className="fas fa-city mr-2"></i>CivicTrack
                  </h1>
                </Link>
              </div>
              <nav className="hidden md:ml-8 md:flex space-x-8">
                <Link href="/" className={`${
                  isActive('/') 
                    ? 'text-civic-blue border-b-2 border-civic-blue' 
                    : 'text-slate-500 hover:text-slate-700'
                } px-1 pt-1 pb-4 text-sm font-medium transition-colors`}>
                  Dashboard
                </Link>
                <Link href="/my-reports" className={`${
                  isActive('/my-reports') 
                    ? 'text-civic-blue border-b-2 border-civic-blue' 
                    : 'text-slate-500 hover:text-slate-700'
                } px-1 pt-1 pb-4 text-sm font-medium transition-colors`}>
                  My Reports
                </Link>
                <Link href="/admin" className={`${
                  isActive('/admin') 
                    ? 'text-civic-blue border-b-2 border-civic-blue' 
                    : 'text-slate-500 hover:text-slate-700'
                } px-1 pt-1 pb-4 text-sm font-medium transition-colors`}>
                  Admin
                </Link>
              </nav>
            </div>
            <div className="flex items-center space-x-4">
              {/* Location Indicator */}
              <div className="hidden sm:flex items-center text-sm text-slate-600">
                <MapPin className="h-4 w-4 mr-1 text-civic-blue" />
                <span>
                  {userLocation ? "Current Location" : "Location Unknown"}
                </span>
              </div>
              
              {/* Report Issue Button */}
              <Button 
                onClick={() => setShowReportModal(true)}
                className="bg-civic-blue hover:bg-blue-700 text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Report Issue
              </Button>
              
              {/* User Menu */}
              <Avatar className="h-8 w-8">
                <AvatarImage src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=32&h=32" />
                <AvatarFallback>DU</AvatarFallback>
              </Avatar>
            </div>
          </div>
        </div>
      </header>

      <ReportModal 
        open={showReportModal} 
        onOpenChange={setShowReportModal}
        userLocation={userLocation}
      />
    </>
  );
}
