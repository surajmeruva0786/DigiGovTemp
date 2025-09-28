export interface VoiceCommand {
  command: string;
  intent: string;
  parameters: Record<string, any>;
}

export interface VoiceResponse {
  text: string;
  action?: string;
  data?: any;
}

const VOICE_COMMANDS = {
  NAVIGATE: ['go to', 'navigate to', 'open', 'show me'],
  FILE_COMPLAINT: ['file complaint', 'report issue', 'complaint', 'problem'],
  CHECK_STATUS: ['check status', 'status of', 'what is the status'],
  PAY_BILL: ['pay bill', 'payment', 'pay'],
  SEARCH_SCHEME: ['search scheme', 'find scheme', 'scheme for'],
  VIEW_DOCUMENTS: ['show documents', 'my documents', 'documents'],
  HELP: ['help', 'assistance', 'support']
};

export const parseVoiceCommand = (transcript: string): VoiceCommand => {
  const lowerTranscript = transcript.toLowerCase();
  
  // Navigation commands
  if (VOICE_COMMANDS.NAVIGATE.some(cmd => lowerTranscript.includes(cmd))) {
    let page = 'dashboard';
    if (lowerTranscript.includes('complaint')) page = 'complaints';
    else if (lowerTranscript.includes('child') || lowerTranscript.includes('children')) page = 'children';
    else if (lowerTranscript.includes('scheme')) page = 'schemes';
    else if (lowerTranscript.includes('document')) page = 'documents';
    else if (lowerTranscript.includes('payment') || lowerTranscript.includes('bill')) page = 'payments';
    
    return {
      command: transcript,
      intent: 'navigate',
      parameters: { page }
    };
  }
  
  // File complaint
  if (VOICE_COMMANDS.FILE_COMPLAINT.some(cmd => lowerTranscript.includes(cmd))) {
    return {
      command: transcript,
      intent: 'file_complaint',
      parameters: {}
    };
  }
  
  // Check status
  if (VOICE_COMMANDS.CHECK_STATUS.some(cmd => lowerTranscript.includes(cmd))) {
    return {
      command: transcript,
      intent: 'check_status',
      parameters: {}
    };
  }
  
  // Pay bill
  if (VOICE_COMMANDS.PAY_BILL.some(cmd => lowerTranscript.includes(cmd))) {
    return {
      command: transcript,
      intent: 'pay_bill',
      parameters: {}
    };
  }
  
  // Search scheme
  if (VOICE_COMMANDS.SEARCH_SCHEME.some(cmd => lowerTranscript.includes(cmd))) {
    const query = lowerTranscript.replace(/search scheme|find scheme|scheme for/g, '').trim();
    return {
      command: transcript,
      intent: 'search_scheme',
      parameters: { query }
    };
  }
  
  // View documents
  if (VOICE_COMMANDS.VIEW_DOCUMENTS.some(cmd => lowerTranscript.includes(cmd))) {
    return {
      command: transcript,
      intent: 'view_documents',
      parameters: {}
    };
  }
  
  // Help
  if (VOICE_COMMANDS.HELP.some(cmd => lowerTranscript.includes(cmd))) {
    return {
      command: transcript,
      intent: 'help',
      parameters: {}
    };
  }
  
  return {
    command: transcript,
    intent: 'unknown',
    parameters: {}
  };
};

export const generateVoiceResponse = (command: VoiceCommand): VoiceResponse => {
  switch (command.intent) {
    case 'navigate':
      return {
        text: `Navigating to ${command.parameters.page} page`,
        action: 'navigate',
        data: { page: command.parameters.page }
      };
    
    case 'file_complaint':
      return {
        text: 'Opening complaint form. Please describe your issue.',
        action: 'navigate',
        data: { page: 'complaints', action: 'new' }
      };
    
    case 'check_status':
      return {
        text: 'Checking your recent complaints and applications status',
        action: 'check_status'
      };
    
    case 'pay_bill':
      return {
        text: 'Opening bill payment section. Please select the bill you want to pay.',
        action: 'navigate',
        data: { page: 'payments' }
      };
    
    case 'search_scheme':
      return {
        text: `Searching for schemes related to ${command.parameters.query}`,
        action: 'search',
        data: { query: command.parameters.query, type: 'schemes' }
      };
    
    case 'view_documents':
      return {
        text: 'Showing your uploaded documents',
        action: 'navigate',
        data: { page: 'documents' }
      };
    
    case 'help':
      return {
        text: 'I can help you navigate the portal, file complaints, check status, pay bills, search schemes, and manage documents. What would you like to do?'
      };
    
    default:
      return {
        text: 'I did not understand that command. Try saying "help" to see what I can do.'
      };
  }
};

export const textToSpeech = (text: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-IN';
      utterance.rate = 0.8;
      utterance.pitch = 1;
      
      utterance.onend = () => resolve();
      utterance.onerror = (error) => reject(error);
      
      speechSynthesis.speak(utterance);
    } else {
      reject(new Error('Speech synthesis not supported'));
    }
  });
};
