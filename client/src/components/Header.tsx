import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useAuth } from '@/contexts/AuthContext';
import { useLogout } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Landmark, Mic, Globe, Bell, User, Settings, LogOut } from 'lucide-react';
import { VoiceAssistant } from '@/components/VoiceAssistant';

export const Header = () => {
  const [location] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const logout = useLogout();
  const [showVoiceAssistant, setShowVoiceAssistant] = useState(false);
  const [language, setLanguage] = useState('EN');

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'EN' ? 'हि' : 'EN');
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container max-w-7xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center space-x-4">
            <Link href="/" className="flex items-center space-x-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-government-primary to-government-secondary flex items-center justify-center">
                <Landmark className="h-4 w-4 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold text-foreground">Government Portal</h1>
                <p className="text-xs text-muted-foreground">Digital India Initiative</p>
              </div>
            </Link>
          </div>

          <div className="flex items-center space-x-4">
            {/* Voice Assistant Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowVoiceAssistant(true)}
              className="relative rounded-full bg-primary/10 hover:bg-primary/20 text-primary"
              data-testid="button-voice-assistant"
            >
              <Mic className="h-4 w-4" />
            </Button>

            {/* Language Toggle */}
            <Button
              variant="outline"
              size="sm"
              onClick={toggleLanguage}
              className="flex items-center space-x-2"
              data-testid="button-language-toggle"
            >
              <span className="text-sm font-medium">{language}</span>
              <Globe className="h-3 w-3" />
            </Button>

            {/* Notifications */}
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              data-testid="button-notifications"
            >
              <Bell className="h-4 w-4" />
              <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground p-0 flex items-center justify-center text-xs">
                3
              </Badge>
            </Button>

            {/* User Profile */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center space-x-3" data-testid="button-user-menu">
                  <div className="hidden sm:block text-right">
                    <p className="text-sm font-medium text-foreground">{user?.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Aadhaar: ****-{user?.aadhaarNumber?.slice(-4)}
                    </p>
                  </div>
                  <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
                    <span className="text-sm font-medium text-primary-foreground">
                      {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase()}
                    </span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem asChild>
                  <Link href="/profile" className="flex items-center">
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings" className="flex items-center">
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="flex items-center text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <VoiceAssistant 
        open={showVoiceAssistant} 
        onClose={() => setShowVoiceAssistant(false)} 
      />
    </>
  );
};
