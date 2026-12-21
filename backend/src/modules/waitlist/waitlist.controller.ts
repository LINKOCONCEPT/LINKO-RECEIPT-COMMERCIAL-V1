import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';

const waitlistSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10),
  businessName: z.string().optional(),
});

export const joinWaitlist = async (req: Request, res: Response) => {
  try {
    const data = waitlistSchema.parse(req.body);

    // Check if they are already on the waitlist
    const existing = await prisma.waitlist.findUnique({ where: { email: data.email } });
    if (existing) {
      return res.status(400).json({ error: 'This email is already on the waitlist.' });
    }

    await prisma.waitlist.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone,
        businessName: data.businessName,
      }
    });

    res.status(201).json({ message: 'Successfully joined the waitlist!' });
  } catch (error: any) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues });
    res.status(500).json({ error: error.message });
  }
};
