import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Shield, Fingerprint, Key } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const pinSchema = z.object({
  pin: z.string().length(4, 'PIN must be 4 digits').regex(/^\d+$/, 'PIN must contain only numbers')
});

type PinForm = z.infer<typeof pinSchema>;

interface PaymentSecurityProps {
  open: boolean;
  onClose: () => void;
  onVerified: (method: 'pin' | 'biometric') => void;
  amount: number;
}

export const PaymentSecurity = ({ open, onClose, onVerified, amount }: PaymentSecurityProps) => {
  const [verificationMethod, setVerificationMethod] = useState<'select' | 'pin' | 'biometric'>('select');
  const { toast } = useToast();

  const form = useForm<PinForm>({
    resolver: zodResolver(pinSchema),
    defaultValues: {
      pin: ''
    }
  });

  const handleBiometric = async () => {
    try {
      // In a real implementation, you would use Web Authentication API
      // For now, we'll simulate biometric authentication
      toast({
        title: 'Biometric Authentication',
        description: 'Place your finger on the sensor...'
      });
      
      // Simulate biometric check
      setTimeout(() => {
        onVerified('biometric');
        onClose();
        toast({
          title: 'Authentication Successful',
          description: 'Payment authorized via biometric'
        });
      }, 2000);
    } catch (error) {
      toast({
        title: 'Biometric Failed',
        description: 'Biometric authentication failed. Please try PIN.',
        variant: 'destructive'
      });
    }
  };

  const handlePinSubmit = (data: PinForm) => {
    // In a real implementation, you would verify the PIN with the backend
    onVerified('pin');
    onClose();
    toast({
      title: 'Authentication Successful',
      description: 'Payment authorized via PIN'
    });
  };

  const renderContent = () => {
    switch (verificationMethod) {
      case 'pin':
        return (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handlePinSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="pin"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Enter Your 4-Digit PIN</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="password" 
                        maxLength={4}
                        placeholder="****"
                        className="text-center text-2xl tracking-widest"
                        data-testid="input-payment-pin"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex space-x-4">
                <Button type="submit" className="flex-1" data-testid="button-verify-pin">
                  Verify PIN
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setVerificationMethod('select')}
                  data-testid="button-back-to-methods"
                >
                  Back
                </Button>
              </div>
            </form>
          </Form>
        );

      case 'biometric':
        return (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center animate-pulse">
              <Fingerprint className="h-8 w-8 text-primary" />
            </div>
            <p className="text-muted-foreground">
              Authenticating with biometric sensor...
            </p>
            <Button 
              variant="outline" 
              onClick={() => setVerificationMethod('select')}
              data-testid="button-cancel-biometric"
            >
              Cancel
            </Button>
          </div>
        );

      default:
        return (
          <div className="space-y-4">
            <Button
              onClick={() => setVerificationMethod('biometric')}
              className="w-full flex items-center justify-center space-x-3 p-4 h-auto"
              variant="outline"
              data-testid="button-use-biometric"
            >
              <Fingerprint className="h-6 w-6 text-primary" />
              <span className="font-medium">Use Fingerprint</span>
            </Button>

            <Button
              onClick={() => setVerificationMethod('pin')}
              className="w-full flex items-center justify-center space-x-3 p-4 h-auto"
              variant="outline"
              data-testid="button-use-pin"
            >
              <Key className="h-6 w-6 text-primary" />
              <span className="font-medium">Enter PIN</span>
            </Button>

            <Button 
              variant="secondary" 
              className="w-full" 
              onClick={onClose}
              data-testid="button-cancel-payment"
            >
              Cancel Payment
            </Button>
          </div>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" data-testid="dialog-payment-security">
        <DialogHeader>
          <DialogTitle className="text-center flex items-center justify-center gap-2">
            <div className="w-12 h-12 rounded-full bg-government-bills/10 flex items-center justify-center">
              <Shield className="h-6 w-6 text-government-bills" />
            </div>
            Secure Payment
          </DialogTitle>
          <DialogDescription className="text-center">
            Verify your identity to proceed with payment of ₹{amount.toLocaleString('en-IN')}
          </DialogDescription>
        </DialogHeader>

        {renderContent()}
      </DialogContent>
    </Dialog>
  );
};
