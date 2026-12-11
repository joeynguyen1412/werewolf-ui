"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AgentBridge } from "@/lib/agent-bridge";

export default function Screen() {
  return (
    <AgentBridge allow={(request) => request.risk !== "destructive"}>
      <main className="min-h-screen bg-background-page p-xl font-sans text-text-primary">
        <div className="mx-auto flex max-w-lg flex-col gap-lg">
          <h1 className="text-heading-1">Werewolf consumer acceptance</h1>
          <p className="text-body text-text-secondary">Installed from the local release candidate.</p>
          <Input aria-label="Project name" defaultValue="Consumer project" />
          <Button>Save project</Button>
          <Dialog>
            <DialogTrigger asChild><Button variant="secondary">Open settings</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Project settings</DialogTitle>
                <DialogDescription>These controls use the persisted consumer theme.</DialogDescription>
              </DialogHeader>
              <Input aria-label="Workspace" defaultValue="My workspace" />
              <Button>Confirm settings</Button>
            </DialogContent>
          </Dialog>
        </div>
      </main>
    </AgentBridge>
  );
}
