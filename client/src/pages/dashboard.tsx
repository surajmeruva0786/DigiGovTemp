import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { Header } from '@/components/Header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Link } from 'wouter';
import { 
  FileText, 
  Baby, 
  CreditCard, 
  Folder,
  AlertTriangle,
  Construction,
  Clock,
  CheckCircle,
  GraduationCap,
  Home,
  Syringe,
  School,
  IndianRupee
} from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();

  const { data: complaints } = useQuery({
    queryKey: ['/api/complaints'],
    select: (data) => data.complaints
  });

  const { data: children } = useQuery({
    queryKey: ['/api/children/summary'],
    select: (data) => data.summary
  });

  const { data: bills } = useQuery({
    queryKey: ['/api/payments/bills/due'],
  });

  const { data: notifications } = useQuery({
    queryKey: ['/api/notifications'],
    select: (data) => data.notifications
  });

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <div className="bg-gradient-to-br from-government-primary to-government-secondary rounded-2xl p-8 text-white relative overflow-hidden">
            <div className="relative z-10">
              <h2 className="text-3xl font-bold mb-2">Welcome back, {user?.name?.split(' ')[0]}!</h2>
              <p className="text-white/90 mb-6">Your digital gateway to government services</p>
              <div className="flex flex-wrap gap-4">
                <div className="bg-white/20 backdrop-blur-sm rounded-lg px-4 py-2">
                  <p className="text-white/80 text-sm">Last Login</p>
                  <p className="font-semibold">Today, 10:30 AM</p>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-lg px-4 py-2">
                  <p className="text-white/80 text-sm">Verification Status</p>
                  <p className="font-semibold flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-300" />
                    {user?.isVerified ? 'Verified' : 'Pending'}
                  </p>
                </div>
              </div>
            </div>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
            <div className="absolute bottom-0 right-0 w-20 h-20 bg-white/5 rounded-full translate-y-10 translate-x-10"></div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h3 className="text-2xl font-bold text-foreground mb-6">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link href="/complaints">
              <Button variant="ghost" className="group h-auto p-6 hover:bg-accent transition-all duration-200 hover:scale-105 hover:shadow-lg" data-testid="button-file-complaint">
                <div className="text-center">
                  <div className="w-12 h-12 rounded-lg bg-government-complaints/10 flex items-center justify-center mb-4 group-hover:bg-government-complaints/20 transition-colors mx-auto">
                    <FileText className="h-6 w-6 text-government-complaints" />
                  </div>
                  <h4 className="font-semibold text-card-foreground mb-2">File Complaint</h4>
                  <p className="text-sm text-muted-foreground">Report issues quickly</p>
                </div>
              </Button>
            </Link>
            
            <Link href="/children">
              <Button variant="ghost" className="group h-auto p-6 hover:bg-accent transition-all duration-200 hover:scale-105 hover:shadow-lg" data-testid="button-children-services">
                <div className="text-center">
                  <div className="w-12 h-12 rounded-lg bg-government-children/10 flex items-center justify-center mb-4 group-hover:bg-government-children/20 transition-colors mx-auto">
                    <Baby className="h-6 w-6 text-government-children" />
                  </div>
                  <h4 className="font-semibold text-card-foreground mb-2">Children Services</h4>
                  <p className="text-sm text-muted-foreground">Track health & education</p>
                </div>
              </Button>
            </Link>
            
            <Link href="/payments">
              <Button variant="ghost" className="group h-auto p-6 hover:bg-accent transition-all duration-200 hover:scale-105 hover:shadow-lg" data-testid="button-pay-bills">
                <div className="text-center">
                  <div className="w-12 h-12 rounded-lg bg-government-bills/10 flex items-center justify-center mb-4 group-hover:bg-government-bills/20 transition-colors mx-auto">
                    <CreditCard className="h-6 w-6 text-government-bills" />
                  </div>
                  <h4 className="font-semibold text-card-foreground mb-2">Pay Bills</h4>
                  <p className="text-sm text-muted-foreground">Secure payments</p>
                </div>
              </Button>
            </Link>
            
            <Link href="/documents">
              <Button variant="ghost" className="group h-auto p-6 hover:bg-accent transition-all duration-200 hover:scale-105 hover:shadow-lg" data-testid="button-documents">
                <div className="text-center">
                  <div className="w-12 h-12 rounded-lg bg-government-documents/10 flex items-center justify-center mb-4 group-hover:bg-government-documents/20 transition-colors mx-auto">
                    <Folder className="h-6 w-6 text-government-documents" />
                  </div>
                  <h4 className="font-semibold text-card-foreground mb-2">Documents</h4>
                  <p className="text-sm text-muted-foreground">Manage certificates</p>
                </div>
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-8">
            {/* Recent Complaints */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Recent Complaints</CardTitle>
                <Link href="/complaints">
                  <Button variant="ghost" size="sm" data-testid="button-view-all-complaints">
                    View All
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {complaints?.slice(0, 3).map((complaint: any) => (
                    <div key={complaint.id} className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-accent/50 transition-colors">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 rounded-lg bg-government-complaints/10 flex items-center justify-center">
                          {complaint.category === 'water' ? <AlertTriangle className="h-5 w-5 text-government-complaints" /> : <Construction className="h-5 w-5 text-government-complaints" />}
                        </div>
                        <div>
                          <h4 className="font-medium text-card-foreground">{complaint.title}</h4>
                          <p className="text-sm text-muted-foreground">ID: #{complaint.id.slice(-6)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant={complaint.status === 'resolved' ? 'default' : complaint.status === 'in_progress' ? 'secondary' : 'outline'}>
                          {complaint.status.replace('_', ' ')}
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(complaint.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  )) || (
                    <div className="text-center py-8 text-muted-foreground">
                      <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No complaints filed yet</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Government Schemes */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Available Schemes</CardTitle>
                <Link href="/schemes">
                  <Button variant="ghost" size="sm" data-testid="button-view-all-schemes">
                    View All
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="border border-border rounded-lg p-4 hover:bg-accent/50 transition-colors">
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-10 h-10 rounded-lg bg-government-schemes/10 flex items-center justify-center">
                        <GraduationCap className="h-5 w-5 text-government-schemes" />
                      </div>
                      <Badge className="bg-green-100 text-green-800">Eligible</Badge>
                    </div>
                    <h4 className="font-semibold text-card-foreground mb-2">PM Scholarship Scheme</h4>
                    <p className="text-sm text-muted-foreground mb-3">Financial assistance for higher education</p>
                    <Button size="sm" className="w-full" data-testid="button-apply-scholarship">
                      Apply Now
                    </Button>
                  </div>
                  
                  <div className="border border-border rounded-lg p-4 hover:bg-accent/50 transition-colors">
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-10 h-10 rounded-lg bg-government-schemes/10 flex items-center justify-center">
                        <Home className="h-5 w-5 text-government-schemes" />
                      </div>
                      <Badge variant="secondary">Review Needed</Badge>
                    </div>
                    <h4 className="font-semibold text-card-foreground mb-2">Pradhan Mantri Awas Yojana</h4>
                    <p className="text-sm text-muted-foreground mb-3">Housing for all initiative</p>
                    <Button size="sm" variant="outline" className="w-full" data-testid="button-check-eligibility">
                      Check Eligibility
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            {/* Children Services */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Baby className="h-5 w-5" />
                  Children Services
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {children?.map((child: any) => (
                    <div key={child.id} className="border border-border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium text-card-foreground">{child.name}</h4>
                        <span className="text-xs text-muted-foreground">
                          Age: {Math.floor((new Date().getTime() - new Date(child.dateOfBirth).getTime()) / (1000 * 60 * 60 * 24 * 365))}
                        </span>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground flex items-center gap-1">
                            <School className="h-3 w-3" />
                            Attendance
                          </span>
                          <span className="font-medium text-government-children">{child.attendancePercentage}%</span>
                        </div>
                        <Progress value={child.attendancePercentage} className="h-2" />
                      </div>
                      
                      {child.nextVaccination && (
                        <div className="mt-3 pt-3 border-t border-border">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <Syringe className="h-3 w-3" />
                              Next Vaccination
                            </span>
                            <span className="font-medium text-government-warning">
                              {new Date(child.nextVaccination.dueDate).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )) || (
                    <div className="text-center py-4 text-muted-foreground">
                      <Baby className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No children registered</p>
                    </div>
                  )}
                </div>
                
                <Link href="/children">
                  <Button className="w-full mt-4 bg-government-children hover:bg-government-children/90" data-testid="button-view-all-children">
                    View All Children
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Notifications */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Recent Notifications
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {notifications?.slice(0, 3).map((notification: any) => (
                    <div key={notification.id} className="flex items-start space-x-3 p-3 rounded-lg border border-border hover:bg-accent/50 transition-colors">
                      <div className="w-8 h-8 rounded-full bg-government-children/10 flex items-center justify-center flex-shrink-0">
                        {notification.type === 'vaccination' ? (
                          <Syringe className="h-3 w-3 text-government-children" />
                        ) : notification.type === 'bill_due' ? (
                          <IndianRupee className="h-3 w-3 text-government-bills" />
                        ) : (
                          <CheckCircle className="h-3 w-3 text-government-schemes" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-card-foreground">{notification.title}</p>
                        <p className="text-xs text-muted-foreground">{notification.message}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(notification.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  )) || (
                    <div className="text-center py-4 text-muted-foreground">
                      <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No new notifications</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
