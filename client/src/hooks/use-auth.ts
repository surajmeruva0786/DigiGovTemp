import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { LoginUser, RegisterUser, VerifyOTP } from '@shared/schema';

export const useLogin = () => {
  const { login } = useAuth();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (credentials: LoginUser) => {
      const response = await apiRequest('POST', '/api/auth/login', credentials);
      return response.json();
    },
    onSuccess: (data) => {
      if (data.requiresOTP) {
        toast({
          title: 'OTP Required',
          description: data.message
        });
      } else {
        login(data.token, data.user);
        toast({
          title: 'Login Successful',
          description: 'Welcome to Government Portal'
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: 'Login Failed',
        description: error.message,
        variant: 'destructive'
      });
    }
  });
};

export const useRegister = () => {
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (userData: RegisterUser) => {
      const response = await apiRequest('POST', '/api/auth/register', userData);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: 'Registration Successful',
        description: data.message
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Registration Failed',
        description: error.message,
        variant: 'destructive'
      });
    }
  });
};

export const useVerifyOTP = () => {
  const { login } = useAuth();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (data: VerifyOTP) => {
      const response = await apiRequest('POST', '/api/auth/verify-otp', data);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: 'OTP Verified',
        description: data.message
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'OTP Verification Failed',
        description: error.message,
        variant: 'destructive'
      });
    }
  });
};

export const useResendOTP = () => {
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (data: { userId: string; type: 'registration' | 'login' | 'payment' | 'password_reset' }) => {
      const response = await apiRequest('POST', '/api/auth/resend-otp', data);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: 'OTP Resent',
        description: data.message
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to Resend OTP',
        description: error.message,
        variant: 'destructive'
      });
    }
  });
};

export const useLogout = () => {
  const { logout } = useAuth();
  const queryClient = useQueryClient();
  
  return () => {
    logout();
    queryClient.clear();
  };
};
