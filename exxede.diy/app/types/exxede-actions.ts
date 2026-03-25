export type ActionType = 'file' | 'shell' | 'start';

export interface BaseAction {
  type: ActionType;
  content: string;
}

export interface FileAction extends BaseAction {
  type: 'file';
  filePath: string;
}

export interface ShellAction extends BaseAction {
  type: 'shell';
}

export interface StartAction extends BaseAction {
  type: 'start';
}

export type ExxedeAction = FileAction | ShellAction | StartAction;

export interface ExxedeActionData {
  content: string;
  type?: ActionType;
  filePath?: string;
}

export interface ActionResult {
  success: boolean;
  message?: string;
  error?: string;
}
