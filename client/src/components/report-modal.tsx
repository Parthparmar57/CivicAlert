import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { insertIssueSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { Camera, MapPin, X } from "lucide-react";
import { z } from "zod";

const reportFormSchema = insertIssueSchema.extend({
  photos: z.any().optional(),
});

interface ReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userLocation: { latitude: number; longitude: number } | null;
}

export default function ReportModal({ open, onOpenChange, userLocation }: ReportModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof reportFormSchema>>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "roads",
      latitude: userLocation?.latitude || 0,
      longitude: userLocation?.longitude || 0,
      address: "",
      isAnonymous: false,
    },
  });

  const reportMutation = useMutation({
    mutationFn: async (data: z.infer<typeof reportFormSchema>) => {
      const formData = new FormData();
      
      // Add form fields
      Object.entries(data).forEach(([key, value]) => {
        if (key !== 'photos' && value !== undefined) {
          formData.append(key, String(value));
        }
      });
      
      // Add photo files
      photoFiles.forEach((file) => {
        formData.append('photos', file);
      });

      const response = await fetch('/api/issues', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to create issue');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/issues'] });
      queryClient.invalidateQueries({ queryKey: ['/api/user/issues'] });
      toast({
        title: "Issue Reported",
        description: "Your issue has been successfully reported to the community.",
      });
      onOpenChange(false);
      form.reset();
      setSelectedCategory(null);
      setPhotoFiles([]);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to report the issue. Please try again.",
        variant: "destructive",
      });
    },
  });

  const categories = [
    { id: "roads", icon: "🛣️", label: "Roads" },
    { id: "lighting", icon: "💡", label: "Lighting" },
    { id: "water", icon: "💧", label: "Water Supply" },
    { id: "cleanliness", icon: "🗑️", label: "Cleanliness" },
    { id: "safety", icon: "🛡️", label: "Public Safety" },
    { id: "obstructions", icon: "⚠️", label: "Obstructions" },
  ];

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (photoFiles.length + files.length > 3) {
      toast({
        title: "Too many photos",
        description: "You can upload a maximum of 3 photos.",
        variant: "destructive",
      });
      return;
    }
    setPhotoFiles(prev => [...prev, ...files]);
  };

  const removePhoto = (index: number) => {
    setPhotoFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          form.setValue('latitude', position.coords.latitude);
          form.setValue('longitude', position.coords.longitude);
          toast({
            title: "Location Updated",
            description: "Current location has been set for this report.",
          });
        },
        () => {
          toast({
            title: "Location Error",
            description: "Unable to get your current location.",
            variant: "destructive",
          });
        }
      );
    }
  };

  const onSubmit = (data: z.infer<typeof reportFormSchema>) => {
    if (!selectedCategory) {
      toast({
        title: "Category Required",
        description: "Please select an issue category.",
        variant: "destructive",
      });
      return;
    }

    reportMutation.mutate({
      ...data,
      category: selectedCategory as any,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Report New Issue</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Category Selection */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Issue Category *
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setSelectedCategory(category.id)}
                    className={`p-3 border-2 rounded-lg text-center transition-colors ${
                      selectedCategory === category.id
                        ? 'border-civic-blue bg-blue-50'
                        : 'border-slate-200 hover:border-civic-blue hover:bg-blue-50'
                    }`}
                  >
                    <div className="text-xl mb-2">{category.icon}</div>
                    <div className="text-sm font-medium">{category.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Title */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Issue Title *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Brief description of the issue"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Provide additional details about the issue..."
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Address */}
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location *</FormLabel>
                  <FormControl>
                    <div className="flex space-x-2">
                      <Input
                        placeholder="Street address or description"
                        className="flex-1"
                        {...field}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={getCurrentLocation}
                        disabled={!navigator.geolocation}
                      >
                        <MapPin className="h-4 w-4 mr-2" />
                        Use Current
                      </Button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Photo Upload */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Photos (up to 3)
              </label>
              
              {photoFiles.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {photoFiles.map((file, index) => (
                    <div key={index} className="relative">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`Upload ${index + 1}`}
                        className="w-full h-20 object-cover rounded"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {photoFiles.length < 3 && (
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center">
                  <Camera className="h-8 w-8 mx-auto mb-2 text-slate-400" />
                  <p className="text-sm text-slate-600 mb-1">
                    Click to upload photos or drag and drop
                  </p>
                  <p className="text-xs text-slate-500">PNG, JPG up to 10MB each</p>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Options */}
            <div className="border-t border-slate-200 pt-6">
              <div className="flex items-center justify-between">
                <FormField
                  control={form.control}
                  name="isAnonymous"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Report anonymously</FormLabel>
                        <p className="text-xs text-slate-500">
                          Your name will not be displayed publicly
                        </p>
                      </div>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Submit Buttons */}
            <div className="flex space-x-3 pt-6">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-civic-blue hover:bg-blue-700"
                disabled={reportMutation.isPending}
              >
                {reportMutation.isPending ? "Submitting..." : "Submit Report"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
