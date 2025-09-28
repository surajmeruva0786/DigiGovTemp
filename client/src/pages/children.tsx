import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { insertChildSchema } from '@shared/schema';
import { 
  Baby, 
  Plus, 
  Calendar, 
  School, 
  Syringe, 
  Heart, 
  AlertTriangle,
  CheckCircle,
  Clock,
  User
} from 'lucide-react';
import { z } from 'zod';

const childFormSchema = insertChildSchema.omit({ parentId: true });
type ChildForm = z.infer<typeof childFormSchema>;

const vaccinationSchema = z.object({
  name: z.string().min(1, 'Vaccination name is required'),
  date: z.string().min(1, 'Date is required'),
  dueDate: z.string().optional(),
  completed: z.boolean()
});

const attendanceSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  present: z.boolean(),
  reason: z.string().optional()
});

const healthRecordSchema = z.object({
  checkupDate: z.string().min(1, 'Date is required'),
  height: z.number().optional(),
  weight: z.number().optional(),
  notes: z.string().optional(),
  doctorName: z.string().optional()
});

export default function Children() {
  const [showNewChild, setShowNewChild] = useState(false);
  const [selectedChild, setSelectedChild] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: children, isLoading } = useQuery({
    queryKey: ['/api/children'],
    select: (data) => data.children
  });

  const { data: selectedChildData } = useQuery({
    queryKey: ['/api/children', selectedChild],
    enabled: !!selectedChild,
    select: (data) => data.child
  });

  const childForm = useForm<ChildForm>({
    resolver: zodResolver(childFormSchema),
    defaultValues: {
      name: '',
      dateOfBirth: new Date(),
      gender: 'male',
      aadhaarNumber: '',
      schoolName: '',
      schoolId: '',
      class: ''
    }
  });

  const vaccinationForm = useForm({
    resolver: zodResolver(vaccinationSchema),
    defaultValues: {
      name: '',
      date: '',
      dueDate: '',
      completed: false
    }
  });

  const attendanceForm = useForm({
    resolver: zodResolver(attendanceSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      present: true,
      reason: ''
    }
  });

  const healthForm = useForm({
    resolver: zodResolver(healthRecordSchema),
    defaultValues: {
      checkupDate: '',
      height: undefined,
      weight: undefined,
      notes: '',
      doctorName: ''
    }
  });

  const createChildMutation = useMutation({
    mutationFn: async (data: ChildForm) => {
      const response = await apiRequest('POST', '/api/children', data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Baby Added',
        description: 'Baby has been added successfully'
      });
      queryClient.invalidateQueries({ queryKey: ['/api/children'] });
      setShowNewChild(false);
      childForm.reset();
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to Add Baby',
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  const addVaccinationMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', `/api/children/${selectedChild}/vaccinations`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Vaccination Added',
        description: 'Vaccination record has been added'
      });
      queryClient.invalidateQueries({ queryKey: ['/api/children', selectedChild] });
      vaccinationForm.reset();
    }
  });

  const addAttendanceMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', `/api/children/${selectedChild}/attendance`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Attendance Added',
        description: 'Attendance record has been added'
      });
      queryClient.invalidateQueries({ queryKey: ['/api/children', selectedChild] });
      attendanceForm.reset();
    }
  });

  const addHealthRecordMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', `/api/children/${selectedChild}/health-records`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Health Record Added',
        description: 'Health record has been added'
      });
      queryClient.invalidateQueries({ queryKey: ['/api/children', selectedChild] });
      healthForm.reset();
    }
  });

  const calculateAge = (dateOfBirth: string) => {
    const today = new Date();
    const birth = new Date(dateOfBirth);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const calculateAttendancePercentage = (attendance: any[]) => {
    if (attendance.length === 0) return 0;
    const presentDays = attendance.filter(a => a.present).length;
    return Math.round((presentDays / attendance.length) * 100);
  };

  const getUpcomingVaccinations = (vaccinations: any[]) => {
    return vaccinations.filter(v => 
      !v.completed && v.dueDate && new Date(v.dueDate) >= new Date()
    ).sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  };

  if (selectedChild && selectedChildData) {
    const age = calculateAge(selectedChildData.dateOfBirth);
    const attendancePercentage = calculateAttendancePercentage(selectedChildData.attendance || []);
    const upcomingVaccinations = getUpcomingVaccinations(selectedChildData.vaccinations || []);

    return (
      <div className="min-h-screen bg-background">
        <Header />
        
        <main className="container max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <Button 
                variant="outline" 
                onClick={() => setSelectedChild(null)}
                data-testid="button-back-to-children"
              >
                ← Back
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-foreground">{selectedChildData.name}</h1>
                <p className="text-muted-foreground">Age: {age} years • {selectedChildData.schoolName || 'No school assigned'}</p>
              </div>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
              <TabsTrigger value="vaccinations" data-testid="tab-vaccinations">Vaccinations</TabsTrigger>
              <TabsTrigger value="attendance" data-testid="tab-attendance">Attendance</TabsTrigger>
              <TabsTrigger value="health" data-testid="tab-health">Health Records</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">School Attendance</CardTitle>
                    <School className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-government-children">{attendancePercentage}%</div>
                    <Progress value={attendancePercentage} className="mt-2" />
                    <p className="text-xs text-muted-foreground mt-2">
                      {selectedChildData.attendance?.filter((a: any) => a.present).length || 0} of {selectedChildData.attendance?.length || 0} days present
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Upcoming Vaccinations</CardTitle>
                    <Syringe className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{upcomingVaccinations.length}</div>
                    {upcomingVaccinations.length > 0 && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Next: {upcomingVaccinations[0].name} on {new Date(upcomingVaccinations[0].dueDate).toLocaleDateString()}
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Health Checkups</CardTitle>
                    <Heart className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{selectedChildData.healthRecords?.length || 0}</div>
                    <p className="text-xs text-muted-foreground mt-2">Total checkups recorded</p>
                  </CardContent>
                </Card>
              </div>

              {upcomingVaccinations.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-yellow-500" />
                      Upcoming Vaccinations
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {upcomingVaccinations.map((vaccination: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <h4 className="font-medium">{vaccination.name}</h4>
                            <p className="text-sm text-muted-foreground">
                              Due: {new Date(vaccination.dueDate).toLocaleDateString()}
                            </p>
                          </div>
                          <Badge variant="outline" className="text-yellow-600 border-yellow-600">
                            Pending
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="vaccinations" className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Vaccination Records</h3>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="sm" data-testid="button-add-vaccination">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Vaccination
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Vaccination Record</DialogTitle>
                    </DialogHeader>
                    <Form {...vaccinationForm}>
                      <form onSubmit={vaccinationForm.handleSubmit((data) => addVaccinationMutation.mutate(data))} className="space-y-4">
                        <FormField
                          control={vaccinationForm.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Vaccination Name</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="e.g., Hepatitis B" data-testid="input-vaccination-name" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={vaccinationForm.control}
                          name="date"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Date Given</FormLabel>
                              <FormControl>
                                <Input {...field} type="date" data-testid="input-vaccination-date" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={vaccinationForm.control}
                          name="dueDate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Next Due Date (Optional)</FormLabel>
                              <FormControl>
                                <Input {...field} type="date" data-testid="input-vaccination-due-date" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="flex justify-end space-x-4">
                          <Button type="submit" disabled={addVaccinationMutation.isPending} data-testid="button-save-vaccination">
                            Save Vaccination
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="space-y-4">
                {selectedChildData.vaccinations?.map((vaccination: any, index: number) => (
                  <Card key={index}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium">{vaccination.name}</h4>
                          <p className="text-sm text-muted-foreground">
                            Given: {new Date(vaccination.date).toLocaleDateString()}
                          </p>
                          {vaccination.dueDate && (
                            <p className="text-sm text-muted-foreground">
                              Next due: {new Date(vaccination.dueDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        <Badge variant={vaccination.completed ? "default" : "secondary"}>
                          {vaccination.completed ? (
                            <><CheckCircle className="mr-1 h-3 w-3" /> Completed</>
                          ) : (
                            <><Clock className="mr-1 h-3 w-3" /> Pending</>
                          )}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                )) || (
                  <Card>
                    <CardContent className="text-center py-8">
                      <Syringe className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                      <p className="text-muted-foreground">No vaccination records found</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            <TabsContent value="attendance" className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Attendance Records</h3>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="sm" data-testid="button-add-attendance">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Attendance
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Attendance Record</DialogTitle>
                    </DialogHeader>
                    <Form {...attendanceForm}>
                      <form onSubmit={attendanceForm.handleSubmit((data) => addAttendanceMutation.mutate(data))} className="space-y-4">
                        <FormField
                          control={attendanceForm.control}
                          name="date"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Date</FormLabel>
                              <FormControl>
                                <Input {...field} type="date" data-testid="input-attendance-date" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={attendanceForm.control}
                          name="present"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Status</FormLabel>
                              <Select onValueChange={(value) => field.onChange(value === 'true')} defaultValue={field.value ? 'true' : 'false'}>
                                <FormControl>
                                  <SelectTrigger data-testid="select-attendance-status">
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="true">Present</SelectItem>
                                  <SelectItem value="false">Absent</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={attendanceForm.control}
                          name="reason"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Reason (if absent)</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="Optional reason for absence" data-testid="input-attendance-reason" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="flex justify-end space-x-4">
                          <Button type="submit" disabled={addAttendanceMutation.isPending} data-testid="button-save-attendance">
                            Save Attendance
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>

              <Card>
                <CardContent className="p-4">
                  <div className="text-center mb-4">
                    <div className="text-3xl font-bold text-government-children">{attendancePercentage}%</div>
                    <p className="text-muted-foreground">Overall Attendance</p>
                    <Progress value={attendancePercentage} className="mt-2" />
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-4">
                {selectedChildData.attendance?.slice().reverse().map((record: any, index: number) => (
                  <Card key={index}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{new Date(record.date).toLocaleDateString()}</p>
                          {record.reason && (
                            <p className="text-sm text-muted-foreground">Reason: {record.reason}</p>
                          )}
                        </div>
                        <Badge variant={record.present ? "default" : "destructive"}>
                          {record.present ? 'Present' : 'Absent'}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                )) || (
                  <Card>
                    <CardContent className="text-center py-8">
                      <School className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                      <p className="text-muted-foreground">No attendance records found</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            <TabsContent value="health" className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Health Records</h3>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="sm" data-testid="button-add-health-record">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Health Record
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Health Record</DialogTitle>
                    </DialogHeader>
                    <Form {...healthForm}>
                      <form onSubmit={healthForm.handleSubmit((data) => addHealthRecordMutation.mutate(data))} className="space-y-4">
                        <FormField
                          control={healthForm.control}
                          name="checkupDate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Checkup Date</FormLabel>
                              <FormControl>
                                <Input {...field} type="date" data-testid="input-health-date" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={healthForm.control}
                            name="height"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Height (cm)</FormLabel>
                                <FormControl>
                                  <Input {...field} type="number" placeholder="Height in cm" data-testid="input-health-height" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={healthForm.control}
                            name="weight"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Weight (kg)</FormLabel>
                                <FormControl>
                                  <Input {...field} type="number" placeholder="Weight in kg" data-testid="input-health-weight" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <FormField
                          control={healthForm.control}
                          name="doctorName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Doctor Name</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="Doctor's name" data-testid="input-health-doctor" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={healthForm.control}
                          name="notes"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Notes</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="Any additional notes" data-testid="input-health-notes" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="flex justify-end space-x-4">
                          <Button type="submit" disabled={addHealthRecordMutation.isPending} data-testid="button-save-health-record">
                            Save Health Record
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="space-y-4">
                {selectedChildData.healthRecords?.slice().reverse().map((record: any, index: number) => (
                  <Card key={index}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium">{new Date(record.checkupDate).toLocaleDateString()}</p>
                          {record.doctorName && (
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <User className="h-3 w-3" />
                              Dr. {record.doctorName}
                            </p>
                          )}
                          <div className="flex gap-4 mt-2 text-sm">
                            {record.height && <span>Height: {record.height}cm</span>}
                            {record.weight && <span>Weight: {record.weight}kg</span>}
                          </div>
                          {record.notes && (
                            <p className="text-sm text-muted-foreground mt-2">{record.notes}</p>
                          )}
                        </div>
                        <Heart className="h-5 w-5 text-government-children" />
                      </div>
                    </CardContent>
                  </Card>
                )) || (
                  <Card>
                    <CardContent className="text-center py-8">
                      <Heart className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                      <p className="text-muted-foreground">No health records found</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Children Services</h1>
            <p className="text-muted-foreground">Track your children's health, education, and development</p>
          </div>
          
          <Dialog open={showNewChild} onOpenChange={setShowNewChild}>
            <DialogTrigger asChild>
              <Button className="bg-government-children hover:bg-government-children/90" data-testid="button-add-child">
                <Plus className="mr-2 h-4 w-4" />
                Add Baby
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add Baby</DialogTitle>
                <DialogDescription>
                  Add your child to track their health and education records
                </DialogDescription>
              </DialogHeader>
              
              <Form {...childForm}>
                <form onSubmit={childForm.handleSubmit((data) => createChildMutation.mutate(data))} className="space-y-4">
                  <FormField
                    control={childForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Baby's Name</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter child's full name" data-testid="input-child-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={childForm.control}
                      name="dateOfBirth"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date of Birth</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              type="date" 
                              value={field.value instanceof Date ? field.value.toISOString().split('T')[0] : field.value}
                              onChange={(e) => field.onChange(new Date(e.target.value))}
                              data-testid="input-child-dob"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={childForm.control}
                      name="gender"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gender</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-child-gender">
                                <SelectValue placeholder="Select gender" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="male">Male</SelectItem>
                              <SelectItem value="female">Female</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={childForm.control}
                    name="aadhaarNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Aadhaar Number (Optional)</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="12-digit Aadhaar number" data-testid="input-child-aadhaar" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={childForm.control}
                    name="schoolName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>School Name (Optional)</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Name of the school" data-testid="input-child-school" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={childForm.control}
                    name="class"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Class (Optional)</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="e.g., 5th Grade" data-testid="input-child-class" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="flex justify-end space-x-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setShowNewChild(false)}
                      data-testid="button-cancel-child"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createChildMutation.isPending}
                      data-testid="button-save-child"
                    >
                      {createChildMutation.isPending ? 'Adding...' : 'Add Baby'}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Children List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Loading children...</p>
            </div>
          ) : children?.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {children.map((child: any) => {
                const age = calculateAge(child.dateOfBirth);
                const attendancePercentage = calculateAttendancePercentage(child.attendance || []);
                const upcomingVaccinations = getUpcomingVaccinations(child.vaccinations || []);

                return (
                  <Card 
                    key={child.id} 
                    className="hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => setSelectedChild(child.id)}
                    data-testid={`card-child-${child.id}`}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full bg-government-children/10 flex items-center justify-center">
                            <Baby className="h-6 w-6 text-government-children" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-lg">{child.name}</h3>
                            <p className="text-sm text-muted-foreground">Age: {age} years</p>
                          </div>
                        </div>
                      </div>

                      {child.schoolName && (
                        <div className="flex items-center gap-2 mb-3 text-sm text-muted-foreground">
                          <School className="h-4 w-4" />
                          <span>{child.schoolName}</span>
                          {child.class && <span>• {child.class}</span>}
                        </div>
                      )}

                      <div className="space-y-3">
                        <div>
                          <div className="flex items-center justify-between text-sm mb-1">
                            <span className="text-muted-foreground">School Attendance</span>
                            <span className="font-medium text-government-children">{attendancePercentage}%</span>
                          </div>
                          <Progress value={attendancePercentage} className="h-2" />
                        </div>

                        {upcomingVaccinations.length > 0 && (
                          <div className="flex items-center justify-between p-2 bg-yellow-50 border border-yellow-200 rounded">
                            <div className="flex items-center gap-2">
                              <AlertTriangle className="h-4 w-4 text-yellow-600" />
                              <span className="text-sm font-medium text-yellow-800">Vaccination Due</span>
                            </div>
                            <Badge variant="outline" className="text-yellow-600 border-yellow-600">
                              {upcomingVaccinations.length}
                            </Badge>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Baby className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="text-lg font-medium text-card-foreground mb-2">No Children Added</h3>
                <p className="text-muted-foreground mb-6">
                  Add your children to track their health, education, and vaccination records.
                </p>
                <Button 
                  onClick={() => setShowNewChild(true)}
                  className="bg-government-children hover:bg-government-children/90"
                  data-testid="button-add-first-child"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Your First Baby
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
