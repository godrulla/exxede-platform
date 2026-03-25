import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '~/components/ui/Modal';
import { Button } from '~/components/ui/Button';
import { Input } from '~/components/ui/Input';
import { useSupabaseAuth } from '~/lib/hooks/useSupabaseAuth';
import { toast } from 'react-toastify';

interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
}

export function InviteMemberModal({ isOpen, onClose, projectId }: InviteMemberModalProps) {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useSupabaseAuth();

  const handleInvite = async () => {
    if (!email || !projectId || !user) {
      toast.error('Please enter an email and ensure project is loaded.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/projects/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ projectId, toEmail: email }),
      });

      if (response.ok) {
        toast.success('Invitation sent successfully!');
        setEmail('');
        onClose();
      } else {
        const errorData = (await response.json()) as { error?: string };
        toast.error(errorData.error || 'Failed to send invitation.');
      }
    } catch (error) {
      console.error('Error sending invitation:', error);
      toast.error('An unexpected error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Invite Team Member</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <label htmlFor="email" className="text-right">
              Email
            </label>
            <Input
              id="email"
              type="email"
              placeholder="john.doe@example.com"
              className="col-span-3"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
            />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleInvite} disabled={isSubmitting}>
            {isSubmitting ? 'Sending...' : 'Send Invitation'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
