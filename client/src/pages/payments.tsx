import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Header } from '@/components/Header';
import { PaymentSecurity } from '@/components/PaymentSecurity';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { insertPaymentSchema } from '@shared/schema';
import { 
  CreditCard, 
  Plus,
  AlertTriangle,
  CheckCircle,
  Clock,
  IndianRupee,
  Calendar,
  Zap,
  Droplets,
  Fuel,
  Smartphone,
  Wifi,
  Building,
  Car,
  Shield,
  Receipt,
  TrendingUp,
  Filter
} from 'lucide-react';
import { z } from 'zod';

const billFormSchema = insertPaymentSchema.omit({ userId: true });
type BillForm = z.infer<typeof billFormSchema>;

export default function Payments() {
  const [showNewBill, setShowNewBill] = useState(false);
  const [showPaymentSecurity, setShowPaymentSecurity] = useState(false);
  const [selectedBill, setSelectedBill] = useState<any>(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: bills, isLoading } = useQuery({
    queryKey: ['/api/payments/bills', { status: filterStatus, type: filterType }],
    select: (data) => data.bills
  });

  const { data: dueBills } = useQuery({
    queryKey: ['/api/payments/bills/due'],
  });

  const { data: paymentHistory } = useQuery({
    queryKey: ['/api/payments/history'],
    select: (data) => data.payments
  });

  const { data: billStats } = useQuery({
    queryKey: ['/api/payments/bills/stats'],
    select: (data) => data.stats
  });

  const form = useForm<BillForm>({
    resolver: zodResolver(billFormSchema),
    defaultValues: {
      type: 'electricity',
      amount: 0,
      billNumber: '',
      dueDate: new Date(),
      providerName: '',
      providerCode: '',
      billDetails: {
        consumerNumber: '',
        billingPeriod: '',
        previousReading: undefined,
        currentReading: undefined,
        unitsConsumed: undefined
      }
    }
  });

  const createBillMutation = useMutation({
    mutationFn: async (data: BillForm) => {
      const response = await apiRequest('POST', '/api/payments/bills', data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Bill Added',
        description: 'Your bill has been added successfully'
      });
      queryClient.invalidateQueries({ queryKey: ['/api/payments/bills'] });
      queryClient.invalidateQueries({ queryKey: ['/api/payments/bills/due'] });
      queryClient.invalidateQueries({ queryKey: ['/api/payments/bills/stats'] });
      setShowNewBill(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to Add Bill',
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  const initiatePaymentMutation = useMutation({
    mutationFn: async ({ billId, paymentMethod }: { billId: string; paymentMethod: string }) => {
      const response = await apiRequest('POST', `/api/payments/bills/${billId}/initiate`, { paymentMethod });
      return response.json();
    },
    onSuccess: () => {
      setShowPaymentSecurity(true);
    },
    onError: (error: Error) => {
      toast({
        title: 'Payment Failed',
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  const verifyPaymentMutation = useMutation({
    mutationFn: async ({ billId, otp }: { billId: string; otp: string }) => {
      const response = await apiRequest('POST', `/api/payments/bills/${billId}/verify`, { otp });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Payment Successful',
        description: 'Your payment has been processed successfully'
      });
      queryClient.invalidateQueries({ queryKey: ['/api/payments/bills'] });
      queryClient.invalidateQueries({ queryKey: ['/api/payments/bills/due'] });
      queryClient.invalidateQueries({ queryKey: ['/api/payments/history'] });
      queryClient.invalidateQueries({ queryKey: ['/api/payments/bills/stats'] });
      setShowPaymentSecurity(false);
      setSelectedBill(null);
    },
    onError: (error: Error) => {
      toast({
        title: 'Payment Verification Failed',
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  const getBillIcon = (type: string) => {
    switch (type) {
      case 'electricity': return <Zap className="h-5 w-5" />;
      case 'water': return <Droplets className="h-5 w-5" />;
      case 'gas': return <Fuel className="h-5 w-5" />;
      case 'mobile': return <Smartphone className="h-5 w-5" />;
      case 'broadband': return <Wifi className="h-5 w-5" />;
      case 'property_tax': return <Building className="h-5 w-5" />;
      case 'vehicle_tax': return <Car className="h-5 w-5" />;
      case 'insurance': return <Shield className="h-5 w-5" />;
      default: return <Receipt className="h-5 w-5" />;
    }
  };

  const getBillColor = (type: string) => {
    switch (type) {
      case 'electricity': return 'bg-yellow-100 text-yellow-800';
      case 'water': return 'bg-blue-100 text-blue-800';
      case 'gas': return 'bg-orange-100 text-orange-800';
      case 'mobile': return 'bg-purple-100 text-purple-800';
      case 'broadband': return 'bg-indigo-100 text-indigo-800';
      case 'property_tax': return 'bg-green-100 text-green-800';
      case 'vehicle_tax': return 'bg-red-100 text-red-800';
      case 'insurance': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'refunded': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid': return <CheckCircle className="h-4 w-4" />;
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'failed': return <AlertTriangle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getDaysUntilDue = (dueDate: string) => {
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const handlePayment = (bill: any) => {
    setSelectedBill(bill);
    initiatePaymentMutation.mutate({
      billId: bill.id,
      paymentMethod: 'upi' // Default payment method
    });
  };

  const handlePaymentVerification = (method: 'pin' | 'biometric') => {
    // In real implementation, this would involve OTP verification
    verifyPaymentMutation.mutate({
      billId: selectedBill.id,
      otp: '123456' // Mock OTP for demo
    });
  };

  const onSubmit = (data: BillForm) => {
    createBillMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Bill Payments</h1>
            <p className="text-muted-foreground">Manage and pay your utility bills securely</p>
          </div>
          
          <Dialog open={showNewBill} onOpenChange={setShowNewBill}>
            <DialogTrigger asChild>
              <Button className="bg-government-bills hover:bg-government-bills/90" data-testid="button-add-bill">
                <Plus className="mr-2 h-4 w-4" />
                Add Bill
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add New Bill</DialogTitle>
                <DialogDescription>
                  Add a new bill to track and pay your utilities
                </DialogDescription>
              </DialogHeader>
              
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bill Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-bill-type">
                                <SelectValue placeholder="Select bill type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="electricity">Electricity</SelectItem>
                              <SelectItem value="water">Water</SelectItem>
                              <SelectItem value="gas">Gas</SelectItem>
                              <SelectItem value="mobile">Mobile</SelectItem>
                              <SelectItem value="broadband">Broadband</SelectItem>
                              <SelectItem value="property_tax">Property Tax</SelectItem>
                              <SelectItem value="vehicle_tax">Vehicle Tax</SelectItem>
                              <SelectItem value="insurance">Insurance</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Amount</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              type="number" 
                              placeholder="Enter amount"
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                              data-testid="input-bill-amount"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="billNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bill Number</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter bill number" data-testid="input-bill-number" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="dueDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Due Date</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              type="date" 
                              value={field.value instanceof Date ? field.value.toISOString().split('T')[0] : field.value}
                              onChange={(e) => field.onChange(new Date(e.target.value))}
                              data-testid="input-bill-due-date"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="providerName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Provider Name</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="e.g., BESCOM" data-testid="input-provider-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="providerCode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Provider Code</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Provider code" data-testid="input-provider-code" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="billDetails.consumerNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Consumer Number</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter consumer number" data-testid="input-consumer-number" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="flex justify-end space-x-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setShowNewBill(false)}
                      data-testid="button-cancel-bill"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createBillMutation.isPending}
                      data-testid="button-save-bill"
                    >
                      {createBillMutation.isPending ? 'Adding...' : 'Add Bill'}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Bill Stats */}
        {billStats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Bills</CardTitle>
                <Receipt className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{billStats.total}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Paid Bills</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{billStats.paid}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Bills</CardTitle>
                <Clock className="h-4 w-4 text-yellow-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-600">{billStats.pending}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Paid</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatAmount(billStats.totalAmountPaid || 0)}</div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Due Bills Alert */}
        {dueBills?.dueBills?.length > 0 && (
          <Card className="mb-8 border-yellow-200 bg-yellow-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-yellow-800">
                <AlertTriangle className="h-5 w-5" />
                Bills Due Soon
              </CardTitle>
              <CardDescription className="text-yellow-700">
                You have {dueBills.dueBills.length} bills due in the next 7 days
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {dueBills.dueBills.slice(0, 3).map((bill: any) => (
                  <div key={bill.id} className="flex items-center justify-between p-3 bg-white rounded-lg border">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${getBillColor(bill.type)}/10`}>
                        {getBillIcon(bill.type)}
                      </div>
                      <div>
                        <p className="font-medium">{bill.providerName}</p>
                        <p className="text-sm text-muted-foreground">
                          Due in {getDaysUntilDue(bill.dueDate)} days
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatAmount(bill.amount)}</p>
                      <Button 
                        size="sm" 
                        onClick={() => handlePayment(bill)}
                        data-testid={`button-pay-due-bill-${bill.id}`}
                      >
                        Pay Now
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="bills" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="bills" data-testid="tab-bills">My Bills</TabsTrigger>
            <TabsTrigger value="history" data-testid="tab-payment-history">Payment History</TabsTrigger>
          </TabsList>

          <TabsContent value="bills" className="space-y-6">
            {/* Filters */}
            <div className="flex gap-4">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-48" data-testid="select-filter-status">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-48" data-testid="select-filter-bill-type">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Types</SelectItem>
                  <SelectItem value="electricity">Electricity</SelectItem>
                  <SelectItem value="water">Water</SelectItem>
                  <SelectItem value="gas">Gas</SelectItem>
                  <SelectItem value="mobile">Mobile</SelectItem>
                  <SelectItem value="broadband">Broadband</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-4">
              {isLoading ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Loading bills...</p>
                </div>
              ) : bills?.length > 0 ? (
                bills.map((bill: any) => {
                  const daysUntilDue = getDaysUntilDue(bill.dueDate);
                  const isOverdue = daysUntilDue < 0;
                  
                  return (
                    <Card key={bill.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className={`p-3 rounded-lg ${getBillColor(bill.type)}/10`}>
                              {getBillIcon(bill.type)}
                            </div>
                            <div>
                              <h3 className="font-semibold text-lg">{bill.providerName}</h3>
                              <p className="text-sm text-muted-foreground">
                                Bill #{bill.billNumber}
                              </p>
                              <div className="flex items-center gap-4 mt-2 text-sm">
                                <Badge className={getBillColor(bill.type)}>
                                  {bill.type.replace('_', ' ').toUpperCase()}
                                </Badge>
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-4 w-4" />
                                  <span>Due: {new Date(bill.dueDate).toLocaleDateString()}</span>
                                </div>
                                {isOverdue && (
                                  <Badge variant="destructive">
                                    <AlertTriangle className="h-3 w-3 mr-1" />
                                    Overdue
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                          
                          <div className="text-right">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge className={getStatusColor(bill.status)}>
                                {getStatusIcon(bill.status)}
                                {bill.status.toUpperCase()}
                              </Badge>
                            </div>
                            <p className="text-2xl font-bold text-government-bills">
                              {formatAmount(bill.amount)}
                            </p>
                            {bill.status === 'pending' && (
                              <Button 
                                size="sm" 
                                className="mt-2"
                                onClick={() => handlePayment(bill)}
                                data-testid={`button-pay-bill-${bill.id}`}
                              >
                                <CreditCard className="mr-2 h-4 w-4" />
                                Pay Now
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              ) : (
                <Card>
                  <CardContent className="text-center py-12">
                    <Receipt className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
                    <h3 className="text-lg font-medium text-card-foreground mb-2">No Bills Found</h3>
                    <p className="text-muted-foreground mb-6">
                      {filterStatus || filterType 
                        ? 'No bills match your current filters.'
                        : 'Add your first bill to start tracking and paying your utilities.'
                      }
                    </p>
                    <Button 
                      onClick={() => setShowNewBill(true)}
                      className="bg-government-bills hover:bg-government-bills/90"
                      data-testid="button-add-first-bill"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add Your First Bill
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-6">
            <div className="space-y-4">
              {paymentHistory?.length > 0 ? (
                paymentHistory.map((payment: any) => (
                  <Card key={payment.id}>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={`p-3 rounded-lg ${getBillColor(payment.type)}/10`}>
                            {getBillIcon(payment.type)}
                          </div>
                          <div>
                            <h3 className="font-semibold">{payment.providerName}</h3>
                            <p className="text-sm text-muted-foreground">
                              Transaction ID: {payment.transactionId}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Paid on: {new Date(payment.paymentDate).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <p className="text-xl font-bold text-green-600">
                            {formatAmount(payment.amount)}
                          </p>
                          <Badge className="bg-green-100 text-green-800">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            PAID
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card>
                  <CardContent className="text-center py-12">
                    <CheckCircle className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
                    <h3 className="text-lg font-medium text-card-foreground mb-2">No Payment History</h3>
                    <p className="text-muted-foreground">
                      Your completed payments will appear here
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>

      <PaymentSecurity
        open={showPaymentSecurity}
        onClose={() => setShowPaymentSecurity(false)}
        onVerified={handlePaymentVerification}
        amount={selectedBill?.amount || 0}
      />
    </div>
  );
}
