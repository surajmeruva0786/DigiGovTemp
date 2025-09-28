import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLogin, useVerifyOTP } from '@/hooks/use-auth';
import { loginSchema, verifyOtpSchema, LoginUser, VerifyOTP } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Landmark, Eye, EyeOff } from 'lucide-react';

export default function Login() {
  const [, navigate] = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [requiresOTP, setRequiresOTP] = useState(false);
  const [userId, setUserId] = useState<string>('');

  const loginMutation = useLogin();
  const verifyOTPMutation = useVerifyOTP();

  const loginForm = useForm<LoginUser>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
      otp: ''
    }
  });

  const otpForm = useForm<VerifyOTP>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: {
      userId: '',
      otp: '',
      type: 'login'
    }
  });

  const onLoginSubmit = async (data: LoginUser) => {
    const result = await loginMutation.mutateAsync(data);
    if (result.requiresOTP) {
      setRequiresOTP(true);
      setUserId(result.userId);
      otpForm.setValue('userId', result.userId);
    } else {
      navigate('/dashboard');
    }
  };

  const onOTPSubmit = async (data: VerifyOTP) => {
    await verifyOTPMutation.mutateAsync(data);
    // Re-login with OTP
    await loginMutation.mutateAsync({
      username: loginForm.getValues('username'),
      password: loginForm.getValues('password'),
      otp: data.otp
    });
    navigate('/dashboard');
  };

  if (requiresOTP) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-government-primary/5 to-government-secondary/5 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-gradient-to-br from-government-primary to-government-secondary rounded-xl flex items-center justify-center mb-4">
              <Landmark className="h-6 w-6 text-white" />
            </div>
            <CardTitle>Enter OTP</CardTitle>
            <CardDescription>
              We've sent a 6-digit code to your registered phone number
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...otpForm}>
              <form onSubmit={otpForm.handleSubmit(onOTPSubmit)} className="space-y-4">
                <FormField
                  control={otpForm.control}
                  name="otp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>OTP Code</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          placeholder="Enter 6-digit OTP"
                          maxLength={6}
                          className="text-center text-2xl tracking-widest"
                          data-testid="input-otp"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={verifyOTPMutation.isPending}
                  data-testid="button-verify-otp"
                >
                  {verifyOTPMutation.isPending ? 'Verifying...' : 'Verify OTP'}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setRequiresOTP(false)}
                  data-testid="button-back-to-login"
                >
                  Back to Login
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-government-primary/5 to-government-secondary/5 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-gradient-to-br from-government-primary to-government-secondary rounded-xl flex items-center justify-center mb-4">
            <Landmark className="h-6 w-6 text-white" />
          </div>
          <CardTitle className="text-2xl">Sign In</CardTitle>
          <CardDescription>
            Access your Government Service Portal account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...loginForm}>
            <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
              <FormField
                control={loginForm.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username/Email/Phone</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="Enter username, email, or phone number"
                        data-testid="input-username"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={loginForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input 
                          {...field} 
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Enter your password"
                          data-testid="input-password"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                          data-testid="button-toggle-password"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button 
                type="submit" 
                className="w-full bg-government-primary hover:bg-government-primary/90"
                disabled={loginMutation.isPending}
                data-testid="button-login"
              >
                {loginMutation.isPending ? 'Signing In...' : 'Sign In'}
              </Button>
            </form>
          </Form>
          
          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Don't have an account?{' '}
              <Link href="/register" className="text-government-primary hover:underline">
                Register here
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
