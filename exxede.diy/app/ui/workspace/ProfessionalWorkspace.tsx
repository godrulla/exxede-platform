import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '~/lib/hooks/useLanguage';
import { useWebContainer } from './hooks/useWebContainer';
import { useChat } from './hooks/useChat';
import { useFileSystem } from './hooks/useFileSystem';
import { useTerminal } from './hooks/useTerminal';
import { webContainerManager } from '~/lib/web-container/manager';
import { commandExecutor } from '~/lib/services/commandExecutor';
import { ExxedeWorkbench } from '~/components/exxede/workbench/ExxedeWorkbench';
import { useExxedeMessageParser } from '~/lib/hooks/useExxedeMessageParser';
import { exxedeWorkbenchStore } from '~/lib/stores/exxede-workbench';
import { ExxedeActionRunner } from '~/lib/exxede/action-runner';
import type { ActionCallbackData } from '~/lib/exxede/message-parser';
import { type Project } from '~/lib/supabase/database';
import { InviteMemberModal } from '~/components/projects/InviteMemberModal';
import { Button } from '~/components/ui/Button';

interface WorkspaceProps {
  initialPrompt: string;
  loadedProject?: Project | null;
  onBackToLanding: () => void;
  onOpenProfile?: () => void;
  onOpenSettings?: () => void;
  onOpenProjectHistory?: () => void;
}

