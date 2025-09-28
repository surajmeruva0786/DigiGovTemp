import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { insertComplaintSchema } from '@shared/schema';
import { FileText, Plus, MapPin, Calendar, User, AlertTriangle, Clock, CheckCircle, X } from 'lucide-react';
import { z } from 'zod';

const complaintFormSchema = insertComplaintSchema.omit({ userId: true });
type ComplaintForm = z.infer<typeof complaintFormSchema>;

export default function Complaints() {
  const [showNewComplaint, setShowNewComplaint] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: complaints, isLoading } = useQuery({
    queryKey: ['/api/complaints'],
    select: (data) => data.complaints
  });

  const form = useForm<ComplaintForm>({
    resolver: zodResolver(complaintFormSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'other',
      priority: 'medium',
      location: {
        address: '',
        city: '',
        state: ''
      },
      attachments: []
    }
  });

  const createComplaintMutation = useMutation({
    mutationFn: async (data: ComplaintForm) => {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (key === 'location') {
          formData.append(key, JSON.stringify(value));
        } else if (key === 'attachments') {
          // Handle file attachments if needed
        } else {
          formData.append(key, value as string);
        }
      });
      
      const response = await apiRequest('POST', '/api/complaints', data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Complaint Filed',
        description: 'Your complaint has been submitted successfully'
      });
      queryClient.invalidateQueries({ queryKey: ['/api/complaints'] });
      setShowNewComplaint(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to File Complaint',
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  const onSubmit = (data: ComplaintForm) => {
    createComplaintMutation.mutate(data);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'water': return '💧';
      case 'electricity': return '⚡';
      case 'roads': return '🛣️';
      case 'sanitation': return '🧹';
      case 'public_transport': return '🚌';
      case 'healthcare': return '🏥';
      case 'education': return '🎓';
      default: return '📋';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'resolved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'in_progress': return <AlertTriangle className="h-4 w-4" />;
      case 'resolved': return <CheckCircle className="h-4 w-4" />;
      case 'rejected': return <X className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Complaints</h1>
            <p className="text-muted-foreground">File and track your public service complaints</p>
          </div>
          
          <Dialog open={showNewComplaint} onOpenChange={setShowNewComplaint}>
            <DialogTrigger asChild>
              <Button className="bg-government-complaints hover:bg-government-complaints/90" data-testid="button-new-complaint">
                <Plus className="mr-2 h-4 w-4" />
                File New Complaint
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>File New Complaint</DialogTitle>
                <DialogDescription>
                  Describe your issue in detail. We'll assign it to the appropriate department.
                </DialogDescription>
              </DialogHeader>
              
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Complaint Title</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Brief description of the issue" data-testid="input-complaint-title" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-complaint-category">
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="water">Water Supply</SelectItem>
                              <SelectItem value="electricity">Electricity</SelectItem>
                              <SelectItem value="roads">Roads & Infrastructure</SelectItem>
                              <SelectItem value="sanitation">Sanitation</SelectItem>
                              <SelectItem value="public_transport">Public Transport</SelectItem>
                              <SelectItem value="healthcare">Healthcare</SelectItem>
                              <SelectItem value="education">Education</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="priority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Priority</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-complaint-priority">
                                <SelectValue placeholder="Select priority" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="low">Low</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="high">High</SelectItem>
                              <SelectItem value="urgent">Urgent</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Detailed Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            {...field} 
                            placeholder="Provide detailed information about the issue..." 
                            rows={4}
                            data-testid="textarea-complaint-description"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="space-y-4">
                    <h4 className="font-medium">Location Details</h4>
                    <FormField
                      control={form.control}
                      name="location.address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Address</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter the address where the issue is located" data-testid="input-complaint-address" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="location.city"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>City</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="City" data-testid="input-complaint-city" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="location.state"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>State</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="State" data-testid="input-complaint-state" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setShowNewComplaint(false)}
                      data-testid="button-cancel-complaint"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createComplaintMutation.isPending}
                      data-testid="button-submit-complaint"
                    >
                      {createComplaintMutation.isPending ? 'Filing...' : 'File Complaint'}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Complaints List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Loading complaints...</p>
            </div>
          ) : complaints?.length > 0 ? (
            complaints.map((complaint: any) => (
              <Card key={complaint.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-2xl">{getCategoryIcon(complaint.category)}</span>
                        <div>
                          <h3 className="font-semibold text-lg text-card-foreground">{complaint.title}</h3>
                          <p className="text-sm text-muted-foreground">ID: #{complaint.id.slice(-8)}</p>
                        </div>
                      </div>
                      
                      <p className="text-muted-foreground mb-4 line-clamp-2">{complaint.description}</p>
                      
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          <span>{complaint.location.city}, {complaint.location.state}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          <span>{new Date(complaint.createdAt).toLocaleDateString()}</span>
                        </div>
                        {complaint.assignedTo && (
                          <div className="flex items-center gap-1">
                            <User className="h-4 w-4" />
                            <span>Assigned</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <Badge className={`${getStatusColor(complaint.status)} flex items-center gap-1 mb-2`}>
                        {getStatusIcon(complaint.status)}
                        {complaint.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                      <Badge variant="outline" className="mb-2">
                        {complaint.priority.toUpperCase()}
                      </Badge>
                      <p className="text-xs text-muted-foreground capitalize">
                        {complaint.category.replace('_', ' ')}
                      </p>
                    </div>
                  </div>
                  
                  {complaint.resolution && (
                    <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <h4 className="font-medium text-green-800 mb-1">Resolution</h4>
                      <p className="text-sm text-green-700">{complaint.resolution}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <FileText className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="text-lg font-medium text-card-foreground mb-2">No Complaints Filed</h3>
                <p className="text-muted-foreground mb-6">
                  You haven't filed any complaints yet. Click the button above to file your first complaint.
                </p>
                <Button 
                  onClick={() => setShowNewComplaint(true)}
                  className="bg-government-complaints hover:bg-government-complaints/90"
                  data-testid="button-file-first-complaint"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  File Your First Complaint
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
