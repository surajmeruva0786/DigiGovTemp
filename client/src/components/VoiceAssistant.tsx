import { useEffect } from 'react';
import { useVoiceRecognition } from '@/hooks/use-voice';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Mic, Square } from 'lucide-react';

interface VoiceAssistantProps {
  open: boolean;
  onClose: () => void;
}

export const VoiceAssistant = ({ open, onClose }: VoiceAssistantProps) => {
  const { isListening, transcript, startListening, stopListening, isProcessing } = useVoiceRecognition();

  useEffect(() => {
    if (open && !isListening) {
      startListening();
    }
  }, [open, isListening, startListening]);

  const handleStop = () => {
    stopListening();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" data-testid="dialog-voice-assistant">
        <DialogHeader>
          <DialogTitle className="text-center flex items-center justify-center gap-2">
            <div className={`w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center ${isListening ? 'animate-pulse' : ''}`}>
              <Mic className="h-6 w-6 text-primary" />
            </div>
            Voice Assistant
          </DialogTitle>
          <DialogDescription className="text-center">
            {isListening 
              ? 'Listening for your command...' 
              : isProcessing 
                ? 'Processing your request...'
                : 'Click start to begin voice recognition'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {transcript && (
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">You said:</p>
              <p className="font-medium" data-testid="text-transcript">{transcript}</p>
            </div>
          )}

          <div className="flex justify-center space-x-4">
            {!isListening ? (
              <Button 
                onClick={startListening} 
                className="bg-primary hover:bg-primary/90"
                data-testid="button-start-listening"
              >
                <Mic className="mr-2 h-4 w-4" />
                Start Listening
              </Button>
            ) : (
              <Button 
                onClick={handleStop} 
                variant="destructive"
                data-testid="button-stop-listening"
              >
                <Square className="mr-2 h-4 w-4" />
                Stop Listening
              </Button>
            )}
            
            <Button 
              variant="outline" 
              onClick={onClose}
              data-testid="button-cancel-voice"
            >
              Cancel
            </Button>
          </div>

          <div className="text-center text-sm text-muted-foreground">
            <p>Try saying:</p>
            <ul className="mt-2 space-y-1">
              <li>"Navigate to complaints"</li>
              <li>"File a complaint"</li>
              <li>"Check my bill status"</li>
              <li>"Search for education schemes"</li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