export function ProfessionalWorkspace({ initialPrompt, loadedProject, onBackToLanding }: WorkspaceProps) {
  const { language } = useLanguage();
  const [projectInitialized, setProjectInitialized] = useState(false);
  const [projectInitError, setProjectInitError] = useState<string | null>(null);
  const [webContainer, setWebContainer] = useState<any>(null);
  const actionRunnerRef = useRef<ExxedeActionRunner | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);

  const { containerReady, containerStatus, bootProgress, retryCount } = useWebContainer();

  // Show workbench by default
  useEffect(() => {
    exxedeWorkbenchStore.setShowWorkbench(true);
  }, []);

  // Use loaded project data if available
  const projectPrompt = loadedProject?.description || initialPrompt;
  const projectName = loadedProject?.name || initialPrompt;
  const {
    messages,
    input,
    setInput,
    isLoading,
    sendMessage,
    messagesEndRef,
    setOnFileCreate,
    setOnCommandExecute,
    chatHistory,
    clearChatHistory,
    loadPreviousSession,
    currentSessionId,
  } = useChat('project', containerReady, projectPrompt, language);

  const { files, setFiles, updateFileTree, refreshFileTree, loadFileTreeFromContainer, openFile } = useFileSystem();
  const { xtermRef } = useTerminal({
    containerReady: containerReady && projectInitialized,
    onCommand: (cmd) => console.log('Terminal command executed:', cmd),
  });

  // Initialize Exxede action runner
  useEffect(() => {
    if (containerReady && !actionRunnerRef.current) {
      actionRunnerRef.current = new ExxedeActionRunner(() => xtermRef.current);
      actionRunnerRef.current.initialize().catch(console.error);
    }
  }, [containerReady]);

  // Initialize Exxede message parser with proper action execution
  const { parsedMessages, parseMessages } = useExxedeMessageParser({
    onArtifactOpen: (data) => {
      console.log('Artifact opened:', data);
      exxedeWorkbenchStore.addArtifact(data);
    },
    onArtifactClose: (data) => {
      console.log('Artifact closed:', data);
      exxedeWorkbenchStore.updateArtifact(data, { closed: true });
    },
    onActionOpen: (data) => {
      console.log('Action opened:', data);
      exxedeWorkbenchStore.addAction(data);
    },
    onActionClose: async (data: ActionCallbackData) => {
      console.log('Action closed:', data);

      // Execute the action using the action runner (only once)
      if (actionRunnerRef.current) {
        try {
          const result = await actionRunnerRef.current.runAction(data, false);

          if (result.success) {
            console.log(`Action executed successfully: ${data.action.type}`, result);

            // Update file tree if it's a file action
            if (data.action.type === 'file') {
              await refreshFileTree();

              // Also update workbench store for synchronization
              await exxedeWorkbenchStore.updateFile(data.action.filePath, data.action.content);
            }

            // Show terminal feedback
            if (xtermRef.current) {
              xtermRef.current.writeln(`\x1b[32m✓ ${result.message}\x1b[0m`);
            }
          } else {
            console.error(`Action failed: ${data.action.type}`, result);

            // Show error in terminal
            if (xtermRef.current) {
              xtermRef.current.writeln(`\x1b[31m✗ ${result.message}\x1b[0m`);
            }
          }
        } catch (error) {
          console.error('Action execution error:', error);

          if (xtermRef.current) {
            xtermRef.current.writeln(`\x1b[31m✗ Error executing ${data.action.type}: ${error}\x1b[0m`);
          }
        }
      }

      exxedeWorkbenchStore.runAction(data, false);
    },
    onActionStream: (data: ActionCallbackData) => {
      /*
       * Skip all streaming actions to prevent duplicates
       * Only execute on onActionClose
       */
      return;
    },
  });

  // Parse messages with Exxede parser
  useEffect(() => {
    parseMessages(messages, isLoading);
  }, [messages, isLoading]);

  // Cleanup processes on unmount
  useEffect(() => {
    return () => {
      // Kill all running processes when component unmounts
      commandExecutor.killAllProcesses();
    };
  }, []);

  useEffect(() => {
    const initProject = async () => {
      if (containerReady && !projectInitialized) {
        setProjectInitError(null);

        try {
          console.log('Initializing project workspace...');

          // Get the shared WebContainer instance
          const container = await webContainerManager.getContainer();
          setWebContainer(container);

          // Check if project directory already exists (prevent duplicate initialization)
          let projectExists = false;

          try {
            await container.fs.stat('/project');
            projectExists = true;
          } catch {
            // Directory doesn't exist, we'll create it
          }

          if (!projectExists) {
            // Create the project directory
            await container.fs.mkdir('/project', { recursive: true });

            // Create a simple starter file to confirm the directory is ready
            await container.fs.writeFile(
              '/project/README.md',
              `# ${projectName}\n\nThis project was created with Exxede.diy - an AI-powered web development platform.\n\n## Getting Started\n\nThe AI will create your project files and set up the development environment automatically.\n`,
            );

            console.log('Project workspace initialized successfully');
          } else {
            console.log('Project workspace already exists, reusing existing setup');
          }

          // Update file tree to show the current setup
          await loadFileTreeFromContainer();

          setProjectInitialized(true);

          // Don't fetch template - let the AI create the project from scratch
          console.log('Ready for AI to create project based on prompt:', projectPrompt);
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown initialization error';
          console.error('Project initialization failed:', errorMessage);
          setProjectInitError(errorMessage);
        }
      }
    };

    // Only run initialization once when container is ready
    if (containerReady && !projectInitialized && !projectInitError) {
      initProject();
    }
  }, [containerReady]);

  useEffect(() => {
    // Set up file creation callback
    if (setOnFileCreate) {
      setOnFileCreate(async (filePath: string, fileContent: string) => {
        try {
          // Normalize the path for UI display - remove /project prefix if present
          const normalizedPath = filePath.startsWith('/project/')
            ? filePath.substring('/project/'.length)
            : filePath.startsWith('project/')
              ? filePath.substring('project/'.length)
              : filePath;

          setFiles((prevFiles) => updateFileTree(prevFiles, normalizedPath, fileContent, 'update'));

          // Show terminal feedback for file creation
          if (xtermRef.current) {
            xtermRef.current.writeln(`\x1b[32mFile created: ${filePath}\x1b[0m`);
          }
        } catch (error) {
          console.warn('Failed to update file tree directly, refreshing from WebContainer:', error);

          // Fallback: refresh entire file tree from WebContainer
          try {
            await loadFileTreeFromContainer();
          } catch (refreshError) {
            console.error('Failed to refresh file tree from WebContainer:', refreshError);
          }
        }
      });
    }

    // Set up command execution callback
    if (setOnCommandExecute) {
      setOnCommandExecute(async (command: string, args: string[]) => {
        const fullCommand = `${command} ${(args || []).join(' ')}`;
        console.log(`Command requested: ${fullCommand}`);

        // Write command start to terminal
        if (xtermRef.current) {
          xtermRef.current.writeln(`\x1b[36m$ ${fullCommand}\x1b[0m`);
        }

        try {
          // Execute command using CommandExecutor which properly goes through WebContainer
          await commandExecutor.executeCommand(command, args || [], {
            onOutput: (data: string) => {
              // Pipe command output directly to terminal
              if (xtermRef.current) {
                xtermRef.current.write(data);
              }
            },
            onError: (error: string) => {
              // Show errors in terminal
              if (xtermRef.current) {
                xtermRef.current.writeln(`\r\n\x1b[31mError: ${error}\x1b[0m`);
              }
            },
            onComplete: async (exitCode: number) => {
              // Show completion status
              if (xtermRef.current) {
                const color = exitCode === 0 ? '\x1b[32m' : '\x1b[31m';
                xtermRef.current.writeln(`\r\n${color}Process exited with code ${exitCode}\x1b[0m`);
              }

              // Refresh file tree after command completion to show new/modified files
              if (exitCode === 0) {
                try {
                  await refreshFileTree();
                } catch (error) {
                  console.warn('Failed to refresh file tree after command:', error);
                }
              }
            },
            terminal: {
              cols: xtermRef.current?.cols || 80,
              rows: xtermRef.current?.rows || 24,
            },
          });
        } catch (error) {
          if (xtermRef.current) {
            xtermRef.current.writeln(
              `\r\n\x1b[31mFailed to execute command: ${error instanceof Error ? error.message : 'Unknown error'}\x1b[0m`,
            );
          }
        }
      });
    }
  }, [setOnFileCreate, setOnCommandExecute, setFiles, updateFileTree, xtermRef, loadFileTreeFromContainer]);

  // Old workspace UI functions removed - now using ExxedeWorkbench

  return (
    <>
      <ExxedeWorkbench
        isVisible={true}
        onClose={onBackToLanding}
        files={files}
        onFileSelect={openFile}
        onFileCreate={async (filePath: string) => {
          // Create file in WebContainer
          await webContainerManager.writeFile(filePath, '');

          // Update main workspace file tree
          await refreshFileTree();

          // Update workbench store
          await exxedeWorkbenchStore.updateFile(filePath, '');
        }}
        messages={messages}
        input={input}
        setInput={setInput}
        isLoading={isLoading}
        sendMessage={sendMessage}
        messagesEndRef={messagesEndRef}
        chatHistory={chatHistory}
        clearChatHistory={clearChatHistory}
        loadPreviousSession={loadPreviousSession}
        currentSessionId={currentSessionId}

        // Pass invite functionality to workbench
        showInviteButton={!!loadedProject?.id}
        onInviteMember={() => setShowInviteModal(true)}
      />

      {loadedProject?.id && (
        <InviteMemberModal
          isOpen={showInviteModal}
          onClose={() => setShowInviteModal(false)}
          projectId={loadedProject.id}
        />
      )}
    </>
  );
}
