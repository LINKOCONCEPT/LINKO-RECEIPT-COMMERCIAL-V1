export interface NotificationProvider { send(input: { destination: string; subject?: string; message: string }): Promise<{ providerMessageId: string }>; }
